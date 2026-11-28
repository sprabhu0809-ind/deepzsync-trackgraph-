import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  CloudRain,
  CloudSun,
  MapPin,
  Pause,
  Play,
  Thermometer,
  Truck,
  Wind,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { ClientOnly } from "@tanstack/react-router";
import { ContaminationEngine } from "@/components/app/ContaminationEngine";
import { ErrorBoundary } from "@/components/app/ErrorBoundary";
import { LiveWeather } from "@/components/app/LiveWeather";
import { CompanyLogo } from "@/components/app/CompanyDirectory";
import { shipmentPosition } from "@/components/app/CorridorMap";
import type { DeadReckoningState } from "@/components/app/LiveRouteMap";
const LiveRouteMap = lazy(() => import("@/components/app/LiveRouteMap"));
const mapSkeleton = <div className="h-[360px] animate-pulse rounded-2xl bg-muted sm:h-[440px]" />;
import { EmptyState, Progress } from "@/components/app/bits";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import * as db from "@/services/dbService";
import type { TransitStop, WeatherShift } from "@/services/transitSeed";
export const Route = createFileRoute("/track/$cnfCode")({
  head: ({ params }) =>
    pageHead(
      `${params.cnfCode} Shipment Tracking`,
      "CNF/NFC shipment route, stoppage history, weather transitions and complete transit archive.",
    ),
  component: TrackingPage,
});
type Selection =
  | { kind: "stop"; stop: TransitStop }
  | { kind: "weather"; weather: WeatherShift }
  | { kind: "company" }
  | { kind: "lorry" }
  | null;
