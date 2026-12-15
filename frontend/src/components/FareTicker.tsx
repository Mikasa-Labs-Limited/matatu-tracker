import type { LiveVehicle, Route } from "@/lib/types";

export default function FareTicker({ route, vehicles }: { route: Route; vehicles: LiveVehicle[] }) {
  const fares = vehicles.map((v) => v.fare).filter((f) => f > 0);
  const low = fares.length ? Math.min(...fares) : route.baseFare;
  const high = fares.length ? Math.max(...fares) : route.baseFare;
  const above = fares.length > 0 && high > route.baseFare;

  return (
    <section aria-label="Current fare" className="rounded-md border-2 border-psv bg-asphalt-950 px-4 py-3">
      <div className="flex items-baseline gap-2">
        <span className="font-display text-sm text-psv">KSh</span>
        <span className="font-display text-5xl font-extrabold leading-none text-psv" aria-live="polite">
          {low === high ? low : `${low}–${high}`}
        </span>
      </div>
      <p className="mt-2 text-sm text-asphalt-500">
        {fares.length === 0
          ? "Usual fare. No matatus are sharing a live fare right now."
          : `${fares.length} ${fares.length === 1 ? "matatu" : "matatus"} reporting${
              above ? `, above the usual KSh ${route.baseFare}` : ""
            }.`}
      </p>
    </section>
  );
}
