"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { MapMarker, MapViewProps } from "./types";

const TONE_COLOR: Record<NonNullable<MapMarker["tone"]>, string> = {
  aqua: "#4DE0D0",
  coral: "#FF7A6B",
  sun: "#FFD36E",
  sand: "#F1E8D5",
};

function pin(tone: MapMarker["tone"] = "aqua", active = false) {
  const color = TONE_COLOR[tone];
  return L.divIcon({
    className: "",
    iconSize: [22, 22],
    iconAnchor: [11, 11],
    html: `<span style="display:block;width:${active ? 22 : 16}px;height:${active ? 22 : 16}px;border-radius:9999px;background:${color};border:3px solid #071B2C;box-shadow:0 0 0 2px ${color}66,0 0 16px ${color}"></span>`,
  });
}

function FitBounds({ markers }: { markers: MapMarker[] }) {
  const map = useMap();
  useEffect(() => {
    if (markers.length > 1) {
      map.fitBounds(L.latLngBounds(markers.map((m) => [m.lat, m.lng])), { padding: [40, 40], maxZoom: 11 });
    } else if (markers.length === 1) {
      map.setView([markers[0].lat, markers[0].lng], Math.max(map.getZoom(), 11));
    }
  }, [map, markers]);
  return null;
}

function PickHandler({ onPick }: { onPick: (lat: number, lng: number) => void }) {
  useMapEvents({ click: (e) => onPick(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5))) });
  return null;
}

/** Leaflet + OpenStreetMap tiles (no API key), darkened via CSS. Client-only; loaded lazily by MapView. */
export default function LeafletMap({ markers, center, zoom = 6, onPick, className }: MapViewProps) {
  const start = center ?? (markers[0] ? { lat: markers[0].lat, lng: markers[0].lng } : { lat: 40, lng: 5 });
  return (
    <MapContainer center={[start.lat, start.lng]} zoom={zoom} scrollWheelZoom={false} className={className} style={{ background: "#04111c" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxZoom={19}
      />
      {markers.map((m) => (
        <Marker key={m.id} position={[m.lat, m.lng]} icon={pin(m.tone, m.active)} title={m.label}>
          <Popup>
            <strong>{m.label}</strong>
            {m.detail && <div>{m.detail}</div>}
            {m.href && (
              <a href={m.href} style={{ color: "#087E95" }}>
                Open
              </a>
            )}
          </Popup>
        </Marker>
      ))}
      {!center && <FitBounds markers={markers} />}
      {onPick && <PickHandler onPick={onPick} />}
    </MapContainer>
  );
}
