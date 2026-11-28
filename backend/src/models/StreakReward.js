const mongoose = require('mongoose');

const streakRewardSchema = new mongoose.Schema(
  {
    day: { type: Number, required: true, unique: true },
    rewardType: { type: String, enum: ['VES', 'GIFT_CARD'], required: true },
    currency: { type: String, enum: ['VES', 'INR'], required: true },
    amount: { type: Number, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, required: true },
    assetType: { type: String, enum: ['coin', 'gift', 'gift-card', 'crown'], required: true },
    badge: { type: String, enum: [null, 'Gift Card', 'Coin', 'VIP'] },
    isUltimate: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
)

// Unique index on day to prevent duplicates
streakRewardSchema.index({ day: 1 }, { unique: true })

module.exports = mongoose.model('StreakReward', streakRewardSchema)