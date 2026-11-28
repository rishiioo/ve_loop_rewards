const WalletTransaction = require('../models/WalletTransaction')

/**
 * Create a wallet transaction record.
 * Used by wallet.service.credit() but also callable independently.
 */
exports.createTransaction = async ({ userId, currency, type, amount, source, streakDay, referenceId, balanceBefore, balanceAfter, session }) => {
  const transaction = await WalletTransaction.create({
    transactionId: referenceId || `STREAK-${Date.now().toString(36).substr(2, 8).toUpperCase()}`,
    userId,
    currency,
    type,
    amount,
    source,
    streakDay,
    referenceId: referenceId || `STREAK-${Date.now().toString(36).substr(2, 8).toUpperCase()}`,
    balanceBefore,
    balanceAfter,
    status: 'COMPLETED',
  })

  return transaction
}