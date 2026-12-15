export type Role = "COMMUTER" | "OPERATOR" | "ADMIN";

export interface User {
  id: string;
  username: string;
  email: string;
  role: Role;
  saccoName?: string;
}

export interface Stage {
  id: string;
  routeId: string;
  name: string;
  latitude: number;
  longitude: number;
  sequence: number;
}

export interface Vehicle {
  id: string;
  plateNumber: string;
  saccoName: string;
  routeId: string;
  currentLat: number;
  currentLng: number;
  currentFare: number;
  isActive: boolean;
  lastPingedAt: string;
}

export interface Route {
  id: string;
  routeNumber: string;
  name: string;
  baseFare: number;
  stages?: Stage[];
  vehicles?: Vehicle[];
}

export type AlertType = "HEAVY_TRAFFIC" | "ACCIDENT" | "ROADBLOCK";

export interface TrafficAlert {
  id: string;
  routeId: string;
  reportedBy: string;
  alertType: AlertType;
  description: string;
  latitude: number;
  longitude: number;
  upvotes: number;
  expiresAt: string;
  createdAt: string;
}

/** A vehicle's latest known position and fare, from the REST snapshot or a WebSocket ping. */
export interface LiveVehicle {
  id: string;
  plate: string;
  lat: number;
  lng: number;
  fare: number;
  at: string;
}

export type WsMessage =
  | { type: "vehicle_ping"; vehicleId: string; plate: string; lat: number; lng: number; fare: number; at: string }
  | { type: "traffic_alert"; alert: TrafficAlert };

export const ALERT_LABELS: Record<AlertType, string> = {
  HEAVY_TRAFFIC: "Heavy traffic",
  ACCIDENT: "Accident",
  ROADBLOCK: "Roadblock",
};
