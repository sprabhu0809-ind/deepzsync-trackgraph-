// Browser-only: imports Leaflet. Load with React.lazy behind <ClientOnly>.
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Shipment, TransitStop, WeatherShift } from "@/services/transitSeed";
import { shipmentPosition } from "./CorridorMap";

const pin = (cls: string, html = "") =>
  L.divIcon({
    className: "",
    html: `<div class="dz-pin ${cls}">${html}</div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });

async function fetchRoute(points: [number, number][]): Promise<[number, number][] | null> {
  const coords = points.map(([lat, lng]) => `${lng},${lat}`).join(";");
  try {
    const r = await fetch(
      `https://router.project-osrm.org/route/v1/driving/${coords}?overview=simplified&geometries=geojson`,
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
  deadReckoning,
  onStop,
  onWeather,
}: {
  shipment: Shipment;
  deadReckoning?: DeadReckoningState;
  onStop: (stop: TransitStop) => void;
  onWeather: (weather: WeatherShift) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const lorry = useRef<L.Marker | null>(null);
  const drLine = useRef<L.Polyline | null>(null);
  const handlers = useRef({ onStop, onWeather });
  handlers.current = { onStop, onWeather };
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
    const fallback = L.polyline(pts, { color: "#047857", weight: 4, dashArray: "6 8" }).addTo(m);
    let alive = true;
    void fetchRoute(pts).then((line) => {
      if (!alive || !map.current) return;
      if (line) {
        fallback.remove();
        L.polyline(line, { color: "#047857", weight: 5, opacity: 0.85 }).addTo(m);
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
    const p = shipmentPosition(shipment);
    lorry.current = L.marker([p.lat, p.lng], {
      icon: pin("dz-pin-lorry", "🚚"),
      zIndexOffset: 1000,
    })
      .addTo(m)
      .bindTooltip(`${shipment.highway} · ${shipment.speed} km/h`);

    // Debounced resize observer prevents blank tiles on layout shifts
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
    // Map is built once per shipment; progress & dark-gap updates move the lorry below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shipment.code]);

  useEffect(() => {
    const m = map.current;
    const marker = lorry.current;
    if (!m || !marker) return;
    const p = shipmentPosition(shipment);
    drLine.current?.remove();
    drLine.current = null;

    if (deadReckoning?.active) {
      marker.setIcon(pin("dz-pin-dead", "?"));
      marker.setLatLng([deadReckoning.lat, deadReckoning.lng]);
      marker.setTooltipContent(
        `Estimated Dead-Reckoning (${deadReckoning.deviationKm} km deviation)`,
      );
      drLine.current = L.polyline(
        [
          [p.lat, p.lng],
          [deadReckoning.lat, deadReckoning.lng],
        ],
        { color: "#DC2626", weight: 3, dashArray: "6 6" },
      ).addTo(m);
    } else {
      marker.setIcon(pin("dz-pin-lorry", "🚚"));
      marker.setLatLng([p.lat, p.lng]);
      marker.setTooltipContent(`${shipment.highway} · ${shipment.speed} km/h`);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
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
            ? "Loading road route…"
            : routed === "road"
              ? "Road route from OSRM · tap pins for stop and weather details"
              : "Road routing busy — showing straight checkpoint path"}
      </p>
    </div>
  );
}
