"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import {useEffect, useRef, useState} from "react";
import {createPortal} from "react-dom";
import {LngLatBounds, Map as StreetsMap, Marker, setWorkerUrl} from "maplibre-gl";
import {House, Store} from "lucide-react";
import type {MapPin} from "./StreetMap";

/* OpenFreeMap: free for businesses and without a key, as in the app. */
const STYLE = "https://tiles.openfreemap.org/styles/liberty";
const CLOSEST = 15;

setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);

/* Pins stand above their place, and their names below it. */
const view = {padding: {top: 76, bottom: 44, left: 64, right: 64}, maxZoom: CLOSEST};

function Pin({kind, label}: MapPin) {
  const Icon = kind === "store" ? Store : House;
  return (
    <div className="flex flex-col items-center">
      <span className={`flex h-11 w-11 items-center justify-center rounded-full text-white shadow-lg ring-[3px] ring-white ${kind === "store" ? "bg-slate-900" : "bg-orange-700"}`}><Icon className="h-5 w-5" /></span>
      <span className={`-mt-1 h-3 w-3 rotate-45 ${kind === "store" ? "bg-slate-900" : "bg-orange-700"}`} />
      {label && <span className="absolute top-[56px] max-w-40 truncate rounded-full bg-white/90 px-2 py-0.5 text-xs font-bold text-slate-900 shadow-sm">{label}</span>}
    </div>
  );
}

export default function MapLibreView({pins}: {pins: MapPin[]}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<StreetsMap | null>(null);
  const [shown, setShown] = useState(false);
  const [holders, setHolders] = useState<HTMLElement[]>([]);
  /* Only a real change of places moves the map. */
  const places = JSON.stringify(pins.map(({longitude, latitude}) => [longitude, latitude]));

  useEffect(() => {
    if (!box.current) return;
    try {
      map.current = new StreetsMap({container: box.current, style: STYLE, interactive: false, attributionControl: false, center: [-95, 39], zoom: 3});
      map.current.once("load", () => setShown(true));
      map.current.on("error", ({error}) => console.warn("The map didn't load:", error?.message));
    } catch (error) {
      /* Some browsers can't draw maps. What is around it says the same in words. */
      console.warn("The map can't be shown:", error);
    }
    return () => {
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const streets = map.current;
    const points = JSON.parse(places) as [number, number][];
    if (!streets || points.length === 0) return;
    const markers = points.map((point) => new Marker({element: document.createElement("div"), anchor: "bottom"}).setLngLat(point).addTo(streets));
    setHolders(markers.map((marker) => marker.getElement()));
    const bounds = points.reduce((all, point) => all.extend(point), new LngLatBounds());
    streets.fitBounds(bounds, {...view, animate: streets.loaded(), duration: 1200});
    return () => markers.forEach((marker) => marker.remove());
  }, [places]);

  return (
    <div aria-hidden="true" className={`absolute inset-0 transition-opacity duration-500 ${shown ? "" : "opacity-0"}`}>
      <div ref={box} className="h-full w-full" />
      {holders.map((holder, index) => pins[index] && createPortal(<Pin {...pins[index]} />, holder, String(index)))}
    </div>
  );
}
