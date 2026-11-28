import { createFileRoute, Link } from "@tanstack/react-router";
import { DoorClosed, DoorOpen, Droplets, Phone, Thermometer } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Card, EmptyState, PageHeader, Progress, StatusPill } from "@/components/app/bits";
import { RouteMap, RouteTracker } from "@/components/app/RouteTracker";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import * as auth from "@/services/authService";
import * as db from "@/services/dbService";

export const Route = createFileRoute("/fleet/$vehicleId")({
  head: () => pageHead("Vehicle Detail", "Live route, cabin telemetry and cargo manifest."),
  component: VehicleDetail,
});

function VehicleDetail() {
  const { vehicleId } = Route.useParams();
  const { user, version, requireAccount } = useApp();
  void version;
  const v = db.getVehicle(vehicleId);
  const [next, setNext] = useState(v?.status ?? "Loading");
  if (!v)
    return (
      <>
        <PageHeader
          title="Vehicle not found"
          crumbs={[{ label: "Fleet", to: "/fleet" }, { label: vehicleId }]}
        />
        <EmptyState title="This vehicle doesn't exist" />
      </>
    );
  const partner = db.getPartner(v.partnerId);
  const cargo = db.listBatches().filter((b) => b.vehicleId === v.id);
  const perms = auth.can(user);

  const update = () => {
    if (!requireAccount()) return;
    if (!perms.updateStatus) {
      toast.error("Only Logistics Admins and Fleet Drivers can update transit status");
      return;
    }
    if (next === v.status) {
      toast("Status unchanged");
      return;
    }
    db.updateVehicleStatus(v.id, next, user?.name ?? "User");
    toast.success(`Truck ${v.number} is now ${next}`);
  };

  return (
    <div>
      <PageHeader
        title={`Truck ${v.number}`}
        crumbs={[
          { label: "Home", to: "/home" },
          { label: "Fleet", to: "/fleet" },
          { label: v.number },
        ]}
        actions={<StatusPill status={v.status} />}
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
              <div className="min-w-0">
                <p className="font-semibold">Driver: {v.driver}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {v.type} • {v.hub}
                  {partner && (
                    <>
                      {" "}
                      •{" "}
                      <Link
                        to="/partners/$partnerId"
                        params={{ partnerId: partner.id }}
                        className="text-primary hover:underline"
                      >
                        {partner.name}
                      </Link>
                    </>
                  )}
                </p>
              </div>
              <a
                href={`tel:${v.driverPhone.replace(/\s/g, "")}`}
                onClick={() => toast.success(`Calling ${v.driver}`)}
                className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-medium text-primary hover:bg-tint"
              >
                <Phone className="size-4" />
                Call
              </a>
            </div>
            <div className="mt-4 flex items-center gap-2">
              <Progress value={v.progress} />
              <span className="text-sm font-semibold">{v.progress}%</span>
            </div>
          </Card>
          <Card>
            <h2 className="mb-3 font-bold">Route Progress</h2>
            <RouteMap stops={v.route} current={v.currentStop} />
            <div className="mt-5">
              <RouteTracker
                stops={v.route.map((name) => ({ name }))}
                current={v.currentStop}
                delivered={v.status === "Delivered"}
              />
            </div>
          </Card>
        </div>
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 font-bold">Live Cabin Telemetry</h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              <Tele icon={<Thermometer className="size-5" />} label="Temp" value={`${v.tempC}°C`} />
              <Tele
                icon={<Droplets className="size-5" />}
                label="Moisture"
                value={`${v.moisture}%`}
              />
              <Tele
                icon={
                  v.doorSealed ? <DoorClosed className="size-5" /> : <DoorOpen className="size-5" />
                }
                label="Door Seal"
                value={v.doorSealed ? "Sealed" : "Open"}
              />
            </div>
          </Card>
          <Card>
            <h2 className="mb-1 font-bold">Update Transit Status</h2>
            <p className="mb-3 text-xs text-muted-foreground">
              {perms.updateStatus
                ? "Changes are logged on every batch in this truck."
                : "Available to Logistics Admins and Fleet Drivers."}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {db.STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => setNext(s)}
                  aria-pressed={next === s}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium ${next === s ? "border-primary bg-tint text-primary" : "bg-card"}`}
                >
                  {s}
                </button>
              ))}
            </div>
            <Button className="mt-3 w-full" onClick={update}>
              Update Status
            </Button>
          </Card>
          <Card>
            <h2 className="mb-3 font-bold">Assigned Cargo Manifest ({cargo.length})</h2>
            {cargo.length === 0 ? (
              <p className="text-sm text-muted-foreground">No batches loaded.</p>
            ) : (
              <ul className="space-y-2">
                {cargo.map((b) => (
                  <li key={b.id}>
                    <Link
                      to="/batch/$qaId"
                      params={{ qaId: b.id }}
                      className="block rounded-xl border p-3 hover:border-primary"
                    >
                      <p className="text-sm font-semibold">{b.id}</p>
                      <p className="text-xs text-muted-foreground">
                        {b.produce} • {b.weightKg} kg
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card>
            <h2 className="mb-3 font-bold">Event Log</h2>
            <ul className="space-y-2 text-sm">
              {v.events.slice(0, 6).map((e) => (
                <li key={e.id} className="flex justify-between gap-3">
                  <span>
                    {e.text} <span className="text-muted-foreground">· {e.by}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{fmtTime(e.at)}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Tele({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-tint p-3">
      <div className="mx-auto grid size-9 place-items-center rounded-full bg-card text-primary">
        {icon}
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{label}</p>
      <p className="font-display font-bold">{value}</p>
    </div>
  );
}
