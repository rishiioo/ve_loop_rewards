const Wallet = require('../models/Wallet')
const WalletTransaction = require('../models/WalletTransaction')

/**
 * Get or create wallet for a user.
 * New users start from env DEFAULT_START_BALANCE default 0.
 */
exports.getOrCreateWallet = async (userId, session) => {
  let wallet = await Wallet.findOne({ userId }).session(session)
  if (!wallet) {
    const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0)
    wallet = await Wallet.create([
      {
        userId,
        balances: { VES: defaultBalance, INR: 0 },
      }
    ], { session })[0]
  }
  return wallet
}

/**
 * Credit wallet atomically.
 * Updates balance and returns the new balance + balanceBefore.
 */
exports.credit = async ({ userId, currency, amount, source, streakDay, session }) => {
  const wallet = await Wallet.findOneAndUpdate(
    { userId },
      { $inc: { [currency]: amount } },
    { new: true, session }
  )

  const balanceBefore = wallet.balances[currency] - amount
  const balanceAfter = wallet.balances[currency]

  // Insert WalletTransaction
  const referenceId = `STREAK-${Math.random().toString(36).substr(2, 8).toUpperCase()}`
  const transactionId = `txn-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`

  await WalletTransaction.create([
    {
      transactionId,
      userId,
      currency,
      type: 'CREDIT',
      amount,
      source,
      streakDay,
      referenceId,
      balanceBefore,
      balanceAfter,
      status: 'COMPLETED',
    }
  ], { session })

  return { wallet, balanceBefore, balanceAfter, transactionId }
}