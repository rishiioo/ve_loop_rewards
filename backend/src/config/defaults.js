// Default streak configuration + 7 day rewards (used by the seed script and auto-bootstrap).
exports.STREAK_CONFIG = {
  totalDays: 7,
  claimIntervalHours: 24,
  claimWindowHours: 24,
  resetPolicy: 'RESET_TO_DAY_1',
  cycleCompletionPolicy: 'START_NEW_CYCLE',
  active: true,
}

exports.STREAK_REWARDS = [
  { day: 1, rewardType: 'VES', currency: 'VES', amount: 5, title: 'Daily Reward', subtitle: '5 VEs', assetType: 'coin' },
  { day: 2, rewardType: 'VES', currency: 'VES', amount: 10, title: 'Daily Reward', subtitle: '10 VEs', assetType: 'coin' },
  { day: 3, rewardType: 'VES', currency: 'VES', amount: 15, title: 'Daily Reward', subtitle: '15 VEs', assetType: 'coin' },
  { day: 4, rewardType: 'GIFT_CARD', currency: 'INR', amount: 1, title: 'Daily Reward', subtitle: 'Amazon Gift Card', assetType: 'gift' },
  { day: 5, rewardType: 'GIFT_CARD', currency: 'INR', amount: 2, title: 'Daily Reward', subtitle: 'Amazon Gift Card', assetType: 'gift-card', badge: 'Gift Card' },
  { day: 6, rewardType: 'VES', currency: 'VES', amount: 30, title: 'Daily Reward', subtitle: '30 VEs', assetType: 'coin', badge: 'Coin' },
  { day: 7, rewardType: 'GIFT_CARD', currency: 'INR', amount: 5, title: 'Ultimate Reward', subtitle: 'Amazon Gift Card', assetType: 'crown', badge: 'VIP', isUltimate: true },
]
