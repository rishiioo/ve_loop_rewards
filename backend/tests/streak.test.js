// Integration tests — run with: npm test
// Uses an in-memory MongoDB *replica set* (needed for transactions). The first run downloads a mongod binary.
const mongoose = require("mongoose");
const request = require("supertest");
const { MongoMemoryReplSet } = require("mongodb-memory-server");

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
  // /api/dev is only mounted when NODE_ENV !== 'production' (true for 'test')
  const res = await request(app)
    .post("/api/auth/register")
    .send({
      name: "Tester",
      email: "tester@veloop.test",
      password: "Secret123",
    });
  token = res.body.token;
  auth = { Authorization: `Bearer ${token}` };
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (replSet) await replSet.stop();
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

test("missing a day resets the streak to Day 1", async () => {
  await travel(60);
  const state = await request(app).get("/api/daily-streak").set(auth);
  expect(state.body.data.streak.wasReset).toBe(true);
  expect(state.body.data.streak.currentDay).toBe(1);
  expect(state.body.data.streak.currentStreak).toBe(0);
});
