// Browser-only: imports Leaflet. Load with React.lazy behind <ClientOnly>.
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Shipment, TransitStop, WeatherShift } from "@/services/transitSeed";
import {
  buildRouteTrack,
  sampleTrackAtProgress,
  type RouteTrack,
} from "@/utils/routeInterpolation";
import { shipmentPosition } from "./CorridorMap";

const pin = (cls: string, html = "") =>
  L.divIcon({
    className: "",
    html: `<div class="dz-pin ${cls}">${html}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

const lorryIcon = (bearingDeg: number) =>
  L.divIcon({
    className: "",
    html: `<div class="dz-pin dz-pin-lorry" style="transform: rotate(${Math.round(bearingDeg)}deg); transition: transform 120ms linear;">
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M12 3l6 15-6-3-6 3 6-15z" fill="#FFFFFF"/>
      </svg>
    </div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });

async function fetchRoute(points: [number, number][]): Promise<[number, number][] | null> {
  const coords = points.map(([lat, lng]) => `${lng},${lat}`).join(";");
  try {
    const r = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson`,
    );
    if (!r.ok) return null;
    const d = await r.json();
    const line = d.routes?.[0]?.geometry?.coordinates as [number, number][] | undefined;
    return line ? line.map(([lng, lat]) => [lat, lng]) : null;
  } catch {
    return null;
  }
}

export type DeadReckoningState = {
  active: boolean;
  lat: number;
  lng: number;
  deviationKm: number;
};

export default function LiveRouteMap({
  shipment,
  liveProgress,
  liveSpeed,
  deadReckoning,
  onTrackReady,
  onStop,
  onWeather,
}: {
  shipment: Shipment;
  liveProgress?: number;
  liveSpeed?: number;
  deadReckoning?: DeadReckoningState;
  onTrackReady?: (track: RouteTrack) => void;
  onStop: (stop: TransitStop) => void;
  onWeather: (weather: WeatherShift) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const lorry = useRef<L.Marker | null>(null);
  const drLine = useRef<L.Polyline | null>(null);
  const trackRef = useRef<RouteTrack | null>(null);
  const lastBearingRef = useRef<number>(-999);
  const handlers = useRef({ onStop, onWeather, onTrackReady });
  handlers.current = { onStop, onWeather, onTrackReady };
  const [routed, setRouted] = useState<"loading" | "road" | "fallback">("loading");

  useEffect(() => {
    if (!el.current) return;
    const m = L.map(el.current, { scrollWheelZoom: false });
    map.current = m;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: "© OpenStreetMap contributors",
    }).addTo(m);
    const pts = shipment.stops.map((s) => [s.lat, s.lng] as [number, number]);
    if (pts.length) m.fitBounds(L.latLngBounds(pts), { padding: [30, 30] });
    const fallbackTrack = buildRouteTrack(pts);
    trackRef.current = fallbackTrack;
    handlers.current.onTrackReady?.(fallbackTrack);

    const fallback = L.polyline(pts, { color: "#047857", weight: 4, dashArray: "6 8" }).addTo(m);
    let alive = true;
    void fetchRoute(pts).then((line) => {
      if (!alive || !map.current) return;
      if (line && line.length >= 2) {
        fallback.remove();
        L.polyline(line, { color: "#047857", weight: 5, opacity: 0.85 }).addTo(m);
        const roadTrack = buildRouteTrack(line);
        trackRef.current = roadTrack;
        handlers.current.onTrackReady?.(roadTrack);
        setRouted("road");
      } else setRouted("fallback");
    });

    shipment.stops.forEach((s, i) => {
      const edge = i === 0 || i === shipment.stops.length - 1;
      L.marker([s.lat, s.lng], {
        icon: pin(edge ? "dz-pin-hub" : "dz-pin-stop", edge ? (i === 0 ? "A" : "B") : String(i)),
        title: s.name,
      })
        .addTo(m)
        .bindTooltip(s.name)
        .on("click", () => handlers.current.onStop(s));
    });

    shipment.weather.forEach((w) => {
      const a = shipment.stops[w.stopIndex];
      const b = shipment.stops[w.stopIndex + 1] ?? a;
      if (!a || !b) return;
      L.marker([(a.lat + b.lat) / 2, (a.lng + b.lng) / 2], {
        icon: pin("dz-pin-weather", "☁"),
        title: `Weather change: ${w.condition}`,
      })
        .addTo(m)
        .bindTooltip(`${w.condition} · ${w.tempC}°C`)
        .on("click", () => handlers.current.onWeather(w));
    });

    const pct = liveProgress ?? shipment.progress;
    const sample = sampleTrackAtProgress(fallbackTrack, pct);
    lastBearingRef.current = Math.round(sample.bearingDeg);
    lorry.current = L.marker([sample.lat, sample.lng], {
      icon: lorryIcon(sample.bearingDeg),
      zIndexOffset: 1000,
    })
      .addTo(m)
      .bindTooltip(`${shipment.highway} · ${liveSpeed ?? shipment.speed} km/h`);

    let resizeTimer: ReturnType<typeof setTimeout> | null = null;
    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (resizeTimer) clearTimeout(resizeTimer);
            resizeTimer = setTimeout(() => map.current?.invalidateSize(), 150);
          })
        : null;
    ro?.observe(el.current);

    return () => {
      alive = false;
      if (resizeTimer) clearTimeout(resizeTimer);
      ro?.disconnect();
      drLine.current?.remove();
      drLine.current = null;
      m.remove();
      map.current = null;
    };
    // Map is initialized once per shipment; liveProgress updates the marker smoothly below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipment.code]);

  useEffect(() => {
    const m = map.current;
    const marker = lorry.current;
    if (!m || !marker) return;
    const pct = liveProgress ?? shipment.progress;
    const sample = trackRef.current
      ? sampleTrackAtProgress(trackRef.current, pct)
      : { ...shipmentPosition(shipment), bearingDeg: 0 };

    drLine.current?.remove();
    drLine.current = null;

    if (deadReckoning?.active) {
      lastBearingRef.current = -999;
      marker.setIcon(pin("dz-pin-dead", "?"));
      marker.setLatLng([deadReckoning.lat, deadReckoning.lng]);
      marker.setTooltipContent(
        `Estimated Dead-Reckoning (${deadReckoning.deviationKm} km deviation)`,
      );
      drLine.current = L.polyline(
        [
          [sample.lat, sample.lng],
          [deadReckoning.lat, deadReckoning.lng],
        ],
        { color: "#DC2626", weight: 3, dashArray: "6 6" },
      ).addTo(m);
    } else {
      const roundedBearing = Math.round(sample.bearingDeg);
      if (Math.abs(roundedBearing - lastBearingRef.current) >= 4) {
        lastBearingRef.current = roundedBearing;
        marker.setIcon(lorryIcon(roundedBearing));
      }
      marker.setLatLng([sample.lat, sample.lng]);
      marker.setTooltipContent(`${shipment.highway} · ${liveSpeed ?? shipment.speed} km/h`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    liveProgress,
    liveSpeed,
    shipment.progress,
    shipment.speed,
    deadReckoning?.active,
    deadReckoning?.lat,
    deadReckoning?.lng,
    deadReckoning?.deviationKm,
  ]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      <div ref={el} className="h-[360px] w-full sm:h-[440px]" aria-label="Live route map" />
      <p className="border-t px-3 py-2 text-[11px] text-muted-foreground">
        {deadReckoning?.active
          ? `GPS-OFF DEAD-RECKONING ACTIVE · Dashed pin shows estimated position (${deadReckoning.deviationKm} km off route)`
          : routed === "loading"
            ? "Loading OSRM road geometry…"
            : routed === "road"
              ? "Live OSRM road route · directional lorry icon follows real highway curves"
              : "Road routing busy — smoothly interpolating along corridor checkpoints"}
      </p>
    </div>
  );
}
