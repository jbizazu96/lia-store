"use client";

import dynamic from "next/dynamic";

export interface MapPin {
  kind: "store" | "home";
  latitude: number;
  longitude: number;
  label?: string;
}

/* The map is large, so it is only loaded where one shows. */
const MapLibreView = dynamic(() => import("./MapLibreView"), {ssr: false});

/** Streets around one or more places. A picture, not a map to move. */
export function StreetMap({pins, className = ""}: {pins: MapPin[]; className?: string}) {
  return (
    <div className={`relative overflow-hidden bg-[#eef0e8] ${className}`}>
      <MapLibreView pins={pins} />
      {/* The credit is required. */}
      <p className="absolute bottom-0 right-0 rounded-tl-lg bg-white/85 px-2 py-0.5 text-[10px] leading-[14px] text-slate-600">
        <a href="https://openfreemap.org" target="_blank" rel="noreferrer">OpenFreeMap</a> © <a href="https://www.openmaptiles.org" target="_blank" rel="noreferrer">OpenMapTiles</a>, data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a>
      </p>
    </div>
  );
}
