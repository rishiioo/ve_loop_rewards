const StreakConfig = require("../models/StreakConfig");
const StreakReward = require("../models/StreakReward");
const { STREAK_CONFIG, STREAK_REWARDS } = require("../config/defaults");

/**
 * Make sure the streak config + 7 rewards exist (idempotent, never overwrites edits).
 */
exports.ensureDefaults = async () => {
  const config = await StreakConfig.findOne({ active: true });
  if (!config) await StreakConfig.create(STREAK_CONFIG);

  for (const reward of STREAK_REWARDS) {
    await StreakReward.updateOne(
      { day: reward.day },
      { $setOnInsert: reward },
      { upsert: true },
    );
  }
};
