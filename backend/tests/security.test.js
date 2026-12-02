// Security integration tests — run with: npm run test:report
// Uses an in-memory MongoDB *replica set* (needed for transactions). The first run downloads a mongod binary.
// Every test registers its own users with unique emails, so no cleanup between tests is needed.
const mongoose = require("mongoose");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

let replSet;
let app;

const uniqueEmail = (prefix) =>
  `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 8)}@veloop.test`;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGO_URI = replSet.getUri();
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
  process.env.ENABLE_DEV_TIME_TRAVEL = "true";
  process.env.RESEND_API_KEY = ""; // never send real emails from tests
  await mongoose.connect(process.env.MONGO_URI);
  await require("../src/services/bootstrap.service").ensureDefaults();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  app = require("../src/app");
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

// Registers a fresh user and returns everything a test needs.
const register = async (label, password = "Secret123") => {
  const email = uniqueEmail(label);
  const res = await request(app)
    .post("/api/auth/register")
    .send({ name: label, email, password });
  expect(res.status).toBe(201);
  return {
    email,
    password,
    id: res.body.user.id,
    token: res.body.token,
    auth: { Authorization: `Bearer ${res.body.token}` },
  };
};

// Calls forgot-password and captures the reset link that the server logs when no email provider is configured.
const requestResetToken = async (email) => {
  const spy = jest.spyOn(console, "log").mockImplementation(() => {});
  try {
    const res = await request(app).post("/api/auth/forgot-password").send({ email });
    expect(res.status).toBe(200);
    const line = spy.mock.calls
      .map((c) => c.join(" "))
      .find((l) => l.includes("reset-password?token="));
    return line ? line.split("token=")[1].trim() : null;
  } finally {
    spy.mockRestore();
  }
};

test("section: No token -> 401 on every /api/daily-streak/* and /api/wallet route", async () => {
  const calls = [
    request(app).get("/api/daily-streak"),
    request(app).get("/api/daily-streak/status"),
    request(app).post("/api/daily-streak/claim"),
    request(app).get("/api/daily-streak/history"),
    request(app).post("/api/daily-streak/ack-reset"),
    request(app).get("/api/wallet"),
  ];
  const results = await Promise.all(calls);
  results.forEach((res) => expect(res.status).toBe(401));
});

test("section: Tampered/expired JWT -> 401 on every /api/daily-streak/* and /api/wallet route", async () => {
  const user = await register("tamper");

  const garbage = { Authorization: "Bearer invalid-token-that-is-definitely-not-real" };
  const wrongSecret = {
    Authorization: `Bearer ${jwt.sign({ id: user.id }, "some-other-secret", { expiresIn: "1h" })}`,
  };
  const expired = {
    Authorization: `Bearer ${jwt.sign({ id: user.id }, process.env.JWT_SECRET, { expiresIn: -10 })}`,
  };

  for (const headers of [garbage, wrongSecret, expired]) {
    const claimRes = await request(app).post("/api/daily-streak/claim").set(headers);
    expect(claimRes.status).toBe(401);
    const walletRes = await request(app).get("/api/wallet").set(headers);
    expect(walletRes.status).toBe(401);
    const streakRes = await request(app).get("/api/daily-streak").set(headers);
    expect(streakRes.status).toBe(401);
  }
});

test("section: User A cannot see or affect user B's streak/wallet (fake userId in body or query is ignored)", async () => {
  const userA = await register("usera");
  const userB = await register("userb");

  // User A claims while sending User B's id in the body and the query string.
  const claimRes = await request(app)
    .post(`/api/daily-streak/claim?userId=${userB.id}`)
    .set(userA.auth)
    .send({ userId: userB.id });
  expect(claimRes.status).toBe(200);

  // Reading the wallet with a fake userId in the query still returns the caller's own wallet.
  const walletA = await request(app).get(`/api/wallet?userId=${userB.id}`).set(userA.auth);
  const walletB = await request(app).get("/api/wallet").set(userB.auth);

  expect(walletA.status).toBe(200);
  expect(walletA.body.data.VES).toBe(5); // User A was credited
  expect(walletB.status).toBe(200);
  expect(walletB.body.data.VES).toBe(0); // User B is untouched

  // User B's streak must still be at the start.
  const streakB = await request(app).get("/api/daily-streak").set(userB.auth);
  expect(streakB.body.data.streak.currentStreak).toBe(0);
});

