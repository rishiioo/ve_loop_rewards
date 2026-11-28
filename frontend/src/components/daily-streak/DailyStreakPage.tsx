'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/components/auth-provider'
import { useNavigate } from 'react-router-dom'
import { getStreak, getStatus, claimStreak, getHistory } from '@/services/streakApi'
import { getWallet } from '@/services/walletApi'
import { CpaDemo } from './CpaDemo'
import { StreakSkeleton } from './StreakSkeleton'
import { Loader } from '../loader/Loader'

type RewardItem = {
  day: number
  status: string
  badge: string | null
  isUltimate: boolean
  reward: { amount: number; currency: string; title: string; subtitle: string; assetType: string }
}

type StreakBlock = {
  currentStreak: number
  currentDay: number
  checkedIn: number
  totalRewards: number
  canClaim: boolean
  nextClaimAt: string | null
  wasReset: boolean
  status: string
}

type StreakData = {
  serverTime: string
  walletBalance: number
  wallet: { VES: number; INR: number }
  streak: StreakBlock
  nextReward: { day: number; amount: number; currency: string; title: string; subtitle: string; assetType: string } | null
  ultimateReward: { day: number; amount: number; currency: string; title: string; subtitle: string; assetType: string } | null
  rewards: RewardItem[]
}

type DailyReward = {
  day: number
  status: string
  badge: string | null
  isUltimate: boolean
  reward: { amount: number; currency: string; title: string; subtitle: string; assetType: string }
}

