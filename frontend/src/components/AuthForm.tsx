"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { User } from "@/lib/types";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { signIn } = useAuth();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isLogin = mode === "login";

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ token: string; user: User }>(`/api/auth/${mode}`, {
        method: "POST",
        body: isLogin ? { email, password } : { username, email, password },
      });
      signIn(res.token, res.user);
      router.push(res.user.role === "COMMUTER" ? "/" : "/operator");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
      setBusy(false);
    }
  }

  const field = "mt-1 w-full rounded-md border border-asphalt-700 bg-asphalt-900 px-3 py-2";

  return (
    <main className="mx-auto mt-12 w-full max-w-sm px-4">
      <h1 className="font-display text-3xl font-extrabold">{isLogin ? "Sign in" : "Create your account"}</h1>
      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {!isLogin && (
          <label className="block text-sm">
            Username
            <input className={field} value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} autoComplete="username" />
          </label>
        )}
        <label className="block text-sm">
          Email
          <input className={field} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        </label>
        <label className="block text-sm">
          Password
          <input
            className={field}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={isLogin ? 1 : 8}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />
          {!isLogin && <span className="mt-1 block text-xs text-asphalt-500">At least 8 characters.</span>}
        </label>
        {error && <p role="alert" className="text-sm text-signal">{error}</p>}
        <button disabled={busy} className="w-full rounded-md bg-psv py-2.5 font-bold text-asphalt-950 disabled:opacity-50">
          {busy ? "Please wait…" : isLogin ? "Sign in" : "Create account"}
        </button>
      </form>
      <p className="mt-4 text-sm text-asphalt-500">
        {isLogin ? "New here? " : "Already have an account? "}
        <Link href={isLogin ? "/register" : "/login"} className="font-semibold text-brand underline">
          {isLogin ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </main>
  );
}
