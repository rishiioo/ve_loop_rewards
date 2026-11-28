'use client'

import { useEffect, useState } from 'react'

export function StreakSkeleton() {
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    // Simulate API fetch time
    const timer = setTimeout(() => setLoaded(true), 800)
    return () => clearTimeout(timer)
  }, [])

  if (!loaded) return (
    <div className="skeleton-grid">
      <div className="skeleton-header" style={{ height: '48px', marginBottom: '16px' }} />
      <div className="skeleton-hero" style={{ height: '120px', marginBottom: '24px', borderRadius: '8px' }} />
      <div className="skeleton-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div className="skeleton-stat" style={{ height: '24px', width: '80px', borderRadius: '4px' }} />
        <div className="skeleton-stat" style={{ height: '24px', width: '80px', borderRadius: '4px' }} />
        <div className="skeleton-stat" style={{ height: '24px', width: '80px', borderRadius: '4px' }} />
      </div>
      <div className="skeleton-ultimate" style={{ height: '80px', margin: '24px 0', borderRadius: '8px' }} />
      <div className="skeleton-cards" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="skeleton-card" style={{ height: '140px', borderRadius: '8px' }} />
        ))}
      </div>
    </div>
  )

  return null
}