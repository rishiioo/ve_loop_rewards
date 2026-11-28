let claimedDays = new Set([1])
let currentStreak = 1
let currentDay = 2

const rewardSeed = [
  { day: 1, amount: 5, currency: "VES", title: "Daily Reward", subtitle: "5 VEs", assetType: "coin" },
  { day: 2, amount: 10, currency: "VES", title: "Daily Reward", subtitle: "10 VEs", assetType: "coin" },
  { day: 3, amount: 15, currency: "VES", title: "Daily Reward", subtitle: "15 VEs", assetType: "coin" },
  { day: 4, amount: 1, currency: "INR", title: "Daily Reward", subtitle: "Amazon Gift Card", assetType: "gift" },
  { day: 5, amount: 2, currency: "INR", title: "Daily Reward", subtitle: "Amazon Gift Card", assetType: "gift-card", badge: "Gift Card" },
  { day: 6, amount: 30, currency: "VES", title: "Daily Reward", subtitle: "30 VEs", assetType: "coin", badge: "Coin" },
  { day: 7, amount: 5, currency: "INR", title: "Ultimate Reward", subtitle: "Amazon Gift Card", assetType: "crown", badge: "VIP", isUltimate: true },
]

function getStatus(day) {
  if (claimedDays.has(day)) return "CLAIMED"
  if (day === currentDay) return "TODAY"
  return "LOCKED"
}

export async function getStreak() {
  await new Promise((resolve) => setTimeout(resolve, 450))
  return {
    serverTime: new Date().toISOString(),
    walletBalance: 120 + Math.max(0, claimedDays.size - 1) * 5,
    streak: { currentStreak, currentDay, checkedIn: claimedDays.size, totalRewards: 7, status: "ACTIVE", nextClaimAt: null, wasReset: false },
    nextReward: { day: currentDay, amount: rewardSeed[currentDay - 1].amount, currency: rewardSeed[currentDay - 1].currency, title: rewardSeed[currentDay - 1].title },
    ultimateReward: { day: 7, amount: 5, currency: "INR", title: "Ultimate Reward", subtitle: "Amazon Gift Card" },
    rewards: rewardSeed.map((item) => ({ ...item, isUltimate: Boolean(item.isUltimate), status: getStatus(item.day), badge: item.badge || null, reward: { amount: item.amount, currency: item.currency, title: item.title, subtitle: item.subtitle, assetType: item.assetType } })),
  }
}

export async function claimStreak() {
  await new Promise((resolve) => setTimeout(resolve, 700))
  if (claimedDays.has(currentDay)) throw new Error("ALREADY_CLAIMED")
  claimedDays = new Set(claimedDays).add(currentDay)
  currentStreak += 1
  currentDay = Math.min(currentDay + 1, 7)
  return { success: true }
}
