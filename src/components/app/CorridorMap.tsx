import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Shipment, TransitStop, WeatherShift } from "@/services/transitSeed";
export function shipmentPosition(s: Shipment) {
  const index = Math.min(s.stops.length - 2, Math.floor((s.progress / 100) * (s.stops.length - 1)));
  const a = s.stops[index];
  const b = s.stops[index + 1];
  if (!a || !b) return { lat: 0, lng: 0 };
  const f = (s.progress / 100) * (s.stops.length - 1) - index;
  return { lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f };
}
const project = (lat: number, lng: number) => ({ x: (lng - 67) * 23, y: (36 - lat) * 19 });
const LAND = [
  [68.2, 23.5],
  [70, 22],
  [72, 20],
  [72.7, 18],
  [73.5, 16],
  [74.5, 14],
  [75.5, 12],
  [77.5, 8.2],
  [79, 10],
  [80.2, 13],
  [81, 16],
  [84, 19],
  [87, 21],
  [89, 22],
  [88, 25],
  [91, 26],
  [94, 27],
  [95, 29],
  [92, 28],
  [89, 27],
  [86, 27],
  [82, 29],
  [79, 31],
  [78, 34],
  [75, 35],
  [73, 32],
  [74, 30],
  [72, 28],
  [70, 27],
  [68.2, 23.5],
];
export function CorridorMap({
  shipment,
  onStop,
  onWeather,
}: {
  shipment: Shipment;
  onStop: (stop: TransitStop) => void;
  onWeather: (weather: WeatherShift) => void;
}) {
  const [zoom, setZoom] = useState(1);
  const [weather, setWeather] = useState(true);
  const p = shipmentPosition(shipment);
  const marker = project(p.lat, p.lng);
  const dest = shipment.stops.at(-1);
  const pts = shipment.stops.map((s) => project(s.lat, s.lng));
  const minX = Math.min(...pts.map((point) => point.x)) - 45;
  const minY = Math.min(...pts.map((point) => point.y)) - 45;
  const width = Math.max(140, Math.max(...pts.map((point) => point.x)) - minX + 95);
  const height = Math.max(150, Math.max(...pts.map((point) => point.y)) - minY + 55);
  const centerX = minX + width / 2;
  const centerY = minY + height / 2;
  return (
    <div className="relative overflow-hidden rounded-lg border bg-canvas">
      <div className="absolute left-3 top-3 z-10 flex gap-1">
        <Button
          size="icon"
          variant="outline"
          aria-label="Zoom in"
          title="Zoom in"
          onClick={() => setZoom((z) => Math.min(1.8, z + 0.2))}
        >
          <Plus className="size-4" />
        </Button>
        <Button
          size="icon"
          variant="outline"
          aria-label="Zoom out"
          title="Zoom out"
          onClick={() => setZoom((z) => Math.max(1, z - 0.2))}
        >
          <Minus className="size-4" />
        </Button>
      </div>
      <Button
        variant="outline"
        size="sm"
        aria-pressed={weather}
        onClick={() => setWeather((v) => !v)}
        className="absolute right-3 top-3 z-10 text-xs"
      >
        Weather {weather ? "on" : "off"}
      </Button>
      <svg
        viewBox={`${minX} ${minY} ${width} ${height}`}
        className="aspect-[1.25] w-full"
        aria-label="Interactive simulated India corridor map"
      >
        <defs>
          <pattern id="corridor-grid" width="35" height="35" patternUnits="userSpaceOnUse">
            <path d="M 35 0 L 0 0 0 35" fill="none" className="stroke-border" strokeWidth=".5" />
          </pattern>
        </defs>
        <rect width="660" height="570" fill="url(#corridor-grid)" />
        <g
          transform={`translate(${centerX - centerX * zoom} ${centerY - centerY * zoom}) scale(${zoom})`}
        >
          <polygon
            points={LAND.map(([lng, lat]) => {
              const a = project(lat ?? 0, lng ?? 0);
              return `${a.x},${a.y}`;
            }).join(" ")}
            className="fill-tint stroke-primary/20"
            strokeWidth="1.5"
          />
          <polyline
            points={pts.map((p) => `${p.x},${p.y}`).join(" ")}
            fill="none"
            className="stroke-primary"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {shipment.stops.map((stop, i) => {
            const pos = pts[i];
            if (!pos) return null;
            return (
              <g
                key={stop.id}
                role="button"
                tabIndex={0}
                aria-label={`Open stop ${stop.name}`}
                onClick={() => onStop(stop)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onStop(stop);
                }}
                className="cursor-pointer"
              >
                <circle cx={pos.x} cy={pos.y} r="6" className="fill-card stroke-primary/30" />
                <circle cx={pos.x} cy={pos.y} r="3" className="fill-primary" />
              </g>
            );
          })}
          {weather &&
            shipment.weather.map((w) => {
              const stop = shipment.stops[w.stopIndex];
              if (!stop) return null;
              const pos = project(stop.lat, stop.lng);
              return (
                <g
                  key={w.id}
                  role="button"
                  tabIndex={0}
                  aria-label={`Open weather ${w.condition}`}
                  onClick={() => onWeather(w)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") onWeather(w);
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={pos.x + 22 + (w.stopIndex % 2) * 32}
                    y={pos.y - 8}
                    width="32"
                    height="20"
                    rx="4"
                    className="fill-card stroke-border"
                  />
                  <text
                    x={pos.x + 38 + (w.stopIndex % 2) * 32}
                    y={pos.y + 6}
                    textAnchor="middle"
                    className="fill-primary text-[9px] font-bold"
                  >
                    {w.tempC}°
                  </text>
                </g>
              );
            })}
          <g
            transform={`translate(${marker.x} ${marker.y})`}
            className="pointer-events-none transition-transform duration-1000"
          >
            <circle r="13" className="fill-brand-accent/25" />
            <circle r="9" className="fill-primary stroke-card" strokeWidth="2" />
            <path
              d="M-6 -3h7v6h-7zM1 0h4v3H1M-4 5h1M3 5h1"
              fill="none"
              className="stroke-primary-foreground"
              strokeWidth="1.5"
            />
          </g>
        </g>
      </svg>
      <div className="flex flex-wrap justify-between gap-2 border-t bg-card px-3 py-2 text-xs font-semibold text-primary">
        <span>{shipment.companyId} →</span>
        <span>{dest?.name}</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t bg-card p-3 text-[10px] text-muted-foreground">
        <span className="font-semibold text-primary">
          ● Simulated corridor · not road navigation
        </span>
        <span>
          {p.lat.toFixed(4)}° N / {p.lng.toFixed(4)}° E
        </span>
      </div>
    </div>
  );
}
