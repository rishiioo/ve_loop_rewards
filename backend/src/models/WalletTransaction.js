const mongoose = require('mongoose')

const walletTransactionSchema = new mongoose.Schema(
  {
    transactionId: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    currency: {
      type: String,
      enum: ['VES', 'INR'],
      required: true,
    },
    type: {
      type: String,
      enum: ['CREDIT', 'DEBIT'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    source: {
      type: String,
      enum: ['DAILY_STREAK', 'PURCHASE', 'ADJUSTMENT', 'REFUND'],
      required: true,
    },
    streakDay: {
      type: Number,
    },
    referenceId: {
      type: String,
      // e.g. "STREAK-ABC12DEF"
    },
    balanceBefore: {
      type: Number,
      required: true,
    },
    balanceAfter: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'FAILED'],
      default: 'COMPLETED',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
)

// Unique index on transactionId
walletTransactionSchema.index({ transactionId: 1 }, { unique: true })

module.exports = mongoose.model('WalletTransaction', walletTransactionSchema)