"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import AlertModal from "@/components/AlertModal";
import FareTicker from "@/components/FareTicker";
import MapLoader from "@/components/MapLoader";
import { useRouteSocket } from "@/hooks/useRouteSocket";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ALERT_LABELS, type LiveVehicle, type Route, type TrafficAlert, type WsMessage } from "@/lib/types";

export default function CommuterDashboard() {
  const { token } = useAuth();
  const [routes, setRoutes] = useState<Route[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [route, setRoute] = useState<Route | null>(null);
  const [vehicles, setVehicles] = useState<Record<string, LiveVehicle>>({});
  const [alerts, setAlerts] = useState<TrafficAlert[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Route[]>("/api/routes")
      .then((r) => {
        setRoutes(r);
        if (r[0]) setSelectedId(r[0].id);
      })
      .catch(() => setError("Couldn't load routes. Check that the API is running on port 8080."));
  }, []);

  const loadRoute = useCallback(async (id: string) => {
    const [detail, active] = await Promise.all([
      api<Route>(`/api/routes/${id}`),
      api<TrafficAlert[]>(`/api/routes/${id}/alerts`),
    ]);
    setRoute(detail);
    setAlerts(active ?? []);
    const live: Record<string, LiveVehicle> = {};
    for (const v of detail.vehicles ?? []) {
      if (v.currentLat === 0 && v.currentLng === 0) continue; // never pinged
      live[v.id] = { id: v.id, plate: v.plateNumber, lat: v.currentLat, lng: v.currentLng, fare: v.currentFare, at: v.lastPingedAt };
    }
    setVehicles(live);
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    setRoute(null);
    loadRoute(selectedId).catch(() => setError("Couldn't load this route. Try again."));
  }, [selectedId, loadRoute]);

  const onMessage = useCallback((m: WsMessage) => {
    if (m.type === "vehicle_ping") {
      setVehicles((prev) => ({
        ...prev,
        [m.vehicleId]: { id: m.vehicleId, plate: m.plate, lat: m.lat, lng: m.lng, fare: m.fare, at: m.at },
      }));
    } else if (m.type === "traffic_alert") {
      setAlerts((prev) => (prev.some((a) => a.id === m.alert.id) ? prev : [m.alert, ...prev]));
    }
  }, []);

  const status = useRouteSocket(selectedId, onMessage);
  const live = Object.values(vehicles);

  async function upvote(id: string) {
    if (!token) return;
    try {
      await api(`/api/alerts/${id}/upvote`, { method: "POST", token });
      setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, upvotes: a.upvotes + 1 } : a)));
    } catch {}
  }

  const minutesLeft = (a: TrafficAlert) => Math.max(0, Math.round((new Date(a.expiresAt).getTime() - Date.now()) / 60000));

  return (
    <div className="flex h-[calc(100dvh-3.5rem-3px)] flex-col md:flex-row">
      <main className="relative min-h-[40vh] flex-1 md:order-2">
        <MapLoader stages={route?.stages ?? []} vehicles={live} alerts={alerts} />
      </main>

      <aside className="max-h-[52vh] w-full space-y-5 overflow-y-auto border-t border-asphalt-700 bg-asphalt-900 p-4 md:order-1 md:max-h-none md:w-[24rem] md:border-r md:border-t-0">
        {error && <p role="alert" className="rounded-md bg-signal/15 p-3 text-sm text-signal">{error}</p>}

        <section aria-label="Routes">
          <h2 className="mb-2 font-display text-lg font-bold">Routes</h2>
          <ul className="space-y-2">
            {routes.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => setSelectedId(r.id)}
                  aria-pressed={r.id === selectedId}
                  className={`flex w-full items-center gap-3 rounded-md border-2 p-2 text-left ${
                    r.id === selectedId ? "border-psv bg-asphalt-800" : "border-asphalt-700 hover:border-asphalt-500"
                  }`}
                >
                  <span className="grid h-9 min-w-[3rem] place-items-center rounded bg-psv px-2 font-display text-lg font-extrabold text-asphalt-950">
                    {r.routeNumber}
                  </span>
                  <span className="text-sm font-semibold">{r.name}</span>
                </button>
              </li>
            ))}
            {routes.length === 0 && !error && <li className="text-sm text-asphalt-500">Loading routes…</li>}
          </ul>
        </section>

        {route && <FareTicker route={route} vehicles={live} />}

        {route && (
          <p className="text-sm text-asphalt-500">
            {status === "live" ? `${live.length} ${live.length === 1 ? "matatu" : "matatus"} on the map, updating live.` : status === "connecting" ? "Connecting to live updates…" : "Live updates dropped. Reconnecting…"}
          </p>
        )}

        {route?.stages && route.stages.length > 0 && (
          <section aria-label="Stages">
            <h2 className="mb-2 font-display text-lg font-bold">Stages</h2>
            <ol className="list-inside list-decimal space-y-1 text-sm">
              {route.stages.map((s) => (
                <li key={s.id}>{s.name}</li>
              ))}
            </ol>
          </section>
        )}

        <section aria-label="Traffic alerts">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">Traffic alerts</h2>
            {route &&
              (token ? (
                <button onClick={() => setShowModal(true)} className="rounded-md bg-psv px-3 py-1.5 text-sm font-bold text-asphalt-950">
                  Report a problem
                </button>
              ) : (
                <Link href="/login" className="text-sm font-semibold text-brand underline">Sign in to report</Link>
              ))}
          </div>
          {alerts.length === 0 ? (
            <p className="text-sm text-asphalt-500">No problems reported on this route in the last 45 minutes.</p>
          ) : (
            <ul className="space-y-2">
              {alerts.map((a) => (
                <li key={a.id} className="rounded-md border border-asphalt-700 bg-asphalt-800 p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <strong>{ALERT_LABELS[a.alertType]}</strong>
                    <span className="text-xs text-asphalt-500">{minutesLeft(a)} min left</span>
                  </div>
                  {a.description && <p className="mt-1">{a.description}</p>}
                  <div className="mt-2 flex items-center gap-3 text-xs text-asphalt-500">
                    <span>{a.upvotes} confirmed</span>
                    {token && (
                      <button onClick={() => upvote(a.id)} className="font-semibold text-psv hover:underline">
                        Confirm
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>

      {showModal && route && token && (
        <AlertModal
          route={route}
          stages={route.stages ?? []}
          token={token}
          onClose={() => setShowModal(false)}
          onCreated={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
