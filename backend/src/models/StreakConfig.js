const mongoose = require("mongoose");

const streakConfigSchema = new mongoose.Schema(
  {
    totalDays: { type: Number, default: 7 },
    claimIntervalHours: { type: Number, default: 24 },
    claimWindowHours: { type: Number, default: 24 },
    resetPolicy: {
      type: String,
      enum: ["RESET_TO_DAY_1"],
      default: "RESET_TO_DAY_1",
    },
    cycleCompletionPolicy: {
      type: String,
      enum: ["START_NEW_CYCLE"],
      default: "START_NEW_CYCLE",
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// Ensure only one active config (singleton pattern is enforced in seed/controller)
module.exports = mongoose.model("StreakConfig", streakConfigSchema);
