const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      required: true,
    },
    balances: {
      VES: { type: Number, default: 0, min: 0 },
      INR: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Wallet", walletSchema);
