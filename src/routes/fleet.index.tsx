import { createFileRoute, Link } from "@tanstack/react-router";
import { Droplets, MapPin, Search, Thermometer } from "lucide-react";
import { useState } from "react";
import {
  EmptyState,
  ListSkeleton,
  PageHeader,
  Progress,
  StatusPill,
  useBriefLoading,
} from "@/components/app/bits";
import { pageHead } from "@/components/app/seo";
import { inHub, useApp } from "@/components/app/store";
import * as db from "@/services/dbService";
import truckImg from "@/assets/truck.jpg";

export const Route = createFileRoute("/fleet/")({
  head: () => pageHead("Transit Fleet", "Refrigerated vehicles, loading status and live routes."),
  component: FleetPage,
});

const FILTERS = ["All", "Loading", "In Transit", "At Checkpoint", "Delivered"];

function FleetPage() {
  const { hub, version } = useApp();
  void version;
  const loading = useBriefLoading();
  const [status, setStatus] = useState("All");
  const [q, setQ] = useState("");
  const inScope = db.listVehicles().filter((v) => inHub(hub, v.hub));
  const term = q.trim().toLowerCase();
  const list = inScope.filter(
    (v) =>
      (status === "All" || v.status === status) &&
      `${v.number} ${v.driver}`.toLowerCase().includes(term),
  );

  return (
    <div>
      <PageHeader
        title="Transit Fleet"
        back={false}
        crumbs={[{ label: "Home", to: "/home" }, { label: "Fleet" }]}
      />
      <div
        className="mb-4 flex gap-2 overflow-x-auto pb-1"
        role="tablist"
        aria-label="Status filter"
      >
        {FILTERS.map((f) => {
          const n = f === "All" ? inScope.length : inScope.filter((v) => v.status === f).length;
          return (
            <button
              key={f}
              role="tab"
              aria-selected={status === f}
              onClick={() => setStatus(f)}
              className={`shrink-0 rounded-full border px-4 py-1.5 text-sm font-medium ${status === f ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground"}`}
            >
              {f} ({n})
            </button>
          );
        })}
      </div>
      <label className="mb-5 flex items-center gap-2 rounded-xl border bg-card px-3">
        <Search className="size-4 text-muted-foreground" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search truck number or driver"
          aria-label="Search vehicles"
          className="h-10 w-full bg-transparent text-sm outline-hidden"
        />
      </label>
      {loading ? (
        <ListSkeleton rows={6} />
      ) : list.length === 0 ? (
        <EmptyState title="No vehicles match" hint="Change the status filter, search or hub." />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((v) => (
            <li key={v.id}>
              <Link
                to="/fleet/$vehicleId"
                params={{ vehicleId: v.id }}
                className="block overflow-hidden rounded-2xl border bg-card shadow-xs transition hover:border-primary"
              >
                <img
                  src={truckImg}
                  alt=""
                  loading="lazy"
                  className="h-28 w-full bg-tint object-contain"
                />
                <div className="space-y-2 p-4">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
                    <p className="truncate font-semibold">Truck {v.number}</p>
                    <StatusPill status={v.status} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Driver: {v.driver} • {v.type}
                  </p>
                  <div className="flex items-center gap-2">
                    <Progress value={v.progress} />
                    <span className="text-xs font-semibold">{v.progress}%</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="size-3.5 text-primary" />
                      {v.route[0]} → {v.route[3]}
                    </span>
                    <span className="flex items-center gap-1">
                      <Thermometer className="size-3.5 text-primary" />
                      {v.tempC}°C
                    </span>
                    <span className="flex items-center gap-1">
                      <Droplets className="size-3.5 text-primary" />
                      {v.moisture}%
                    </span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
