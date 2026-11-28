import { createFileRoute, Link } from "@tanstack/react-router";
import { CloudSun, Truck } from "lucide-react";
import { useState } from "react";
import { pageHead } from "@/components/app/seo";
import { useApp } from "@/components/app/store";
import { Progress } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import * as db from "@/services/dbService";
export const Route = createFileRoute("/live-routes")({
  head: () =>
    pageHead(
      "Live Lorry Corridors",
      "Pan-India to Tamil Nadu shipment corridors with simulated GPS and weather change records.",
    ),
  component: LiveRoutes,
});
function LiveRoutes() {
  const { hub, version } = useApp();
  void version;
  const [q, setQ] = useState("");
  const list = db.listShipments().filter((s) => {
    const c = db.getCompany(s.companyId);
    return (
      c &&
      (hub === "All Hubs" || c.destination === hub) &&
      `${c.city} ${c.destination} ${s.number}`.toLowerCase().includes(q.toLowerCase())
    );
  });
  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        Pan-India → Tamil Nadu
      </p>
      <h1 className="mt-2 text-3xl font-bold">Live Routes</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Simulated fleet positions and forecast records · {list.length} corridors
      </p>
      <input
        className="mt-5 h-11 w-full rounded-md border bg-card px-3 text-sm"
        aria-label="Search routes"
        placeholder="Search origin, destination or lorry"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {list.map((s) => {
          const c = db.getCompany(s.companyId);
          const w = s.weather[Math.min(3, Math.floor(s.progress / 20))];
          return (
            <article key={s.code} className="rounded-lg border bg-card p-5">
              <div className="flex items-center justify-between">
                <Truck className="size-6 text-primary" />
                <span className="text-[10px] text-primary">
                  {s.progress >= 100 ? "Delivered" : s.highway}
                </span>
              </div>
              <h2 className="mt-3 font-bold">
                {c?.city} → {c?.destination}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {s.number} · {s.code}
              </p>
              <div className="mt-4">
                <Progress value={s.progress} />
                <p className="mt-2 text-xs font-semibold text-primary">
                  {s.progress}% · {s.speed} km/h
                </p>
              </div>
              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <CloudSun className="size-4 text-primary" />
                {w?.condition} · {w?.tempC}°C · {w?.humidity}% humidity
              </p>
              <Button asChild variant="outline" className="mt-4 w-full">
                <Link to="/track/$cnfCode" params={{ cnfCode: s.code }}>
                  Track corridor →
                </Link>
              </Button>
            </article>
          );
        })}
      </div>
      {!list.length && <p className="mt-8 text-muted-foreground">No routes match this search.</p>}
    </div>
  );
}
