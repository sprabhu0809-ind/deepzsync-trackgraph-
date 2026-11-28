import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, CloudSun, Truck } from "lucide-react";
import { useMemo, useState } from "react";
import { pageHead } from "@/components/app/seo";
import { useApp } from "@/components/app/store";
import { Progress } from "@/components/app/bits";
import { Button } from "@/components/ui/button";
import * as db from "@/services/dbService";

export const Route = createFileRoute("/live-routes")({
  head: () =>
    pageHead(
      "Live Lorry Corridors",
      "675+ Pan-India to Tamil Nadu shipment corridors with smooth road routing and weather shifts.",
    ),
  component: LiveRoutes,
});

const PAGE_SIZE = 18;

function LiveRoutes() {
  const { hub, version } = useApp();
  void version;
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);

  const list = useMemo(() => {
    const query = q.trim().toLowerCase();
    return db.listShipments().filter((s) => {
      const c = db.getCompany(s.companyId);
      if (!c) return false;
      if (hub !== "All Hubs" && c.destination !== hub) return false;
      if (!query) return true;
      return `${c.name} ${c.city} ${c.destination} ${s.number} ${s.code} ${s.driver}`
        .toLowerCase()
        .includes(query);
    });
  }, [hub, q]);

  const totalPages = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const items = list.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        Pan-India → Tamil Nadu
      </p>
      <h1 className="mt-2 text-3xl font-bold">Live Routes</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Active corridor fleet across 150 hubs · {list.length} tracked trucks
      </p>
      <input
        className="mt-5 h-11 w-full rounded-lg border bg-card px-3 text-sm"
        aria-label="Search routes"
        placeholder="Search origin, TN destination, RTO number, driver, or PKG-QAQC-XXXX"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
        }}
      />
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {items.map((s) => {
          const c = db.getCompany(s.companyId);
          const w = s.weather[Math.min(3, Math.floor(s.progress / 20))];
          return (
            <article key={s.code} className="rounded-xl border bg-card p-5 shadow-2xs">
              <div className="flex items-center justify-between">
                <Truck className="size-6 text-primary" />
                <span className="rounded-full bg-tint px-2.5 py-0.5 text-[10px] font-bold text-primary">
                  {s.progress >= 100 ? "Delivered" : s.highway}
                </span>
              </div>
              <h2 className="mt-3 font-bold">
                {c?.city} → {c?.destination}
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {s.number} · {s.code} · {s.type}
              </p>
              <div className="mt-4">
                <Progress value={s.progress} />
                <p className="mt-2 text-xs font-semibold text-primary">
                  {Math.round(s.progress)}% · {s.speed} km/h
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
      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between border-t pt-4">
          <p className="text-xs text-muted-foreground">
            Page {safePage} of {totalPages}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="size-4" />
              Prev
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      )}
      {!list.length && <p className="mt-8 text-muted-foreground">No routes match this search.</p>}
    </div>
  );
}
