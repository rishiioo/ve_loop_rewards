import React from 'react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './auth-provider'
import { ClaimScreen } from './ClaimScreen'
import { StreakScreen } from './StreakScreen'
import 'bootstrap/dist/css/bootstrap.min.css'

function AuthScreen() {
  const { session, setSession } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!session) navigate('/login', { replace: true })
  }, [session, navigate])

  return session ? (
    <div className="container mt-4">
      <h1>VELoop Rewards - Daily Streak</h1>
      <hr />
      <StreakScreen />
      <ClaimScreen />
    </div>
  ) : (
    <div className="container mt-4">
      <h1>VELoop Rewards</h1>
      <p>Please log in to continue.</p>
    </div>
  )
}

export default AuthScreen