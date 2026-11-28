import { createFileRoute, Link } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Plus, ShieldCheck, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Card, EmptyState, Gauge, PageHeader, Progress, StatusPill } from "@/components/app/bits";
import { RouteMap, RouteTracker } from "@/components/app/RouteTracker";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import * as db from "@/services/dbService";

export const Route = createFileRoute("/batch/$qaId")({
  head: ({ params }) => pageHead(params.qaId, `Live QA/QC and IoT tracking for ${params.qaId}.`),
  component: BatchPage,
});

function BatchPage() {
  const { qaId } = Route.useParams();
  const { version, user, requireAccount } = useApp();
  void version;
  const b = db.getBatch(qaId);
  const [sim, setSim] = useState(false);
  const [t, setT] = useState(b?.tempC ?? 8);
  const [m, setM] = useState(b?.moisture ?? 88);
  const [logOpen, setLogOpen] = useState(false);
  const alerted = useRef(false);

  const temp = sim ? t : (b?.tempC ?? 0);
  const moist = sim ? m : (b?.moisture ?? 0);
  const pred = db.predictShelfLife(temp, moist);

  useEffect(() => {
    if (!b || !sim) {
      alerted.current = false;
      return;
    }
    if (pred.atRisk && !alerted.current) {
      alerted.current = true;
      db.addAlert({
        level: "critical",
        title: `Spoilage alert: ${b.id}`,
        body: `Simulated reading ${temp}°C / ${moist}% — freshness ${pred.freshness}%.`,
        batchId: b.id,
      });
      toast.error(`Spoilage alert raised for ${b.id}`);
    }
    if (!pred.atRisk) alerted.current = false;
  }, [pred.atRisk, sim, b, temp, moist, pred.freshness]);

  if (!b)
    return (
      <>
        <PageHeader
          title="Batch not found"
          crumbs={[{ label: "NFC Scan", to: "/nfc" }, { label: qaId }]}
        />
        <EmptyState
          title={`No QA/QC record for ${qaId}`}
          hint="Check the ID or pick a Quick Test Tag."
        />
      </>
    );
  const v = db.getVehicle(b.vehicleId);
  const partner = db.getPartner(b.partnerId);
  const scans = db.scansForBatch(b.id);
  const current = v?.currentStop ?? 0;
  const delivered = v?.status === "Delivered";

  return (
    <div>
      <PageHeader
        title={b.id}
        crumbs={[
          { label: "Home", to: "/home" },
          { label: "NFC Scan", to: "/nfc" },
          { label: b.id },
        ]}
        actions={v && <StatusPill status={v.status} />}
      />
      <Card className="mb-6 bg-primary text-primary-foreground">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold">
            <ShieldCheck className="size-4" />
            Quality Check & Assurance Verified
          </span>
        </div>
        <h2 className="mt-3 font-display text-2xl font-bold">{b.produce}</h2>
        <p className="mt-1 text-sm text-primary-foreground/85">
          {b.weightKg.toLocaleString("en-IN")} kg •{" "}
          {partner && (
            <Link
              to="/partners/$partnerId"
              params={{ partnerId: partner.id }}
              className="underline underline-offset-2"
            >
              {partner.name}
            </Link>
          )}{" "}
          •{" "}
          {v && (
            <Link
              to="/fleet/$vehicleId"
              params={{ vehicleId: v.id }}
              className="underline underline-offset-2"
            >
              Truck {v.number}
            </Link>
          )}
        </p>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-bold">Route Map & Stop Timeline</h2>
          <RouteMap stops={b.stops.map((s) => s.name)} current={current} />
          <div className="mt-5">
            <RouteTracker stops={b.stops} current={current} delivered={delivered} />
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 font-bold">IoT Sensor & Quality Predictor</h2>
          <div className="grid grid-cols-2 gap-2">
            <div className="text-center">
              <Gauge
                value={temp}
                min={-5}
                max={40}
                label="Temperature"
                unit="°C"
                ok={pred.tempOk}
              />
              <p
                className={`text-xs font-semibold ${pred.tempOk ? "text-primary" : "text-destructive"}`}
              >
                {pred.tempLabel}
              </p>
            </div>
            <div className="text-center">
              <Gauge value={moist} min={40} max={100} label="Moisture" unit="%" ok={pred.moistOk} />
              <p
                className={`text-xs font-semibold ${pred.moistOk ? "text-primary" : "text-destructive"}`}
              >
                {pred.moistLabel}
              </p>
            </div>
          </div>
          <div className={`mt-4 rounded-xl p-4 ${pred.atRisk ? "bg-destructive/10" : "bg-tint"}`}>
            <p className="flex items-center gap-2 text-sm font-semibold">
              {pred.atRisk ? (
                <AlertTriangle className="size-4 text-destructive" />
              ) : (
                <Sparkles className="size-4 text-primary" />
              )}
              AI Spoilage Prediction
            </p>
            <p className="mt-1 text-xs text-muted-foreground">Expected Shelf-Life</p>
            <p
              className={`font-display text-lg font-bold ${pred.atRisk ? "text-destructive" : ""}`}
              data-testid="shelf-life"
            >
              {pred.shelfLife}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Progress value={pred.freshness} danger={pred.atRisk} />
              <span className="text-sm font-bold" data-testid="freshness">
                {pred.freshness}%
              </span>
            </div>
          </div>
          <div className="mt-4 rounded-xl border p-4">
            <label className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Simulate Live Sensor Reading</span>
              <Switch
                checked={sim}
                onCheckedChange={(on) => {
                  setSim(on);
                  setT(b.tempC);
                  setM(b.moisture);
                }}
                aria-label="Simulate live sensor reading"
              />
            </label>
            {sim && (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="mb-2 flex justify-between text-xs">
                    <span>Temperature</span>
                    <b>{t}°C</b>
                  </p>
                  <Slider
                    min={-5}
                    max={40}
                    step={1}
                    value={[t]}
                    onValueChange={(x) => setT(x[0] ?? t)}
                    aria-label="Simulated temperature"
                  />
                </div>
                <div>
                  <p className="mb-2 flex justify-between text-xs">
                    <span>Moisture</span>
                    <b>{m}%</b>
                  </p>
                  <Slider
                    min={40}
                    max={100}
                    step={1}
                    value={[m]}
                    onValueChange={(x) => setM(x[0] ?? m)}
                    aria-label="Simulated moisture"
                  />
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <h2 className="font-bold">NFC Scan History</h2>
          <Button
            size="sm"
            onClick={() => {
              if (requireAccount()) setLogOpen(true);
            }}
          >
            <Plus className="size-4" />
            Log New NFC Checkpoint Scan
          </Button>
        </div>
        {scans.length === 0 ? (
          <p className="text-sm text-muted-foreground">No scans yet.</p>
        ) : (
          <ol className="relative space-y-4 border-l-2 border-brand-accent/40 pl-5">
            {scans.map((s) => (
              <li key={s.id} className="relative">
                <span className="absolute -left-[27px] top-1 size-3 rounded-full bg-primary ring-4 ring-card" />
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">{s.title}</p>
                  {s.verified && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-tint px-2 py-0.5 text-[11px] font-semibold text-primary">
                      <CheckCircle2 className="size-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {s.location} • {s.note} • {s.by}
                </p>
                <p className="text-xs text-muted-foreground">{fmtTime(s.at)}</p>
              </li>
            ))}
          </ol>
        )}
      </Card>
      <LogScanDialog
        open={logOpen}
        onClose={() => setLogOpen(false)}
        batchId={b.id}
        stops={b.stops.map((s) => s.name)}
        by={user?.name ?? "User"}
      />
    </div>
  );
}

function LogScanDialog({
  open,
  onClose,
  batchId,
  stops,
  by,
}: {
  open: boolean;
  onClose: () => void;
  batchId: string;
  stops: string[];
  by: string;
}) {
  const [loc, setLoc] = useState(stops[1] ?? "");
  const [custom, setCustom] = useState("");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const save = () => {
    const location = (loc === "__other" ? custom : loc).trim();
    if (!location) {
      setErr("Choose or enter a location");
      return;
    }
    if (note.length > 300) {
      setErr("Notes must be under 300 characters");
      return;
    }
    db.logScan({ batchId, location, note: note.trim() || "Checkpoint verified", by });
    toast.success(`Scan logged at ${location}`);
    setNote("");
    setCustom("");
    setErr("");
    onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Log NFC Checkpoint Scan</DialogTitle>
          <DialogDescription>Records a verified check-in for {batchId}.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label htmlFor="scan-loc">Location</Label>
            <select
              id="scan-loc"
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border bg-card px-3 text-sm"
            >
              {stops.map((s) => (
                <option key={s}>{s}</option>
              ))}
              <option value="__other">Other location…</option>
            </select>
          </div>
          {loc === "__other" && (
            <Input
              aria-label="Custom location"
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="e.g. Ulundurpet Rest Stop"
              maxLength={80}
            />
          )}
          <div>
            <Label htmlFor="scan-note">Notes</Label>
            <Textarea
              id="scan-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Seal intact, temperature normal"
              className="mt-1"
              maxLength={300}
            />
          </div>
          {err && <p className="text-xs font-medium text-destructive">{err}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save Scan</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
