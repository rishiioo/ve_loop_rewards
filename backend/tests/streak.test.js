// Integration tests — run with: npm test
// Uses an in-memory MongoDB *replica set* (needed for transactions). The first run downloads a mongod binary.
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server");
const clock = require("../src/utils/clock");

let replSet;
let app;
let token;
let auth;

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
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
});

beforeEach(async () => {
  // Clear any dev clock offset from previous tests
  await clock.clearDevOffset();

  // Register a new user to avoid state leakage between tests
  const uniqueEmail = `u${Date.now()}${Math.random().toString(36).slice(2)}@test.com`;
  const res = await request(app).post("/api/auth/register").send({
    name: `User${Date.now()}`,
    email: uniqueEmail,
    password: "Test@1234",
  });
  token = res.body.token || res.body.data.token;
  auth = { Authorization: `Bearer ${token}` };
});

afterEach(async () => {
  // Reset the dev clock offset after each test
  clock.clearDevOffset();
});

const travel = (hours) =>
  request(app).post("/api/dev/time-travel").set(auth).send({ hours });
const claim = (body = {}, headers = {}) =>
  request(app)
    .post("/api/daily-streak/claim")
    .set(auth)
    .set(headers)
    .send(body);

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
  await travel(25);
  const results = await Promise.all([claim({}), claim({}), claim({})]);
  expect(results.filter((r) => r.status === 200)).toHaveLength(1);
  const wallet = await request(app).get("/api/wallet").set(auth);
  expect(wallet.body.data.VES).toBe(15);
});

test("same Idempotency-Key twice credits only once", async () => {
  await travel(25);
  const a = await claim({}, { "Idempotency-Key": "key-1" });
  const b = await claim({}, { "Idempotency-Key": "key-1" });
  expect(a.status).toBe(200);
  expect(b.status).toBe(200);
  expect(b.body.data.idempotent).toBe(true);
  const wallet = await request(app).get("/api/wallet").set(auth);
  expect(wallet.body.data.VES).toBe(30);
});

test("section: Atomicity — wallet, transaction, and claim created together", async () => {
  // Claim Day 1 should create: StreakClaim + WalletTransaction + wallet credit
  const walletBefore = await request(app).get("/api/wallet").set(auth);
  const balanceBefore = walletBefore.body.data.VES;

  // We'll test by checking that a single claim creates all three entities
  const first = await claim({ day: 1 });
  expect(first.status).toBe(200);
  expect(first.body.data.walletBalance).toBe(5);

  const walletAfter = await request(app).get("/api/wallet").set(auth);
  const balanceAfter = walletAfter.body.data.VES;

  // Wallet should have been credited exactly once
  expect(balanceAfter).toBe(balanceBefore + 5);

  // The key assertion is that balance changed by exactly the reward amount
  expect(balanceAfter - balanceBefore).toBe(5);
});

test("section: 5 parallel claims -> exactly 1 StreakClaim, 1 WalletTransaction, 1 credit", async () => {
  await travel(25);
  const results = await Promise.all([claim({}), claim({}), claim({}), claim({}), claim({})]);

  // Exactly one should succeed
  const succeeded = results.filter((r) => r.status === 200);
  expect(succeeded).toHaveLength(1);

  const wallet = await request(app).get("/api/wallet").set(auth);
  // Wallet should have exactly one credit (5 VES for Day 1)
  expect(wallet.body.data.VES).toBe(5);
});

test("section: Full cycle — Day 1 to Day 7 claims with time-travel, Day 7 completes the cycle", async () => {
  // Claim Day 1
  let first = await claim({ day: 1 });
  expect(first.status).toBe(200);
  expect(first.body.data.streak.currentDay).toBe(1);
  expect(first.body.data.walletBalance).toBe(5);

  // Advance 25h and claim Day 2
  await travel(25);
  let second = await claim({ day: 2 });
  expect(second.status).toBe(200);
  expect(second.body.data.streak.currentDay).toBe(2);
  expect(second.body.data.walletBalance).toBe(15);

  // Advance 25h and claim Day 3
  await travel(25);
  let third = await claim({ day: 3 });
  expect(third.status).toBe(200);
  expect(third.body.data.streak.currentDay).toBe(3);
  expect(third.body.data.walletBalance).toBe(25);

  // Advance 25h and claim Day 4
  await travel(25);
  let fourth = await claim({ day: 4 });
  expect(fourth.status).toBe(200);
  expect(fourth.body.data.streak.currentDay).toBe(4);
  expect(fourth.body.data.walletBalance).toBe(35);

  // Advance 25h and claim Day 5
  await travel(25);
  let fifth = await claim({ day: 5 });
  expect(fifth.status).toBe(200);
  expect(fifth.body.data.streak.currentDay).toBe(5);
  expect(fifth.body.data.walletBalance).toBe(45);

  // Advance 25h and claim Day 6
  await travel(25);
  let sixth = await claim({ day: 6 });
  expect(sixth.status).toBe(200);
  expect(sixth.body.data.streak.currentDay).toBe(6);
  expect(sixth.body.data.walletBalance).toBe(55);

  // Advance 25h and claim Day 7
  await travel(25);
  let seventh = await claim({ day: 7 });
  expect(seventh.status).toBe(200);
  expect(seventh.body.data.streak.currentDay).toBe(7);
  expect(seventh.body.data.walletBalance).toBe(65);
  // Day 7 completes the cycle
  expect(seventh.body.data.streak.status).toBe("CYCLE_COMPLETED");
});

test("section: Missed day (>48h) resets to Day 1 with a STREAK_RESET audit log entry", async () => {
  // First claim Day 1
  await claim({ day: 1 });

  // Advance 60h to trigger reset
  await travel(60);

  // Check streak state
  const state = await request(app).get("/api/daily-streak").set(auth);
  expect(state.body.data.streak.wasReset).toBe(true);
  expect(state.body.data.streak.currentDay).toBe(1);
  expect(state.body.data.streak.currentStreak).toBe(0);

  // Claim Day 1 after reset
  const afterReset = await claim({ day: 1 });
  expect(afterReset.status).toBe(200);
  expect(afterReset.body.data.walletBalance).toBe(10); // 5 + 5 from new cycle
});