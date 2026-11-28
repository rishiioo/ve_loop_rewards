import { createContext, useContext, useMemo, useState } from 'react'

type Session = { token: string; email: string } | null

type AuthContextValue = {
  session: Session | null
  setSession: (session: Session | null) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside AuthProvider')
  return context
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)

  const value = useMemo(() => ({ session, setSession }), [session])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}