import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './auth-provider'
import { claimStreak, RewardItem, StreakData } from './services/streakApi'

interface ClaimResult {
  success: boolean
  code?: string
  message?: string
}

export function ClaimScreen() {
  const { session, setSession } = useAuth()
  const navigate = useNavigate()
  const [streakData, setStreakData] = useState<StreakData | null>(null)
  const [claimResult, setClaimResult] = useState<ClaimResult | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!session) navigate('/login', { replace: true })
  }, [session, navigate])

  useEffect(() => {
    async function fetchStreak() {
      if (!session) return
      try {
        const data = await fetchStreakData(session.token)
        setStreakData(data)
      } catch (error) {
        if (error.message === 'SESSION_EXPIRED') {
          setSession(null)
          navigate('/login', { replace: true })
        }
      }
    }
    fetchStreak()
  }, [session])

  const handleClaim = async (day: number) => {
    setLoading(true)
    try {
      const result = await claimStreakReward(session.token, day)
      setClaimResult(result)
      if (result.success) {
        setTimeout(() => {
          setClaimResult(null)
          fetchStreakData(session.token).then(setStreakData).catch(() => setSession(null))
        }, 1500)
      }
    } catch (error) {
      setClaimResult({ success: false, message: 'Failed to claim reward' })
    } finally {
      setLoading(false)
    }
  }

  if (!session) return null

  return (
    <div>
      {claimResult && (
        <div className="alert alert-{claimResult.success ? 'success' : 'danger'} mt-3">
          {claimResult.message || (claimResult.code ? `Error: ${claimResult.code}` : 'Unknown error')}
        </div>
      )}

      <div className="row mt-4">
        {streakData?.rewards.map((reward: RewardItem) => (
          <div key={reward.day} className="col-md-4 mb-3">
            <div className="card">
              <div className="card-header">
                Day {reward.day} - {reward.status}
              </div>
              <div className="card-body">
                <h5 className="card-title">{reward.reward.title}</h5>
                <p className="card-text">
                  {reward.reward.amount} {reward.reward.currency}
                </p>
                {reward.reward.subtitle && (
                  <p className="card-text small text-muted">{reward.reward.subtitle}</p>
                )}
                {!reward.reward.title && (
                  <button
                    className="btn btn-primary w-100"
                    onClick={() => handleClaim(reward.day)}
                    disabled={loading}
                  >
                    {loading ? 'Claiming...' : 'Claim Reward'}
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

async function fetchStreakData(token: string): Promise<StreakData> {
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

async function claimStreakReward(token: string, day: number): Promise<ClaimResult> {
  const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  const res = await fetch(`${API_BASE}/daily-streak/claim`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ day })
  })
  if (res.status === 401) return { success: false, code: 'SESSION_EXPIRED' }
  if (res.status === 409) {
    const err = await res.json()
    return { success: false, code: err.code, message: err.message }
  }
  if (!res.ok) throw new Error('Failed to claim reward')
  return { success: true }
}