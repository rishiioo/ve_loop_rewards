const StreakReward = require("../models/StreakReward");

/**
 * Load all active reward config rows from DB.
 * Returns a map: day -> reward document
 */
exports.loadRewardsConfig = async () => {
  const rewards = await StreakReward.find({ active: true }).lean();
  return rewards.reduce((map, r) => {
    map[r.day] = r;
    return map;
  }, {});
};

/**
 * Get reward for a specific day from DB config.
 * Returns the reward document or null if not found/inactive.
 */
exports.getRewardForDay = async (day) => {
  return await StreakReward.findOne({ day, active: true }).lean();
};