export function DailyStreakPage() {
  const { session, logout } = useAuth()
  const token = session?.token
  const navigate = useNavigate()
  const [streak, setStreak] = useState<StreakData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [cpaState, setCpaState] = useState<'idle' | 'showing' | 'completed'>('idle')
  const [countdown, setCountdown] = useState('')

  useEffect(() => {
    if (!token) { navigate('/login'); return }

    let mounted = true

    async function loadStreak() {
      try {
        setLoading(true)
        const data = await getStreak()
        if (mounted) setStreak(data.data)

        // Set up countdown if nextClaimAt exists
        if (data.data.streak.nextClaimAt) {
          const target = new Date(data.data.streak.nextClaimAt)
          const updateCountdown = () => {
            const now = new Date()
            const diff = target.getTime() - now.getTime()
            if (diff <= 0) {
              // Timer reached zero — refresh state immediately
              loadStreak().then(() => setCountdown(''))
              return
            }
            const hours = Math.floor(diff / 3600000)
            const minutes = Math.floor((diff % 3600000) / 60000)
            const seconds = Math.floor((diff % 60000) / 1000)
            setCountdown(`${hours}h ${minutes}m ${seconds}s`)
          }
          updateCountdown()
          const interval = setInterval(updateCountdown, 1000)
          return () => clearInterval(interval)
        }
      } catch (err: unknown) {
        console.error("Failed to load streak:", err)
        if (mounted) {
          const message = err instanceof Error ? err.message : String(err)
          setError(message)
          // If auth error, logout
          if (message === "AUTH_FAILED") {
            logout()
            navigate('/login')
          }
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    loadStreak()
    return () => { mounted = false }
  }, [token, session, logout])

  // Handle claim completion
  const [justClaimed, setJustClaimed] = useState(false)

  useEffect(() => {
    if (justClaimed) {
      // Refresh state after claim
      const load = async () => {
        try {
          const data = await getStreak()
          setStreak(data.data)
          setCpaState('completed')
          setJustClaimed(false)
        } catch (err: unknown) {
          console.error("Failed to refresh streak:", err)
        }
      }
      load()
    }
  }, [justClaimed])

  if (!token || loading) return <Loader />
  if (error) return <div className="error-state">{error}</div>

  // Determine card states from backend
  const cardStates = streak?.rewards?.map((r: DailyReward) => ({
    day: r.day,
    status: r.status,
    reward: r.reward,
    isUltimate: r.isUltimate,
    badge: r.badge,
  })) || []

  const { currentDay, canClaim, nextClaimAt, currentStreak, checkedIn, totalRewards } = streak?.streak || {}
  const walletBalance = streak?.walletBalance

  // CPA demo state management
  const startCpaDemo = () => {
    setCpaState('showing')
    // Simulate CPA demo duration (3 seconds)
    const timer = setTimeout(() => {
      setCpaState('completed')
      // After CPA, claim the reward
      claimReward()
    }, 3000)
    return () => clearTimeout(timer)
  }

  const claimReward = async () => {
    if (!canClaim || !streak) return

    setCpaState('showing')

    try {
      await claimStreak(currentDay)

      // Show CPA demo state
      setCpaState('showing')

      // After CPA demo completes, the reward is already granted by backend
      // Refresh state
      const load = async () => {
        try {
          const data = await getStreak()
          setStreak(data.data)
          setCpaState('completed')
          setJustClaimed(true)
        } catch (err) {
          console.error("Failed to refresh after claim:", err)
          setCpaState('idle')
        }
      }
      load()
    } catch (err) {
      console.error("Claim failed:", err)
      setCpaState('idle')
      // Handle specific errors
      if (err instanceof Error) {
        if (err.message.includes('NOT_YET_AVAILABLE')) {
          // Show countdown update
          if (nextClaimAt) {
            const target = new Date(nextClaimAt)
            const diff = target.getTime() - new Date().getTime()
            const hours = Math.floor(diff / 3600000)
            const minutes = Math.floor((diff % 3600000) / 60000)
            setCountdown(`${hours}h ${minutes}m remaining`)
          }
        }
      }
    }
  }

  // If streak just reset, redirect to start
  if (streak?.streak?.wasReset) {
    return <div className="reset-state">
      <h3>Streak Reset</h3>
      <p>Your streak has been reset. Start again from Day 1.</p>
      <button onClick={() => navigate('/daily-streak')} className="btn btn-primary">Start Fresh</button>
    </div>
  }

  return (
    <div className="daily-streak-page">
      {/* Header/Navbar */}
      <header className="navbar">
        <div className="nav-left">
          <button onClick={() => navigate('/')} className="nav-back">
            ← Back to Home
          </button>
        </div>
        <div className="nav-center">
          <h1>VELoop Rewards</h1>
          <p className="nav-subtitle">Daily Streak System</p>
        </div>
        <div className="nav-right">
          <div className="wallet-display">
            <span className="wallet-icon">💎</span>
            <span className="wallet-amount">{walletBalance} VES</span>
          </div>
        </div>
      </header>

      {/* Loading Flow: #90 - when opening page */}
      {/* VELoop branded loader on initial open, then skeleton, then final page */}
      {/* Already handled: loading state shows Loader, then transitions to skeleton/content */}

      {/* Hero Banner Section */}
      <section className="hero-banner">
        <div className="hero-content">
          <div className="streak-badge">
            {(currentStreak ?? 0) > 0 ? `${currentStreak} Day${
              currentStreak !== 1 ? 's' : ''
            } Streak` : 'Start Your Streak'}
          </div>
          <p className="hero-description">
            Log in daily, build your consecutive streak, and unlock increasingly valuable rewards.
          </p>
          {canClaim && cpaState !== 'completed' && (
            <button
              onClick={startCpaDemo}
              className="claim-btn primary"
              disabled={cpaState !== 'idle'}
            >
              {cpaState === 'showing' ? 'Claiming...' : 'Claim Reward'}
            </button>
          )}
          {!canClaim && nextClaimAt && (
            <div className="countdown-timer">
              Next reward in: {countdown}
            </div>
          )}
        </div>
        {/* Visual decoration - subtle purple gradient */}
        <div className="hero-decoration">
          <svg viewBox="0 0 100 100" className="hero-svg">
            <path d="M10 80 Q 50 10, 90 80 L 90 20 L 10 20 Z" fill="#8b5cf6" opacity="0.3" />
          </svg>
        </div>
      </section>

      {/* Statistics Section */}
      <section className="stats-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{totalRewards}</div>
            <div className="stat-label">Total Rewards</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{checkedIn}</div>
            <div className="stat-label">Checked In</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">
              {canClaim ? '+' : ''}{(currentDay || 1)} VES
            </div>
            <div className="stat-label">Next Reward</div>
          </div>
        </div>
      </section>

      {/* Ultimate Reward Section */}
      <section className="ultimate-reward">
        <div className="ultimate-header">
          <h2>Ultimate Reward</h2>
          <span className="ultimate-badge">Day {totalRewards}</span>
        </div>
        <div className="ultimate-reward-inner">
          <div className="ultimate-icon">
            {streak?.ultimateReward?.assetType === 'crown' && (
              <svg width="48" height="48" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.21L5 9.77l-5 4.91L2 9.24l6.91-1.02L12 2z" />
              </svg>
            )}
          </div>
          <div className="ultimate-details">
            <h3>{streak?.ultimateReward?.title || 'Ultimate Reward'}</h3>
            <p>{streak?.ultimateReward?.amount} {streak?.ultimateReward?.currency}</p>
          </div>
        </div>
      </section>

      {/* Daily Reward Cards Grid */}
      <section className="reward-cards">
        <h2>Daily Rewards</h2>
        <p className="subtle-text">Build your streak and claim rewards each day</p>

        <div className="cards-grid">
          {cardStates.map((card: any) => (
            <div key={card.day} className="reward-card" style={{
              background: card.status === 'CLAIMED' ? '#1a1a2e' :
                            card.status === 'TODAY' ? '#2d1b4e' :
                            card.status === 'LOCKED' ? '#16162a' :
                            '#0b0618',
              border: card.status === 'TODAY' ? '2px solid #f59e0b' : '1px solid #374151'
            }}>
              <div className="card-header">
                <span className="day-number">{card.day}</span>
                <span className="status-badge" style={{ color: card.status === 'CLAIMED' ? '#22c55e' : card.status === 'TODAY' ? '#f59e0b' : card.status === 'LOCKED' ? '#6b7280' : '#a78bfa' }}>
                  {card.status}
                </span>
              </div>

              <div className="reward-icon" style={{
                color: card.status === 'TODAY' ? '#f59e0b'
              : card.status === 'CLAIMED' ? '#22c55e'
              : card.status === 'LOCKED' ? '#6b7280'
              : '#a78bfa',
              filter: card.status === 'LOCKED' ? 'grayscale(100%)' : 'none'
              }}>
                {card.reward?.assetType === 'coin' && (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14l-3-6 5-2.07L12 4l6.83 3.55L5.73 11zM12 2a10 10 0 1 0 10 10A10.011 10.011 0 0 0 12 2z" />
                  </svg>
                )}
                {card.reward?.assetType === 'gift' && (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v2h2v-2zm0-4h-2V7h2v2zm0-4h-2V3h2v2zm0-4h-2V1h2v2zm8 1h-2v2h2v-2zm0 4h-2v2h2v-2zm0 4h-2v6h2v-6zm-5 10h-2v2h2v-2zm0-8h-2V7h2v2zm0-4h-2V3h2V1zm0-4h-2V1H7v2h2v2h6v-2zm8-5c0-1.66-1.34-3-3--3S5 5.34 5 7 5 9 7 9s3 1.34 3 3 1.34 3 3 3s-1.34 3-3 3S11 11.66 11 11s-3-1.34-3-3z" />
                  </svg>
                )}
                {card.reward?.assetType === 'gift-card' && (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                    <path d="M7 7h10v2H7v-2zm0 4h8v2H7v-2zm0 4h4v2h-4v-2zm0-10V7h2v2h-2V7zm0 4v2h2v-2h-2v-2h-2v2zm2 7c0-1.66-1.34-3-3-3s-3 1.34-3 3v2h2v-2zm0-12c0-1.66-1.34-3-3-3s-3 1.34-3 3v2h2v-2zm6 7c0 1.66 1.34 3 3 3s3-1.34 3-3v-2h-2v2zm0-12c0-1.66-1.34-3-3-3s3-1.34 3-3v2h2v-2zm6 7c0 1.66 1.34 3 3 3s3-1.34 3-3v-2h-2v2z" />
                  </svg>
                )}
                {card.reward?.assetType === 'crown' && (
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2L2 7h20L12 2zm5.45 8.57l-1.42 2.86L17.21 12 14.09 8.82 11.55 11.37 8.96 8.82 5.79 12 8.55 15.18 3.1 9.32 5.79 12 2 17.29l1.42-2.86z" />
                  </svg>
                )}
              </div>
              <div className="reward-details">
                <h4>{card.reward?.title || 'Reward'}</h4>
                <p className="reward-amount">
                  {card.reward?.amount}{' '}{card.reward?.currency}
                </p>
                {card.badge && (
                  <span className="badge-badge">{card.badge}</span>
                )}
              </div>

              <div className="card-status" style={{
                background: card.status === 'CLAIMED' ? '#1a1a2e'
                              : card.status === 'TODAY' ? 'rgba(245, 158, 11, 0.2)'
                              : card.status === 'LOCKED' ? 'rgba(255, 255, 255, 0.05)'
                              : 'transparent',
              borderColor: card.status === 'TODAY' ? '#f59e0b'
                           : card.status === 'CLAIMED' ? '#22c55e'
                           : '#374151',
              }}>
                {card.status}
              </div>

              {/* Claim button - only show for TODAY and only if can claim */}
              {card.status === 'TODAY' && canClaim && (
                <button
                  onClick={() => startCpaDemo()}
                  className="claim-btn"
                  disabled={cpaState !== 'idle'}
                >
                  Claim Reward
                </button>
              )}

              {card.status === 'CLAIMED' && (
                <span className="checked-icon">✓</span>
              )}
              {card.status === 'LOCKED' && (
                <span className="locked-icon">🔒</span>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* CPA Demo State */}
      {cpaState === 'showing' && (
        <div className="cpa-overlay">
          <div className="cpa-content">
            <div className="cpa-icon">🏆</div>
            <h3>Preparing your reward...</h3>
            <p>Advertisement / Reward Verification</p>
            <p>Please wait...</p>
            <button onClick={() => setCpaState('completed')} className="skip-btn">Skip</button>
          </div>
        </div>
      )}

      {/* Footer/Trust Strip */}
      <footer className="trust-footer">
        <p>VELoop Rewards — Daily Streak System</p>
        <p>Backend-powered streak logic • Server-time countdown • Wallet-integrated rewards</p>
      </footer>
    </div>
  )
}