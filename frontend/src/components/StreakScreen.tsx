import React from 'react'
import './streak-screen.module.css'

interface RewardItem {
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

interface StreakData {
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

interface Props {
  streakData: StreakData | null
  onClaim: (day: number) => void
}

export function StreakScreen({ streakData, onClaim }: Props) {
  if (!streakData) return <div>Loading...</div>

  return (
    <div className="row">
      <div className="col-md-4">
        <div className="card mb-3">
          <div className="card-header">Current Streak</div>
          <div className="card-body">
            <h5 className="card-title">{streakData.streak.currentStreak} days</h5>
            <p className="card-text">Current day: {streakData.streak.currentDay}</p>
            <p className="card-text">Status: {streakData.streak.status}</p>
            <p className="card-text">Total rewards: {streakData.streak.totalRewards}</p>
            <p className="card-text">Last checked in: {new Date(streakData.serverTime).toLocaleDateString()}</p>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="card mb-3">
          <div className="card-header">Next Reward</div>
          <div className="card-body">
            <h5 className="card-title">Day {streakData.nextReward.day}</h5>
            <p className="card-text">Amount: {streakData.nextReward.amount} {streakData.nextReward.currency}</p>
            <p className="card-title">{streakData.nextReward.title}</p>
            <p className="card-text">{streakData.nextReward.subtitle}</p>
          </div>
        </div>
      </div>
      <div className="col-md-4">
        <div className="card mb-3">
          <div className="card-header">Ultimate Reward</div>
          <div className="card-body">
            <h5 className="card-title">Day {streakData.ultimateReward.day}</h5>
            <p className="card-text">Amount: {streakData.ultimateReward.amount} {streakData.ultimateReward.currency}</p>
            <p className="card-title">{streakData.ultimateReward.title}</p>
            <p className="card-text">{streakData.ultimateReward.subtitle}</p>
          </div>
        </div>
      </div>
    </div>
  )
}