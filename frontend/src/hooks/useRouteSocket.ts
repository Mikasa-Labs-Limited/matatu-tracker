"use client";

import { useEffect, useRef, useState } from "react";
import { WS_URL } from "@/lib/api";
import type { WsMessage } from "@/lib/types";

export type SocketStatus = "connecting" | "live" | "reconnecting";

/** Subscribes to live updates for one route and reconnects with backoff if the connection drops. */
export function useRouteSocket(routeId: string | null, onMessage: (msg: WsMessage) => void): SocketStatus {
  const [status, setStatus] = useState<SocketStatus>("connecting");
  const handler = useRef(onMessage);

  useEffect(() => {
    handler.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!routeId) return;
    let ws: WebSocket | null = null;
    let retries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let closed = false;

    const connect = () => {
      setStatus(retries === 0 ? "connecting" : "reconnecting");
      ws = new WebSocket(`${WS_URL}/ws/routes/${routeId}`);
      ws.onopen = () => {
        retries = 0;
        setStatus("live");
      };
      ws.onmessage = (e) => {
        try { handler.current(JSON.parse(e.data) as WsMessage); } catch {}
      };
      ws.onclose = () => {
        if (closed) return;
        retries += 1;
        setStatus("reconnecting");
        timer = setTimeout(connect, Math.min(1000 * 2 ** retries, 15000));
      };
    };

    connect();
    return () => {
      closed = true;
      if (timer) clearTimeout(timer);
      ws?.close();
    };
  }, [routeId]);

  return status;
}
