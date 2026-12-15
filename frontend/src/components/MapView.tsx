"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect } from "react";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from "react-leaflet";
import { ALERT_LABELS, type LiveVehicle, type Stage, type TrafficAlert } from "@/lib/types";

const vehicleIcon = L.divIcon({ className: "", html: '<span class="vehicle-dot"></span>', iconSize: [20, 20], iconAnchor: [10, 10] });
const alertIcon = L.divIcon({ className: "", html: '<span class="alert-pin">!</span>', iconSize: [26, 26], iconAnchor: [13, 13] });

const NAIROBI: [number, number] = [-1.2921, 36.8219];

function FitToRoute({ points }: { points: [number, number][] }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (points.length > 1) map.fitBounds(points, { padding: [48, 48] });
    else if (points.length === 1) map.setView(points[0], 14);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

interface Props {
  stages: Stage[];
  vehicles: LiveVehicle[];
  alerts: TrafficAlert[];
}

export default function MapView({ stages, vehicles, alerts }: Props) {
  const line = stages.map((s) => [s.latitude, s.longitude] as [number, number]);

  return (
    <MapContainer center={NAIROBI} zoom={12} scrollWheelZoom className="h-full w-full">
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitToRoute points={line} />
      {line.length > 1 && <Polyline positions={line} pathOptions={{ color: "#1590FF", weight: 5, opacity: 0.85 }} />}
      {stages.map((s) => (
        <CircleMarker
          key={s.id}
          center={[s.latitude, s.longitude]}
          radius={7}
          pathOptions={{ color: "#050D18", weight: 3, fillColor: "#EAF2FA", fillOpacity: 1 }}
        >
          <Popup>{s.name}</Popup>
        </CircleMarker>
      ))}
      {alerts.map((a) => (
        <Marker key={a.id} position={[a.latitude, a.longitude]} icon={alertIcon}>
          <Popup>
            <strong>{ALERT_LABELS[a.alertType]}</strong>
            {a.description && <div>{a.description}</div>}
            <div>{a.upvotes} confirmed</div>
          </Popup>
        </Marker>
      ))}
      {vehicles.map((v) => (
        <Marker key={v.id} position={[v.lat, v.lng]} icon={vehicleIcon}>
          <Popup>
            <strong>{v.plate}</strong>
            <div>Fare: KSh {v.fare}</div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
