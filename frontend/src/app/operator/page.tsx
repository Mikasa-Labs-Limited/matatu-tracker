"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useGeolocation } from "@/hooks/useGeolocation";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Vehicle } from "@/lib/types";

const SEND_EVERY_MS = 5000;

export default function OperatorDashboard() {
  const { user, token, ready } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState("");
  const [fare, setFare] = useState("");
  const [lastPing, setLastPing] = useState<Date | null>(null);
  const [pingError, setPingError] = useState<string | null>(null);
  const { position, error: geoError, watching, start, stop } = useGeolocation();
  const lastSent = useRef(0);

  const allowed = user?.role === "OPERATOR" || user?.role === "ADMIN";

  useEffect(() => {
    if (!token || !allowed) return;
    api<Vehicle[]>("/api/vehicles/mine", { token })
      .then((v) => {
        setVehicles(v ?? []);
        if (v?.[0]) {
          setVehicleId(v[0].id);
          setFare(String(v[0].currentFare));
        }
      })
      .catch(() => setPingError("Couldn't load your matatus. Try again."));
  }, [token, allowed]);

  useEffect(() => {
    if (!watching || !position || !vehicleId || !token) return;
    const now = Date.now();
    if (now - lastSent.current < SEND_EVERY_MS) return;
    lastSent.current = now;
    const f = Number(fare);
    api(`/api/vehicles/${vehicleId}/ping`, {
      method: "POST",
      token,
      body: { lat: position.lat, lng: position.lng, ...(f > 0 ? { fare: f } : {}) },
    })
      .then(() => {
        setLastPing(new Date());
        setPingError(null);
      })
      .catch((e) => setPingError(e instanceof Error ? e.message : "Couldn't send your location."));
  }, [position, watching, vehicleId, token, fare]);

  if (!ready) return null;

  if (!user) {
    return (
      <main className="mx-auto mt-12 max-w-md px-4">
        <p>
          <Link href="/login" className="font-semibold text-brand underline">Sign in</Link> with an operator account to share your matatu's location.
        </p>
      </main>
    );
  }

  if (!allowed) {
    return (
      <main className="mx-auto mt-12 max-w-md px-4">
        <h1 className="font-display text-2xl font-extrabold">Operator accounts only</h1>
        <p className="mt-2 text-asphalt-500">Your account is a commuter account. Ask a Mikasa Labs admin to upgrade it if you run a matatu.</p>
      </main>
    );
  }

  return (
    <main className="mx-auto mt-8 w-full max-w-lg px-4">
      <h1 className="font-display text-3xl font-extrabold">My matatus</h1>

      {vehicles.length === 0 ? (
        <p className="mt-4 text-asphalt-500">No matatus are assigned to your account yet. An admin needs to add one.</p>
      ) : (
        <div className="mt-6 space-y-5">
          <label className="block text-sm">
            Matatu
            <select
              value={vehicleId}
              onChange={(e) => {
                setVehicleId(e.target.value);
                const v = vehicles.find((x) => x.id === e.target.value);
                if (v) setFare(String(v.currentFare));
              }}
              disabled={watching}
              className="mt-1 w-full rounded-md border border-asphalt-700 bg-asphalt-900 px-3 py-2"
            >
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>{v.plateNumber} ({v.saccoName})</option>
              ))}
            </select>
          </label>

          <label className="block text-sm">
            Fare right now (KSh)
            <input
              type="number"
              min={0}
              value={fare}
              onChange={(e) => setFare(e.target.value)}
              className="mt-1 w-full rounded-md border border-asphalt-700 bg-asphalt-900 px-3 py-2"
            />
            <span className="mt-1 block text-xs text-asphalt-500">Commuters see this fare. It's sent with your next location update.</span>
          </label>

          {watching ? (
            <button onClick={stop} className="w-full rounded-md border-2 border-signal py-3 font-bold text-signal">
              Stop sharing location
            </button>
          ) : (
            <button onClick={start} className="w-full rounded-md bg-psv py-3 font-bold text-asphalt-950">
              Start sharing location
            </button>
          )}

          <div aria-live="polite" className="space-y-1 text-sm">
            {watching && !position && <p className="text-asphalt-500">Waiting for a GPS fix…</p>}
            {watching && lastPing && <p>Last sent at {lastPing.toLocaleTimeString()}. Commuters can see you on the map.</p>}
            {geoError && <p role="alert" className="text-signal">{geoError}</p>}
            {pingError && <p role="alert" className="text-signal">{pingError}</p>}
            {watching && <p className="text-xs text-asphalt-500">Keep this page open and the screen on while you drive.</p>}
          </div>
        </div>
      )}
    </main>
  );
}
