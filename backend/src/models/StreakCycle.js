const mongoose = require('mongoose');

const streakCycleSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    cycleNumber: { type: Number, required: true },
    status: { type: String, enum: ['ACTIVE', 'COMPLETED', 'BROKEN'], default: 'ACTIVE' },
    lastClaimedDay: { type: Number, default: 0 },
    lastClaimedAt: { type: Date },
    nextClaimAt: { type: Date },
    claimWindowEndsAt: { type: Date },
    startedAt: { type: Date, default: Date.now },
    endedAt: { type: Date },
    resetNoticePending: { type: Boolean, default: false },
    version: { type: Number, default: 0 },
  },
  { timestamps: true }
)

// Unique partial index: one ACTIVE cycle per user
streakCycleSchema.index({ userId: 1, status: 1 }, { unique: true, sparse: true })

module.exports = mongoose.model('StreakCycle', streakCycleSchema)