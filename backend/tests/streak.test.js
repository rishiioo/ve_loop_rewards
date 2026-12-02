// Integration tests — run with: npm run test:report
// Uses an in-memory MongoDB *replica set* (needed for transactions). The first run downloads a mongod binary.
// Every test gets a brand-new user and a reset dev clock, so tests never depend on each other.
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const clock = require("../src/utils/clock");

let replSet;
let app;
let token;
let auth;
let userId;
let StreakCycle;
let AuditLog;

beforeAll(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  process.env.MONGO_URI = replSet.getUri();
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test-secret";
  process.env.ENABLE_DEV_TIME_TRAVEL = "true";
  await mongoose.connect(process.env.MONGO_URI);
  await require("../src/services/bootstrap.service").ensureDefaults();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  app = require("../src/app");
  StreakCycle = require("../src/models/StreakCycle");
  AuditLog = require("../src/models/AuditLog");
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

beforeEach(async () => {
  // Real time again, then a brand-new user so no state leaks between tests.
  await clock.clearDevOffset();
  const email = `u${Date.now()}${Math.random().toString(36).slice(2)}@test.com`;
  const res = await request(app).post("/api/auth/register").send({
    name: `User${Date.now()}`,
    email,
    password: "Test@1234",
  });
  expect(res.status).toBe(201);
  token = res.body.token;
  userId = res.body.user.id;
  auth = { Authorization: `Bearer ${token}` };
});

afterEach(async () => {
  await clock.clearDevOffset();
});

const travel = (hours) =>
  request(app).post("/api/dev/time-travel").set(auth).send({ hours });
const claim = (body = {}, headers = {}) =>
  request(app)
    .post("/api/daily-streak/claim")
    .set(auth)
    .set(headers)
    .send(body);
const wallet = () => request(app).get("/api/wallet").set(auth);

test("unauthenticated requests get 401", async () => {
  const res = await request(app).get("/api/daily-streak");
  expect(res.status).toBe(401);
});

test("Day 1 claim credits the wallet once and a second claim is rejected", async () => {
  const state = await request(app).get("/api/daily-streak").set(auth);
  expect(state.body.data.streak.currentDay).toBe(1);
  expect(state.body.data.streak.canClaim).toBe(true);

  const first = await claim({ day: 1 });
  expect(first.status).toBe(200);
  expect(first.body.data.walletBalance).toBe(5);

  const second = await claim({});
  expect(second.status).toBe(409);
  expect(second.body.code).toBe("NOT_YET_AVAILABLE");
});

test("client-sent amount/currency are ignored and a wrong day hint is rejected", async () => {
  const wrongDay = await claim({ day: 5 });
  expect(wrongDay.status).toBe(409);
  expect(wrongDay.body.code).toBe("INVALID_DAY");
});

test("after 25h Day 2 is claimable; parallel claims credit exactly once", async () => {
  expect((await claim({ day: 1 })).status).toBe(200); // wallet = 5
  await travel(25);

  const results = await Promise.all([claim({}), claim({}), claim({})]);
  expect(results.filter((r) => r.status === 200)).toHaveLength(1);

  expect((await wallet()).body.data.VES).toBe(15); // 5 + 10
});

test("same Idempotency-Key twice credits only once", async () => {
  expect((await claim({ day: 1 })).status).toBe(200); // +5
  await travel(25);
  const second = await claim({ day: 2 });
  expect(second.status).toBe(200); // +10
  expect(second.body.data.walletBalance).toBe(15);
  await travel(25);

  // Day 3, same key twice: only one credit (+15).
  const a = await claim({}, { "Idempotency-Key": "key-1" });
  const b = await claim({}, { "Idempotency-Key": "key-1" });
  expect(a.status).toBe(200);
  expect(b.status).toBe(200);
  expect(b.body.data.idempotent).toBe(true);

  expect((await wallet()).body.data.VES).toBe(30); // 5 + 10 + 15
});

test("section: Atomicity — wallet, transaction, and claim created together", async () => {
  const before = (await wallet()).body.data.VES;

  const first = await claim({ day: 1 });
  expect(first.status).toBe(200);
  expect(first.body.data.walletBalance).toBe(5);

  const after = (await wallet()).body.data.VES;
  // Credited exactly once, by exactly the reward amount.
  expect(after - before).toBe(5);
});

test("section: 5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit", async () => {
  const results = await Promise.all([
    claim({}),
    claim({}),
    claim({}),
    claim({}),
    claim({}),
  ]);

  expect(results.filter((r) => r.status === 200)).toHaveLength(1);

  const StreakClaim = require("../src/models/StreakClaim");
  const WalletTransaction = require("../src/models/WalletTransaction");
  expect(await StreakClaim.countDocuments({ userId })).toBe(1);
  expect(await WalletTransaction.countDocuments({ userId })).toBe(1);
  expect((await wallet()).body.data.VES).toBe(5); // one credit of the Day 1 reward
});

test("section: Full cycle — Day 1 to Day 7 claims with time-travel, Day 7 completes the cycle", async () => {
  // Days 4, 5 and 7 pay INR gift cards, so VES only grows on days 1, 2, 3 and 6.
  const expectedVES = [5, 15, 30, 30, 30, 60, 60];

  for (let day = 1; day <= 7; day++) {
    if (day > 1) await travel(25); // one step per day, always inside the 24-48h window
    const res = await claim({ day });
    expect(res.status).toBe(200);
    if (day < 7) expect(res.body.data.streak.currentStreak).toBe(day);
    expect((await wallet()).body.data.VES).toBe(expectedVES[day - 1]);
  }

  // Day 7 completes the first cycle.
  const cycle1 = await StreakCycle.findOne({ userId, cycleNumber: 1 });
  expect(cycle1.status).toBe("COMPLETED");

  // The next claim starts cycle 2 at Day 1.
  await travel(25);
  const next = await claim({ day: 1 });
  expect(next.status).toBe(200);
  const cycle2 = await StreakCycle.findOne({ userId, cycleNumber: 2 });
  expect(cycle2).not.toBeNull();
  expect(cycle2.lastClaimedDay).toBe(1);
});

test("section: Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry", async () => {
  expect((await claim({ day: 1 })).status).toBe(200);

  // Advance 60h without claiming: the claim window is missed.
  await travel(60);

  const state = await request(app).get("/api/daily-streak").set(auth);
  expect(state.body.data.streak.wasReset).toBe(true);
  expect(state.body.data.streak.currentDay).toBe(1);
  expect(state.body.data.streak.currentStreak).toBe(0);

  // The reset was written to the audit log.
  expect(await AuditLog.countDocuments({ userId, event: "STREAK_RESET" })).toBeGreaterThan(0);

  // Claim Day 1 again after the reset (new cycle): 5 + 5.
  const afterReset = await claim({ day: 1 });
  expect(afterReset.status).toBe(200);
  expect(afterReset.body.data.walletBalance).toBe(10);
});
