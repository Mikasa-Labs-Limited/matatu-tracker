"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "./types";

interface AuthState {
  user: User | null;
  token: string | null;
  ready: boolean;
  signIn: (token: string, user: User) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthState | null>(null);
const KEY = "matatu-auth";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        setUser(saved.user);
        setToken(saved.token);
      }
    } catch {}
    setReady(true);
  }, []);

  const signIn = useCallback((t: string, u: User) => {
    setToken(t);
    setUser(u);
    try { localStorage.setItem(KEY, JSON.stringify({ token: t, user: u })); } catch {}
  }, []);

  const signOut = useCallback(() => {
    setToken(null);
    setUser(null);
    try { localStorage.removeItem(KEY); } catch {}
  }, []);

  return <AuthContext.Provider value={{ user, token, ready, signIn, signOut }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
