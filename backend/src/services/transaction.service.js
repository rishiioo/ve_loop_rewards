const crypto = require("crypto");
const WalletTransaction = require("../models/WalletTransaction");

const newId = (prefix) =>
  `${prefix}-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
exports.newId = newId;

/**
 * Create a wallet transaction record (optionally inside a MongoDB session).
 */
exports.createTransaction = async ({
  transactionId = newId("txn"),
  userId,
  currency,
  type,
  amount,
  source,
  rewardType,
  description,
  metadata,
  streakDay,
  referenceId,
  balanceBefore,
  balanceAfter,
  session,
}) => {
  const [transaction] = await WalletTransaction.create(
    [
      {
        transactionId,
        userId,
        currency,
        type,
        amount,
        source,
        rewardType,
        description,
        metadata,
        streakDay,
        referenceId: referenceId || newId("STREAK"),
        balanceBefore,
        balanceAfter,
        status: "COMPLETED",
      },
    ],
    session ? { session } : undefined,
  );
  return transaction;
};