test("section: Rate limit: exceeding the claim limiter returns 429 with code RATE_LIMITED", async () => {
  const user = await register("ratelimit");

  // The claim limiter allows 20 requests per minute per user; send 25 at once.
  const results = await Promise.all(
    Array.from({ length: 25 }, () =>
      request(app).post("/api/daily-streak/claim").set(user.auth).send({}),
    ),
  );

  // Under parallel load the 429s can land on any request, so look at all of them.
  const limited = results.filter((r) => r.status === 429);
  expect(limited.length).toBeGreaterThan(0);
  expect(limited[0].body.code).toBe("RATE_LIMITED");

  // And exactly one claim was credited.
  expect(results.filter((r) => r.status === 200)).toHaveLength(1);
});

test("section: Input validation: bad email, short password, missing fields, and NoSQL injection payloads are rejected with 400", async () => {
  let res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test", email: "not-an-email", password: "Secret123" });
  expect(res.status).toBe(400);

  res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test", email: uniqueEmail("short"), password: "abcd" });
  expect(res.status).toBe(400);

  res = await request(app).post("/api/auth/register").send({});
  expect(res.status).toBe(400);

  res = await request(app)
    .post("/api/auth/register")
    .send({ name: "Test", email: uniqueEmail("nosql"), password: { $gt: "" } });
  expect(res.status).toBe(400);

  res = await request(app)
    .post("/api/auth/login")
    .send({ email: { $gt: "" }, password: "Secret123" });
  expect(res.status).toBe(400);
});

test("section: /api/dev/* returns 404 when NODE_ENV=production", async () => {
  const previous = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  let prodApp;
  try {
    // Load a fresh copy of the app so it is built with NODE_ENV=production.
    jest.isolateModules(() => {
      prodApp = require("../src/app");
    });
    const res = await request(prodApp).post("/api/dev/time-travel").send({ hours: 1 });
    expect(res.status).toBe(404);
    const reset = await request(prodApp).post("/api/dev/time-reset");
    expect(reset.status).toBe(404);
  } finally {
    process.env.NODE_ENV = previous;
  }
});

test("section: Password reset: forgot-password returns the same response for existing and non-existing emails", async () => {
  const user = await register("resetuser");

  const existing = await request(app)
    .post("/api/auth/forgot-password")
    .send({ email: user.email });
  const missing = await request(app)
    .post("/api/auth/forgot-password")
    .send({ email: uniqueEmail("nobody") });

  expect(existing.status).toBe(200);
  expect(missing.status).toBe(200);
  expect(existing.body.success).toBe(true);
  expect(missing.body.success).toBe(true);
  expect(existing.body.message).toBe(missing.body.message);
});

test("section: Password reset: the reset token works once only", async () => {
  const user = await register("resetonce");
  const resetToken = await requestResetToken(user.email);
  expect(resetToken).toBeTruthy();

  // The token is valid for the verify endpoint.
  const verify = await request(app).get("/api/auth/reset-password").query({ token: resetToken });
  expect(verify.status).toBe(200);

  // First use succeeds.
  const first = await request(app)
    .post("/api/auth/reset-password")
    .send({ token: resetToken, newPassword: "NewSecurePass456!" });
  expect(first.status).toBe(200);
  expect(first.body.success).toBe(true);

  // Second use of the same token is rejected.
  const second = await request(app)
    .post("/api/auth/reset-password")
    .send({ token: resetToken, newPassword: "AnotherPass999!" });
  expect(second.status).toBe(400);
  expect(second.body.code).toBe("INVALID_TOKEN");

  // The new password works and the old one no longer does.
  const newLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: user.email, password: "NewSecurePass456!" });
  expect(newLogin.status).toBe(200);
  const oldLogin = await request(app)
    .post("/api/auth/login")
    .send({ email: user.email, password: user.password });
  expect(oldLogin.status).toBe(401);
});

test("section: Password reset: a reset token cannot be used as a Bearer token", async () => {
  const user = await register("nobearer");
  const resetToken = await requestResetToken(user.email);
  expect(resetToken).toBeTruthy();

  const res = await request(app)
    .get("/api/wallet")
    .set({ Authorization: `Bearer ${resetToken}` });
  expect(res.status).not.toBe(200);
  expect(res.body.code).toBe("INVALID_TOKEN");
});

test("section: CORS blocked origin returns 403 and no Access-Control-Allow-Origin header", async () => {
  const evil = await request(app).get("/api/health").set("Origin", "https://evil.example");
  expect(evil.status).toBe(403);
  expect(evil.body.code).toBe("CORS_BLOCKED");
  expect(evil.headers["access-control-allow-origin"]).toBeUndefined();

  const allowed = await request(app).get("/api/health").set("Origin", "http://localhost:3000");
  expect(allowed.status).toBe(200);
  expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
});
