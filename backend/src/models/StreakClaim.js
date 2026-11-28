const mongoose = require('mongoose');

const streakClaimSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cycleId: { type: mongoose.Schema.Types.ObjectId, ref: 'StreakCycle', required: true },
    day: { type: Number, required: true },
    rewardId: { type: mongoose.Schema.Types.ObjectId, ref: 'StreakReward', required: true },
    rewardSnapshot: {
      type: {
        type: String,
        enum: ['VES', 'GIFT_CARD'],
        required: true,
      },
      currency: { type: String, enum: ['VES', 'INR'], required: true },
      amount: { type: Number, required: true },
    },
    status: { type: String, enum: ['SUCCESS'], default: 'SUCCESS' },
    claimedAt: { type: Date, default: Date.now },
    transactionId: { type: String },
    idempotencyKey: { type: String },
  },
  { timestamps: true }
)

// UNIQUE index on (userId, cycleId, day)
streakClaimSchema.index({ userId: 1, cycleId: 1, day: 1 }, { unique: true })

// Unique sparse index on (userId, idempotencyKey)
streakClaimSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true, sparse: true })

module.exports = mongoose.model('StreakClaim', streakClaimSchema)