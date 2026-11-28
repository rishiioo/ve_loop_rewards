'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { BrowserRouter } from 'react-router-dom'
import { AuthProvider } from './auth-provider'

export function AppProviders({ children }: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return <AuthProvider>{mounted ? <BrowserRouter>{children}</BrowserRouter> : null}</AuthProvider>
}
