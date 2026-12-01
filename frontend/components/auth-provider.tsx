"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { TOKEN_KEY } from "@/services/apiClient";

type Session = { token: string; email: string } | null;
type AuthContextValue = {
  session: Session;
  ready: boolean;
  setSession: (session: Session) => void;
  logout: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);
const EMAIL_KEY = "veloop_email";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSessionState] = useState<Session>(null);
  const [ready, setReady] = useState(false);

  // Restore the JWT after a refresh. The token only proves identity; all streak state stays on the server.
  useEffect(() => {
    try {
      const token = window.localStorage.getItem(TOKEN_KEY);
      const email = window.localStorage.getItem(EMAIL_KEY) || "";
      if (token) setSessionState({ token, email });
    } catch {
      /* storage unavailable */
    }
    setReady(true);
  }, []);

  const setSession = useCallback((next: Session) => {
    setSessionState(next);
    try {
      if (next) {
        window.localStorage.setItem(TOKEN_KEY, next.token);
        window.localStorage.setItem(EMAIL_KEY, next.email);
      } else {
        window.localStorage.removeItem(TOKEN_KEY);
        window.localStorage.removeItem(EMAIL_KEY);
      }
    } catch {
      /* storage unavailable */
    }
  }, []);

  const logout = useCallback(() => setSession(null), [setSession]);
  const value = useMemo(
    () => ({ session, ready, setSession, logout }),
    [session, ready, setSession, logout],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
