"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { ALERT_LABELS, type AlertType, type Route, type Stage } from "@/lib/types";

interface Props {
  route: Route;
  stages: Stage[];
  token: string;
  onClose: () => void;
  onCreated: () => void;
}

export default function AlertModal({ route, stages, token, onClose, onCreated }: Props) {
  const [type, setType] = useState<AlertType>("HEAVY_TRAFFIC");
  const [description, setDescription] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locNote, setLocNote] = useState("Finding your location…");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fallback = stages[0] ? { lat: stages[0].latitude, lng: stages[0].longitude } : null;
    if (!("geolocation" in navigator)) {
      setCoords(fallback);
      setLocNote("Location isn't available, so this alert will be placed at the start of the route.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setCoords({ lat: p.coords.latitude, lng: p.coords.longitude });
        setLocNote("The alert will be placed at your current location.");
      },
      () => {
        setCoords(fallback);
        setLocNote("Location was blocked, so this alert will be placed at the start of the route.");
      },
      { timeout: 8000 }
    );
  }, [stages]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit() {
    if (!coords) return;
    setBusy(true);
    setError(null);
    try {
      await api("/api/alerts", {
        method: "POST",
        token,
        body: { routeId: route.id, alertType: type, description, lat: coords.lat, lng: coords.lng },
      });
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't send the alert. Try again.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[1000] grid place-items-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="alert-title"
        className="w-full max-w-md rounded-lg bg-asphalt-800 p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="alert-title" className="font-display text-xl font-bold">
          Report a problem on route {route.routeNumber}
        </h2>
        <fieldset className="mt-4">
          <legend className="mb-2 text-sm text-asphalt-500">What's happening?</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(ALERT_LABELS) as AlertType[]).map((t) => (
              <label
                key={t}
                className={`cursor-pointer rounded-md border-2 px-3 py-2 text-sm font-semibold ${
                  type === t ? "border-psv bg-psv text-asphalt-950" : "border-asphalt-700 hover:border-asphalt-500"
                }`}
              >
                <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="sr-only" />
                {ALERT_LABELS[t]}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="mt-4 block text-sm text-asphalt-500" htmlFor="desc">
          Details (optional)
        </label>
        <textarea
          id="desc"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={200}
          rows={3}
          className="mt-1 w-full rounded-md border border-asphalt-700 bg-asphalt-900 p-2 text-sm"
          placeholder="For example: stationary from Prestige to Adams"
        />
        <p className="mt-2 text-xs text-asphalt-500">{locNote}</p>
        {error && <p role="alert" className="mt-2 text-sm text-signal">{error}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md px-4 py-2 text-sm font-semibold text-asphalt-500 hover:text-mist">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={busy || !coords}
            className="rounded-md bg-psv px-4 py-2 text-sm font-bold text-asphalt-950 disabled:opacity-50"
          >
            {busy ? "Sending…" : "Send alert"}
          </button>
        </div>
      </div>
    </div>
  );
}
