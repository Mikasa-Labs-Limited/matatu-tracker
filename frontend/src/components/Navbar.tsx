"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export default function Navbar() {
  const { user, ready, signOut } = useAuth();

  return (
    <header className="h-14 border-b-[3px] border-psv bg-asphalt-950">
      <nav className="mx-auto flex h-full items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-extrabold tracking-tight">
          <img src="/mikasa-labs-logo.png" alt="" className="h-10 w-10 rounded-md object-cover" />
          <span>Matatu Tracker</span>
        </Link>
        <div className="flex items-center gap-4 text-sm">
          {ready && user && (user.role === "OPERATOR" || user.role === "ADMIN") && (
            <Link href="/operator" className="font-semibold hover:text-psv">My matatus</Link>
          )}
          {ready && user ? (
            <>
              <span className="hidden text-asphalt-500 sm:inline">{user.username}</span>
              <button onClick={signOut} className="font-semibold hover:text-psv">Sign out</button>
            </>
          ) : (
            ready && (
              <>
                <Link href="/login" className="font-semibold hover:text-psv">Sign in</Link>
                <Link href="/register" className="rounded-md bg-psv px-3 py-1.5 font-bold text-asphalt-950">Create account</Link>
              </>
            )
          )}
        </div>
      </nav>
    </header>
  );
}
