"use client";

import { Navigate, Route, Routes } from "react-router-dom";
import { LoginScreen } from "./login-screen";
import { RegisterScreen } from "./register-screen";
import { StreakScreen } from "./streak-screen";
import { ForgotPasswordScreen } from "./forgot-password-screen";
import { ResetPasswordScreen } from "./reset-password-screen";

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginScreen />} />
      <Route path="/daily-streak" element={<StreakScreen />} />
      <Route path="/register" element={<RegisterScreen />} />
      <Route path="/forgot-password" element={<ForgotPasswordScreen />} />
      <Route path="/reset-password" element={<ResetPasswordScreen />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
