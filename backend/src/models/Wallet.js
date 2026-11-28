const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      unique: true,
      required: true,
    },
    balances: {
      VES: { type: Number, default: 0 },
      INR: { type: Number, default: 0 },
    },
    updatedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
)

// Ensure balances never go negative at the schema level (validation)
walletSchema.path('balances.VES').validate(function(v) { return v >= 0 })
walletSchema.path('balances.INR').validate(function(v) { return v >= 0 })

module.exports = mongoose.model('Wallet', walletSchema)