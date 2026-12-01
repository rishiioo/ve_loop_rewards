import { request } from "./apiClient";

export const login = (email, password) =>
  request("/api/auth/login", {
    method: "POST",
    body: { email, password },
    auth: false,
  });
export const register = (name, email, password) =>
  request("/api/auth/register", {
    method: "POST",
    body: { name, email, password },
    auth: false,
  });
export const getMe = () => request("/api/auth/me");
export const googleLogin = (credential) =>
  request("/api/auth/google", {
    method: "POST",
    body: { credential },
    auth: false,
  });
export const forgotPassword = (email) =>
  request("/api/auth/forgot-password", {
    method: "POST",
    body: { email },
    auth: false,
  });
export const resetPassword = (token, newPassword) =>
  request("/api/auth/reset-password", {
    method: "POST",
    body: { token, newPassword },
    auth: false,
  });
