'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@/components/auth-provider'

export function Loader() {
  const { session } = useAuth()
  const token = session?.token
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let mounted = true

    async function checkAuth() {
      if (!token) {
        if (mounted) setReady(true)
        return
      }

      try {
        // Quick auth check - verify token is valid
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (res.ok && mounted) {
          setReady(true)
        } else if (mounted) {
          // Auth failed, logout
          // In a real app, would destroy session
          setReady(true)
        }
      } catch (err) {
        if (mounted) setReady(true)
      }
    }

    checkAuth()
    return () => { mounted = false }
  }, [token])

  if (!ready) return <div className="loader-wrapper">
    <div className="loader-content">
      <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor" className="loader-svg">
        <path d="M12 2L2 7h20L12 2zm-2 12l-4-4 1.41-1.41L10 14.17l5.29-5.3L17 9l-6 6.01z" />
      </svg>
      <h2>VELoop Rewards</h2>
      <p>Loading your streak...</p>
    </div>
  </div>

  return null
}