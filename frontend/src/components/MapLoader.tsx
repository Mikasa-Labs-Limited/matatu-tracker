"use client";

import dynamic from "next/dynamic";

const MapLoader = dynamic(() => import("./MapView"), {
  ssr: false,
  loading: () => <div className="grid h-full w-full place-items-center bg-asphalt-900 text-asphalt-500">Loading map…</div>,
});

export default MapLoader;
