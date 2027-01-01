"use client";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Circle, MapContainer, Marker, Polyline, TileLayer, useMap, useMapEvents } from "react-leaflet";
import { useEffect } from "react";
import type { RescueLocation } from "@/db/schema";

const icon = L.divIcon({ className: "rescue-marker", html: '<span style="display:block;width:18px;height:18px;background:#c1272d;border:3px solid #f2ede4;box-shadow:0 0 0 1px #14110e"></span>', iconSize: [18, 18], iconAnchor: [9, 9] });
function Recenter({ center }: { center: [number, number] }) {
  const map = useMap(); useEffect(() => { map.setView(center, Math.max(map.getZoom(), 13)); }, [center, map]); return null;
}
function ClickPicker({ onPick }: { onPick: (lat: number, lon: number) => void }) {
  useMapEvents({ click(event) { onPick(event.latlng.lat, event.latlng.lng); } }); return null;
}

export function RescueMap({ locations, onPick }: { locations: RescueLocation[]; onPick: (lat: number, lon: number) => void }) {
  const last = locations.at(-1);
  const center: [number, number] = last ? [last.latitude, last.longitude] : [24.7136, 46.6753];
  const path = locations.map((l) => [l.latitude, l.longitude] as [number, number]);
  return (
    <MapContainer center={center} zoom={last ? 15 : 5} scrollWheelZoom className="h-[26rem] w-full bg-paper-2" preferCanvas>
      <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <Recenter center={center} /><ClickPicker onPick={onPick} />
      {path.length > 1 && <Polyline positions={path} pathOptions={{ color: "#1b3a5c", weight: 3, opacity: 0.75 }} />}
      {last && <>
        <Marker position={[last.latitude, last.longitude]} icon={icon} />
        <Circle center={[last.latitude, last.longitude]} radius={last.accuracyMeters} pathOptions={{ color: "#c1272d", fillColor: "#c1272d", fillOpacity: 0.09, weight: 1.5 }} />
      </>}
    </MapContainer>
  );
}
