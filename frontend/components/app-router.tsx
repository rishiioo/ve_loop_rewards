'use client'

import { Navigate, Route, Routes } from 'react-router-dom'
import { LoginScreen } from './login-screen'
import { RegisterScreen } from './register-screen'
import { DailyStreakPage } from '../src/components/daily-streak/DailyStreakPage'

export function AppRouter() {
  return <Routes>
    <Route path="/login" element={<LoginScreen />} />
    <Route path="/daily-streak" element={<DailyStreakPage />} />
    <Route path="/register" element={<RegisterScreen />} />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>
}
