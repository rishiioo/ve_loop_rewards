const Wallet = require("../models/Wallet");
const { createTransaction } = require("./transaction.service");

/**
 * Get or create wallet for a user.
 * New users start from env DEFAULT_START_BALANCE (default 0).
 */
exports.getOrCreateWallet = async (userId, session) => {
  let wallet = await Wallet.findOne({ userId }).session(session || null);
  if (!wallet) {
    const defaultBalance = Number(process.env.DEFAULT_START_BALANCE || 0);
    const created = await Wallet.create(
      [{ userId, balances: { VES: defaultBalance, INR: 0 } }],
      session ? { session } : undefined,
    );
    wallet = created[0];
  }
  return wallet;
};

/**
 * Credit wallet atomically with $inc and write a WalletTransaction.
 */
exports.credit = async ({
  userId,
  currency,
  amount,
  source,
  streakDay,
  transactionId: presetId,
  session,
  rewardType,
  description,
  metadata,
}) => {
  if (!["VES", "INR"].includes(currency))
    throw new Error(`Unsupported currency: ${currency}`);

  // make sure a wallet exists, then increment the right nested balance field
  await exports.getOrCreateWallet(userId, session);

  const wallet = await Wallet.findOneAndUpdate(
    { userId },
    { $inc: { [`balances.${currency}`]: amount } },
    { new: true, session },
  );

  const balanceAfter = wallet.balances[currency];
  const balanceBefore = balanceAfter - amount;

  const transaction = await createTransaction({
    transactionId: presetId,
    userId,
    currency,
    type: "CREDIT",
    amount,
    source,
    rewardType,
    description,
    metadata,
    streakDay,
    balanceBefore,
    balanceAfter,
    session,
  });

  return {
    wallet,
    balanceBefore,
    balanceAfter,
    transactionId: transaction.transactionId,
  };
};
