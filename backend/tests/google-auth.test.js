// Integration tests — run with: npm run test:report
// Uses an in-memory MongoDB replica set + supertest. verifyGoogleToken is mocked.
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

// The mock must return the SAME shape as the real service: { googleId, email, name }.
const mockVerifyGoogleToken = jest.fn();
jest.mock("../src/services/google-auth.service", () => ({
  verifyGoogleToken: (...args) => mockVerifyGoogleToken(...args),
}));

let replSet;
let app;
let User;

const uniqueEmail = (prefix) =>
  `${prefix}${Date.now()}${Math.random().toString(36).slice(2, 8)}@veloop.test`;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGO_URI = replSet.getUri();
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
  process.env.ENABLE_DEV_TIME_TRAVEL = "true";
  process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";

  await mongoose.connect(process.env.MONGO_URI);
  await require("../src/services/bootstrap.service").ensureDefaults();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  app = require("../src/app");
  User = require("../src/models/User");
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

// Clear any queued mock results so tests cannot leak into each other.
beforeEach(() => {
  mockVerifyGoogleToken.mockReset();
});

const googleLogin = (credential = "dummy-token") =>
  request(app).post("/api/auth/google").send({ credential });

test("new Google user gets created with a wallet and a JWT", async () => {
  const email = uniqueEmail("googleuser");
  mockVerifyGoogleToken.mockResolvedValueOnce({
    googleId: `google-${Date.now()}-new`,
    email,
    name: "Google User",
  });

  const res = await googleLogin();
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);
  expect(res.body.token).toBeDefined();
  expect(res.body.user.email).toBe(email);

  // A wallet was created for the new user (balance = DEFAULT_START_BALANCE, 0 unless configured).
  const wallet = await request(app)
    .get("/api/wallet")
    .set({ Authorization: `Bearer ${res.body.token}` });
  expect(wallet.status).toBe(200);
  expect(wallet.body.data.VES).toBe(Number(process.env.DEFAULT_START_BALANCE || 0));
});

test("existing email/password user gets linked by email", async () => {
  const email = uniqueEmail("existing");
  const registerRes = await request(app)
    .post("/api/auth/register")
    .send({ name: "Existing", email, password: "Secret123" });
  expect(registerRes.status).toBe(201);

  const googleId = `google-${Date.now()}-link`;
  mockVerifyGoogleToken.mockResolvedValueOnce({ googleId, email, name: "Existing User" });

  const res = await googleLogin();
  expect(res.status).toBe(200);
  expect(res.body.success).toBe(true);

  // Same account (same id), now with the Google id attached.
  expect(String(res.body.user.id)).toBe(String(registerRes.body.user.id));
  const stored = await User.findOne({ email });
  expect(stored.googleId).toBe(googleId);
});

test("disabled user gets 403", async () => {
  const email = uniqueEmail("disabled");
  await request(app)
    .post("/api/auth/register")
    .send({ name: "Disabled", email, password: "Secret123" });
  await User.updateOne({ email }, { isActive: false });

  mockVerifyGoogleToken.mockResolvedValueOnce({
    googleId: `google-${Date.now()}-disabled`,
    email,
    name: "Disabled User",
  });

  const res = await googleLogin();
  expect(res.status).toBe(403);
  expect(res.body.code).toBe("USER_DISABLED");
});

test("invalid token gets 401", async () => {
  mockVerifyGoogleToken.mockRejectedValueOnce(new Error("Invalid token"));

  const res = await googleLogin("invalid-token");
  expect(res.status).toBe(401);
  expect(res.body.code).toBe("INVALID_GOOGLE_TOKEN");
});

test("Google-only user logging in with /login gets 401, not 500", async () => {
  const email = uniqueEmail("googleonly");
  mockVerifyGoogleToken.mockResolvedValueOnce({
    googleId: `google-${Date.now()}-only`,
    email,
    name: "Google Only User",
  });

  // Create the Google-only account (it has no password).
  const created = await googleLogin();
  expect(created.status).toBe(200);

  // Password login must fail cleanly with 401 (a password is required by validation, so send one).
  const res = await request(app)
    .post("/api/auth/login")
    .send({ email, password: "Whatever1!" });
  expect(res.status).toBe(401);
  expect(res.body.code).toBe("INVALID_CREDENTIALS");
});
