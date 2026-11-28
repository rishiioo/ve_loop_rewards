export interface RewardItem {
  day: number
  status: string
  badge: string | null
  isUltimate: boolean
  reward: {
    amount: number
    currency: string
    title: string
    subtitle: string
    assetType: string
  }
}

export interface StreakData {
  serverTime: string
  walletBalance: number
  streak: {
    currentStreak: number
    currentDay: number
    checkedIn: number
    totalRewards: number
    status: string
    nextClaimAt: string | null
    wasReset: boolean
  }
  nextReward: {
    day: number
    amount: number
    currency: string
    title: string
    subtitle: string
    assetType: string
  }
  ultimateReward: {
    day: number
    amount: number
    currency: string
    title: string
    subtitle: string
    assetType: string
  }
  rewards: RewardItem[]
}

export interface ClaimResult {
  success: boolean
  code?: string
  message?: string
}

/** Call with a Bearer token — hook not called at module level */
export async function getStreak(token: string): Promise<StreakData> {
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  const res = await fetch(`${API_BASE}/daily-streak`, {
    headers: { Authorization: `Bearer ${token}` }
  })
  if (!res.ok) {
    if (res.status === 401) throw new Error('SESSION_EXPIRED')
    throw new Error('Failed to fetch streak')
  }
  return res.json()
}

/** Call with a Bearer token — hook not called at module level */
export async function claimStreak(token: string): Promise<ClaimResult> {
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  const res = await fetch(`${API_BASE}/daily-streak/claim`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
  })
  if (res.status === 401) return { success: false, code: 'SESSION_EXPIRED' }
  if (res.status === 409) {
    const err = await res.json()
    return { success: false, code: err.code, message: err.message }
  }
  if (!res.ok) throw new Error('Failed to claim reward')
  return { success: true }
}