function TrackingPage() {
  const { cnfCode } = Route.useParams();
  const { version } = useApp();
  void version;
  const [moving, setMoving] = useState(false);
  const [selected, setSelected] = useState<Selection>(null);
  const [historyType, setHistoryType] = useState("All");
  const [deadReckoning, setDeadReckoning] = useState<DeadReckoningState>({
    active: false,
    lat: 0,
    lng: 0,
    deviationKm: 0,
  });
  const handleDarkGap = useCallback((dr: DeadReckoningState) => setDeadReckoning(dr), []);
  const s = db.getShipment(cnfCode);
  const c = s ? db.getCompany(s.companyId) : undefined;
  const shipmentCode = s?.code;
  useEffect(() => {
    if (!moving || !shipmentCode) return;
    const id = setInterval(() => {
      db.advanceShipment(shipmentCode);
      const latest = db.getShipment(shipmentCode);
      if (!latest || latest.progress >= 100) setMoving(false);
    }, 1500);
    return () => clearInterval(id);
  }, [moving, shipmentCode]);
  if (!s || !c)
    return (
      <div className="space-y-4">
        <EmptyState title="Shipment code not found" />
        <Link to="/scan" className="text-primary">
          Back to scanner
        </Link>
      </div>
    );
  const pos = shipmentPosition(s);
  const wi = Math.min(3, Math.floor(s.progress / 20));
  const weather = s.weather[wi] ?? s.weather[0];
  const nextWeather = s.weather.at(-1);
  const fresh = weather ? db.predictShelfLife(weather.insideC, 88) : null;
  const title =
    selected?.kind === "stop"
      ? selected.stop.name
      : selected?.kind === "weather"
        ? selected.weather.condition
        : selected?.kind === "company"
          ? "Company & batch record"
          : "Lorry dispatch & delivery";
  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/scan" className="text-xs font-semibold text-primary">
          ← CNF / NFC Scan
        </Link>
        <span className="rounded-full bg-tint px-3 py-1 text-[10px] font-bold text-primary">
          SIMULATED GPS & WEATHER
        </span>
      </div>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            QA/QC Pack Code Traceability
          </p>
          <h1 className="mt-2 break-all text-2xl font-bold sm:text-3xl">{s.code}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-tint px-3 py-1.5 text-xs font-bold text-primary">
            QA {s.qaScore}/100 · {s.qaProtocol}
          </span>
          <span
            className={`rounded-full px-3 py-1.5 text-xs font-bold ${
              s.quarantined || s.qcStatus === "CONTAMINATED — REJECT"
                ? "bg-destructive text-white"
                : "bg-tint text-primary"
            }`}
          >
            {s.qcStatus} ({s.qcScore}/100)
          </span>
        </div>
      </header>
      <div className="grid gap-4 lg:grid-cols-2">
        <Button
          variant="outline"
          onClick={() => setSelected({ kind: "company" })}
          className="h-auto items-start justify-start gap-4 whitespace-normal rounded-lg bg-card p-5 text-left"
        >
          <CompanyLogo company={c} />
          <span>
            <span className="block font-bold">{c.name}</span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {c.address}, {c.state}
            </span>
            <span className="mt-2 block text-xs">
              {c.catalog[0]?.name} · #{c.catalog[0]?.batch}
            </span>
            <span className="mt-2 flex items-center gap-1 text-xs text-primary">
              <CheckCircle2 className="size-3" />
              QA/QC verified · Sample record
            </span>
          </span>
        </Button>
        <Button
          variant="outline"
          onClick={() => setSelected({ kind: "lorry" })}
          className="h-auto justify-start whitespace-normal rounded-lg bg-card p-5 text-left"
        >
          <span className="w-full">
            <span className="flex items-start justify-between gap-3">
              <span>
                <span className="block text-[10px] uppercase text-muted-foreground">From</span>
                <span className="block font-bold">{c.city}</span>
              </span>
              <ArrowRight className="mt-3 size-5 shrink-0 text-primary" />
              <span className="text-right">
                <span className="block text-[10px] uppercase text-muted-foreground">
                  To Tamil Nadu
                </span>
                <span className="block font-bold">{c.destination}</span>
              </span>
            </span>
            <span className="mt-3 block text-xs text-muted-foreground">
              Departed {fmtTime(s.departedAt)} · ETA {fmtTime(s.eta)}
            </span>
            <span className="mt-3 flex items-center gap-2 text-xs">
              <Truck className="size-4 text-primary" />
              {s.number} · {s.driver}
            </span>
          </span>
        </Button>
      </div>
      <section className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Live route corridor</h2>
            <Button onClick={() => setMoving((v) => !v)} disabled={s.progress >= 100} size="sm">
              {moving ? <Pause className="size-4" /> : <Play className="size-4" />}
              {s.progress >= 100
                ? "Delivered"
                : moving
                  ? "Pause Movement"
                  : "Simulate Live Movement"}
            </Button>
          </div>
          <ErrorBoundary fallbackTitle="Map view recovered">
            <ClientOnly fallback={mapSkeleton}>
              <Suspense fallback={mapSkeleton}>
                <LiveRouteMap
                  shipment={s}
                  deadReckoning={deadReckoning}
                  onStop={(stop) => setSelected({ kind: "stop", stop })}
                  onWeather={(weather) => setSelected({ kind: "weather", weather })}
                />
              </Suspense>
            </ClientOnly>
          </ErrorBoundary>
          <LiveWeather
            lorry={shipmentPosition(s)}
            destination={s.stops.at(-1) ?? null}
            lastCheckpoint={s.weather.at(-1) ?? null}
          />
          <div className="mt-4 grid grid-cols-3 gap-3 border-y py-4">
            {[
              [`${s.speed} km/h`, "Live speed"],
              [`${Math.round((s.totalKm * s.progress) / 100)} km`, "Distance covered"],
              [`${Math.round(s.totalKm * (1 - s.progress / 100))} km`, "Remaining"],
            ].map(([v, l]) => (
              <div key={l}>
                <p className="text-base font-bold text-primary">{v}</p>
                <p className="mt-1 text-[10px] text-muted-foreground">{l}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-center gap-3">
            <Progress value={s.progress} />
            <span className="text-xs font-bold">{s.progress}%</span>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            {s.highway} · {pos.lat.toFixed(4)}° N, {pos.lng.toFixed(4)}° E
          </p>
        </div>
        <div>
          <h2 className="mb-4 text-xl font-bold">Where it stopped</h2>
          <ol className="ml-3 border-l-2 border-primary/20">
            {s.stops.map((stop, i) => {
              const reached = s.progress >= i * 20;
              return (
                <li key={stop.id} className="relative pb-5 pl-6">
                  <span
                    className={`absolute -left-[7px] top-3 size-3 rounded-full border-2 border-card ${reached ? "bg-primary" : "bg-muted-foreground/40"}`}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => setSelected({ kind: "stop", stop })}
                    className="h-auto w-full flex-col items-start gap-1 whitespace-normal px-2 py-2 text-left"
                  >
                    <span className="text-xs font-bold">{stop.name}</span>
                    <span className="text-[10px] font-medium text-primary">
                      {reached ? "Recorded checkpoint" : "Planned checkpoint"} · {stop.kind}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Arrival {fmtTime(stop.arrival)} · {stop.duration} min · {stop.tempC}°C
                    </span>
                  </Button>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <section>
        <h2 className="text-xl font-bold">Weather along the journey</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { w: weather, label: `Current location · ${s.stops[wi]?.name}` },
            { w: nextWeather, label: `Destination forecast · ${c.destination}` },
          ].map(
            ({ w, label }) =>
              w && (
                <Button
                  key={label}
                  variant="outline"
                  onClick={() => setSelected({ kind: "weather", weather: w })}
                  className="h-auto justify-start gap-4 whitespace-normal rounded-lg bg-card p-5 text-left"
                >
                  <CloudSun className="size-10 shrink-0 text-primary" />
                  <span>
                    <span className="block text-[10px] text-muted-foreground">{label}</span>
                    <span className="mt-1 block text-lg font-bold">
                      {w.tempC}°C · {w.condition}
                    </span>
                    <span className="mt-2 block text-xs text-muted-foreground">
                      Humidity {w.humidity}% · Wind {w.wind} km/h · Rain {w.rain}%
                    </span>
                  </span>
                </Button>
              ),
          )}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {s.weather.map((w) => (
            <Button
              key={w.id}
              variant="outline"
              onClick={() => setSelected({ kind: "weather", weather: w })}
              className="h-auto flex-col items-start gap-2 whitespace-normal rounded-lg bg-card p-4 text-left"
            >
              {w.rain > 50 ? (
                <CloudRain className="size-5 text-primary" />
              ) : (
                <Wind className="size-5 text-primary" />
              )}
              <span className="text-xs font-bold">{w.condition}</span>
              <span className="text-[10px] text-muted-foreground">
                {s.stops[w.stopIndex]?.name}
              </span>
              <span className="text-xs font-semibold text-primary">
                {w.tempC}°C · {w.humidity}% humidity
              </span>
              <span className="text-[10px] text-muted-foreground">{fmtTime(w.at)}</span>
            </Button>
          ))}
        </div>
      </section>
      <ErrorBoundary fallbackTitle="Contamination engine recovered">
        <ContaminationEngine shipment={s} company={c} onDarkGapChange={handleDarkGap} />
      </ErrorBoundary>
      <section className="border-t pt-5">
        <details open>
          <summary className="cursor-pointer text-xl font-bold">
            Complete Scan & Transit History ({s.events.length})
          </summary>
          <div className="my-4 flex flex-wrap gap-2">
            {["All", "NFC", "Stop", "Weather", "GPS"].map((t) => (
              <Button
                key={t}
                size="sm"
                variant={historyType === t ? "secondary" : "ghost"}
                aria-pressed={historyType === t}
                onClick={() => setHistoryType(t)}
              >
                {t}
              </Button>
            ))}
          </div>
          <div className="space-y-2">
            {s.events
              .filter((e) => historyType === "All" || e.type === historyType)
              .slice()
              .sort((a, b) => b.at - a.at)
              .map((event) => (
                <details key={event.id} className="rounded-lg border bg-card p-4">
                  <summary className="cursor-pointer text-xs font-semibold">
                    {event.title}
                    <span className="ml-2 font-normal text-muted-foreground">
                      {fmtTime(event.at)}
                    </span>
                  </summary>
                  <p className="mt-3 text-xs leading-6 text-muted-foreground">
                    {event.location}
                    <br />
                    {event.note}
                  </p>
                </details>
              ))}
          </div>
        </details>
      </section>
      <Sheet
        open={selected !== null}
        onOpenChange={(v) => {
          if (!v) setSelected(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto bg-card sm:max-w-lg">
          <SheetHeader>
            <SheetTitle className="pr-6 leading-6">{title}</SheetTitle>
          </SheetHeader>
          <div className="space-y-5 p-5">
            {selected?.kind === "stop" && (
              <>
                <p className="text-xs font-semibold text-primary">
                  {selected.stop.kind} ·{" "}
                  {s.progress >= s.stops.indexOf(selected.stop) * 20 ? "Recorded" : "Planned"}
                </p>
                <Record label="Arrival" value={fmtTime(selected.stop.arrival)} />
                <Record label="Departure" value={fmtTime(selected.stop.departure)} />
                <Record label="Stopped" value={`${selected.stop.duration} mins`} />
                <Record label="Cabin temperature" value={`${selected.stop.tempC}°C`} />
                <Record label="Inspector / driver" value={selected.stop.by} />
                <Record label="Checkpoint scan" value={`${s.code} / ${selected.stop.id}`} />
                <p className="text-sm leading-6 text-muted-foreground">{selected.stop.note}</p>
              </>
            )}
            {selected?.kind === "weather" && (
              <>
                <Record
                  label="Location"
                  value={s.stops[selected.weather.stopIndex]?.name ?? s.highway}
                />
                <Record label="Time of change" value={fmtTime(selected.weather.at)} />
                <Record label="Outside temperature" value={`${selected.weather.tempC}°C`} />
                <Record label="Inside lorry" value={`${selected.weather.insideC}°C`} />
                <Record
                  label="Humidity / wind"
                  value={`${selected.weather.humidity}% / ${selected.weather.wind} km/h`}
                />
                <Record label="Rain probability" value={`${selected.weather.rain}%`} />
                <p className="text-sm leading-6 text-muted-foreground">{selected.weather.impact}</p>
                <div className="border-t pt-4">
                  <Thermometer className="size-5 text-primary" />
                  <p className="mt-2 font-bold text-primary">
                    {db.predictShelfLife(selected.weather.insideC, 88).freshness}% freshness
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {db.predictShelfLife(selected.weather.insideC, 88).shelfLife} · Rule-based
                    estimate
                  </p>
                </div>
              </>
            )}
            {selected?.kind === "company" && (
              <>
                <CompanyLogo company={c} />
                <p className="text-sm leading-7 text-muted-foreground">{c.about}</p>
                <Record label="Exact origin market" value={`${c.address}, ${c.state}`} />
                {c.catalog.map((p) => (
                  <div key={p.batch} className="border-t pt-4">
                    <p className="font-bold">{p.name}</p>
                    <p className="mt-2 text-xs">
                      {p.grade} · Batch #{p.batch} · QA/QC {p.score}/100
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {p.packaging} · Harvested {fmtTime(p.harvestedAt)}
                    </p>
                  </div>
                ))}
                <Button asChild>
                  <Link to="/company/$id" params={{ id: c.id }}>
                    Full company details
                  </Link>
                </Button>
              </>
            )}
            {selected?.kind === "lorry" && (
              <>
                <Record label="Vehicle" value={s.number} />
                <Record label="Driver" value={s.driver} />
                <Record label="Type" value={s.type} />
                <Record label="Load" value={`${s.weightKg} kg`} />
                <Record label="Departure" value={fmtTime(s.departedAt)} />
                <Record label="Destination / ETA" value={`${c.destination} / ${fmtTime(s.eta)}`} />
                <Record label="Tag" value={s.code} />
                <Record
                  label="Current freshness"
                  value={`${fresh?.freshness ?? 98}% · Rule-based estimate`}
                />
              </>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
function Record({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-b pb-3">
      <p className="text-[10px] font-semibold uppercase text-muted-foreground">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold">{value}</p>
    </div>
  );
}
