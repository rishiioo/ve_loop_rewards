// Seeds streak config, 7 rewards and a demo user (demo@veloop.test / Demo@1234, 120 VES).
// Usage: npm run seed
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../src/config/db");
const User = require("../src/models/User");
const Wallet = require("../src/models/Wallet");
const StreakCycle = require("../src/models/StreakCycle");
const { ensureDefaults } = require("../src/services/bootstrap.service");

async function run() {
  await connectDB();
  await ensureDefaults();
  console.log("✅ Streak config + 7 rewards ready");

  let user = await User.findOne({ email: "demo@veloop.test" });
  if (!user) {
    const passwordHash = await bcrypt.hash("Demo@1234", 10);
    user = await User.create({
      name: "Demo User",
      email: "demo@veloop.test",
      passwordHash,
    });
    console.log("✅ Demo user created");
  } else {
    console.log("ℹ️  Demo user already exists");
  }

  await Wallet.updateOne(
    { userId: user._id },
    { $setOnInsert: { "balances.VES": 120, "balances.INR": 0 } },
    { upsert: true },
  );
  console.log("✅ Demo wallet ready (120 VES on first seed)");

  const hasCycle = await StreakCycle.exists({ userId: user._id });
  if (!hasCycle) {
    await StreakCycle.create({
      userId: user._id,
      cycleNumber: 1,
      status: "ACTIVE",
      lastClaimedDay: 0,
    });
    console.log("✅ Initial cycle #1 created");
  }

  await mongoose.disconnect();
  console.log("🌱 Seeding done");
}

run().catch(async (err) => {
  console.error("❌ Seed failed:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
