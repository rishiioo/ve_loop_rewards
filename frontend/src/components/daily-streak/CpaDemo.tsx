'use client'

import { useState } from 'react'

export function CpaDemo({ onComplete }: { onComplete: () => void }) {
  const [state, setState] = useState<'idle' | 'showing' | 'completed'>('idle')

  const start = () => {
    setState('showing')
    const timer = setTimeout(() => {
      setState('completed')
      onComplete()
    }, 3000)
    return () => clearTimeout(timer)
  }

  if (state === 'showing') {
    return (
      <div className="cpa-overlay">
        <div className="cpa-content">
          <div className="cpa-icon">🏆</div>
          <h3>Preparing your reward...</h3>
          <p>Advertisement / Reward Verification</p>
          <p>Please wait...</p>
        </div>
      </div>
    )
  }

  return null
}