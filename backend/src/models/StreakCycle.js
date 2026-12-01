const mongoose = require("mongoose");

const streakCycleSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    cycleNumber: { type: Number, required: true },
    status: {
      type: String,
      enum: ["ACTIVE", "COMPLETED", "BROKEN"],
      default: "ACTIVE",
    },
    lastClaimedDay: { type: Number, default: 0 },
    lastClaimedAt: { type: Date },
    nextClaimAt: { type: Date },
    claimWindowEndsAt: { type: Date },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    resetNoticePending: { type: Boolean, default: false },
    version: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// Exactly ONE ACTIVE cycle per user (partial index — COMPLETED/BROKEN cycles can pile up freely)
streakCycleSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "ACTIVE" },
    name: "one_active_cycle_per_user",
  },
);
streakCycleSchema.index({ userId: 1, cycleNumber: -1 });

module.exports = mongoose.model("StreakCycle", streakCycleSchema);
