import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  Lock,
  NavigationOff,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Wifi,
  WifiOff,
} from "lucide-react";
import { ClientOnly } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/app/bits";
import { fmtTime, useApp } from "@/components/app/store";
import { LiveCameraQCScanner } from "@/components/LiveCameraQCScanner";
import * as db from "@/services/dbService";
import { analyzeCorridorWithMasterPrompt } from "@/services/geminiVisionService";
import type { Company, Shipment } from "@/services/transitSeed";
import {
  estimateDeadReckoning,
  flushOfflineQueue,
  getOfflineQueue,
  queueOfflineEvent,
} from "@/utils/darkGapDetector";
import { buildHashChain, verifyHashChain, type ChainLink } from "@/utils/hashChain";
import { evaluateThermalDigitalTwin } from "@/utils/thermalDigitalTwin";
import type { DeadReckoningState } from "./LiveRouteMap";

export function ContaminationEngine({
  shipment,
  company,
  onDarkGapChange,
}: {
  shipment: Shipment;
  company: Company;
  onDarkGapChange: (dr: DeadReckoningState) => void;
}) {
  const { user, requireAccount } = useApp();

  // 1. 4-Layer GPS-Off & Dark-Gap State
  const [gpsOff, setGpsOff] = useState(false);
  const [networkOnline, setNetworkOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true,
  );
  const [lastHeartbeat, setLastHeartbeat] = useState(() => Date.now() - 45_000);
  const [offlineCount, setOfflineCount] = useState(() => getOfflineQueue().length);

  useEffect(() => {
    const onOnline = () => {
      setNetworkOnline(true);
      const flushed = flushOfflineQueue();
      setOfflineCount(0);
      if (flushed > 0) toast.success(`Synced ${flushed} queued offline checkpoint(s)`);
    };
    const onOffline = () => setNetworkOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  const drEstimate = useMemo(
    () => estimateDeadReckoning(shipment, gpsOff ? 28 : 0),
    [shipment, gpsOff],
  );

  useEffect(() => {
    onDarkGapChange({
      active: gpsOff,
      lat: drEstimate.lat,
      lng: drEstimate.lng,
      deviationKm: drEstimate.deviationKm,
    });
  }, [gpsOff, drEstimate.lat, drEstimate.lng, drEstimate.deviationKm, onDarkGapChange]);

  const toggleDarkGap = () => {
    const next = !gpsOff;
    setGpsOff(next);
    if (next) {
      const q = queueOfflineEvent({
        code: shipment.code,
        type: "DARK_GAP_DETECTED",
        payload: { deviationKm: drEstimate.deviationKm },
      });
      setOfflineCount(q.length);
      toast.error("GPS Disabled — Dark-Gap contamination risk flagged!");
    } else {
      setLastHeartbeat(Date.now());
    }
  };

  const anchorViaNfc = () => {
    db.recordNfcAnchor(shipment.code, user?.name ?? "Checkpoint Inspector");
    flushOfflineQueue();
    setOfflineCount(0);
    setGpsOff(false);
    setLastHeartbeat(Date.now());
    toast.success(`NFC Checkpoint Anchor verified for ${shipment.code}`);
  };

  // 2. Virtual Thermal Digital Twin
  const [twinTruck, setTwinTruck] = useState<"Reefer" | "Insulated" | "Open">("Reefer");
  const currentWeather =
    shipment.weather[Math.min(3, Math.floor(shipment.progress / 20))] ?? shipment.weather[0];
  const currentPos =
    shipment.stops[Math.min(5, Math.floor(shipment.progress / 20))] ?? shipment.stops[0];
  const transitHours = Math.max(2, Math.round((Date.now() - shipment.departedAt) / 3600_000));
  const twin = useMemo(
    () =>
      evaluateThermalDigitalTwin({
        ambientTempC: currentWeather?.tempC ?? 34,
        humidity: currentWeather?.humidity ?? 72,
        truckType: twinTruck,
        transitHours,
        category: company.category,
        lat: currentPos?.lat ?? 11.66,
        lng: currentPos?.lng ?? 78.14,
      }),
    [
      currentWeather?.tempC,
      currentWeather?.humidity,
      twinTruck,
      transitHours,
      company.category,
      currentPos?.lat,
      currentPos?.lng,
    ],
  );

  // 4. SHA-256 Tamper-Proof Audit Hash Chain
  const baseRecords = useMemo(
    () =>
      shipment.stops.map((st, idx) => ({
        id: st.id,
        label: `Stop #${idx + 1}: ${st.name}`,
        at: st.arrival,
        tempC: st.tempC,
        location: st.name,
      })),
    [shipment.stops],
  );
  const [expectedChain, setExpectedChain] = useState<ChainLink[]>([]);
  const [chainReport, setChainReport] = useState<{
    valid: boolean;
    brokenAtStop: number | null;
    message: string;
  } | null>(null);
  const [tampered, setTampered] = useState(false);

  useEffect(() => {
    let active = true;
    void buildHashChain(baseRecords).then((chain) => {
      if (!active) return;
      setExpectedChain(chain);
      setChainReport({
        valid: true,
        brokenAtStop: null,
        message: "100% Tamper-Free — All SHA-256 Checkpoint Hashes Verified",
      });
      setTampered(false);
    });
    return () => {
      active = false;
    };
  }, [baseRecords]);

  const handleVerifyChain = async () => {
    const records = tampered
      ? baseRecords.map((r, idx) => (idx === 1 ? { ...r, tempC: r.tempC + 14 } : r))
      : baseRecords;
    const res = await verifyHashChain(expectedChain, records);
    setChainReport({ valid: res.valid, brokenAtStop: res.brokenAtStop, message: res.message });
    if (res.valid) toast.success("SHA-256 chain 100% Tamper-Free");
    else toast.error(res.message);
  };

  const handleSimulateTamper = async () => {
    setTampered(true);
    const altered = baseRecords.map((r, idx) => (idx === 1 ? { ...r, tempC: r.tempC + 14 } : r));
    const res = await verifyHashChain(expectedChain, altered);
    setChainReport({ valid: res.valid, brokenAtStop: res.brokenAtStop, message: res.message });
    toast.error(res.message);
  };

  const handleRestoreChain = async () => {
    setTampered(false);
    const res = await verifyHashChain(expectedChain, baseRecords);
    setChainReport({ valid: res.valid, brokenAtStop: res.brokenAtStop, message: res.message });
    toast.success("Restored clean checkpoint telemetry");
  };

  // 5. Gemini AI Live Camera QC Check + Master Prompt Corridor Analysis
  const [runningMasterAi, setRunningMasterAi] = useState(false);
  const [masterAnalysis, setMasterAnalysis] = useState<{
    verdict: string;
    qcScore: number;
    hazards: string[];
    actionPlan: string;
    source: string;
  } | null>(null);

  const handleRunMasterAi = async () => {
    setRunningMasterAi(true);
    try {
      const res = await analyzeCorridorWithMasterPrompt({
        produceName: company.catalog[0]?.name ?? company.category,
        originCity: company.city,
        destinationHub: company.destination,
        ambientTempC: currentWeather?.tempC ?? 34,
        cargoTempC: twin.estimatedCargoTempC,
        humidity: currentWeather?.humidity ?? 72,
        truckType: twinTruck,
        riskScore: twin.riskScore,
        gpsOff,
      });
      setMasterAnalysis(res);
      toast.success(`${res.source}: ${res.verdict}`);
    } finally {
      setRunningMasterAi(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. 4-Layer GPS-Off Fallback & Dark-Gap Contamination Detector */}
      <section
        className={`rounded-xl border bg-card p-5 ${
          gpsOff ? "border-destructive ring-2 ring-destructive/20" : ""
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              4-Layer GPS-Off Fallback & Dark-Gap Detector
            </p>
            <h2 className="mt-1 text-lg font-bold">Signal Integrity & Dead-Reckoning</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={gpsOff ? "destructive" : "outline"}
              onClick={toggleDarkGap}
            >
              <NavigationOff className="size-4" />
              {gpsOff ? "Resume Live GPS" : "Simulate GPS Off / Dark-Gap"}
            </Button>
            {gpsOff && (
              <Button type="button" size="sm" onClick={anchorViaNfc}>
                <Wifi className="size-4" />
                Anchor via NFC Checkpoint
              </Button>
            )}
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border bg-canvas p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">
              GPS Telemetry
            </p>
            <p className={`mt-1 text-sm font-bold ${gpsOff ? "text-destructive" : "text-primary"}`}>
              {gpsOff ? "GPS DISABLED (28m Gap)" : "GPS Active & Locked"}
            </p>
          </div>
          <div className="rounded-lg border bg-canvas p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">
              Network & Queue
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-bold">
              {networkOnline ? (
                <Wifi className="size-4 text-primary" />
              ) : (
                <WifiOff className="size-4 text-destructive" />
              )}
              {networkOnline ? "Online" : "Offline"} · {offlineCount} queued
            </p>
          </div>
          <div className="rounded-lg border bg-canvas p-3">
            <p className="text-[10px] font-semibold uppercase text-muted-foreground">
              Last Heartbeat / Deviation
            </p>
            <p className="mt-1 text-sm font-bold">
              {fmtTime(lastHeartbeat)} ·{" "}
              {gpsOff ? `${drEstimate.deviationKm} km off-corridor` : "0.0 km"}
            </p>
          </div>
        </div>

        {gpsOff && (
          <div
            role="alert"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-destructive"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 size-5 shrink-0" />
              <div>
                <p className="text-sm font-bold">
                  GPS Disabled — Possible Unauthorized Stop / Adulteration Risk
                </p>
                <p className="mt-1 text-xs">
                  Route deviation estimated at {drEstimate.deviationKm} km (&gt; 3 km threshold)
                  near {drEstimate.lat.toFixed(3)}° N, {drEstimate.lng.toFixed(3)}° E. Map switched
                  to Dead-Reckoning Dashed Pin. Tap physical/visual NFC anchor to re-verify.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* 2. Virtual Thermal Digital Twin + 5. Gemini AI Camera QC Check */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Virtual Thermal Digital Twin (Zero-Hardware)
              </p>
              <h2 className="mt-1 text-lg font-bold">Software QA/QC Risk Meter</h2>
            </div>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                twin.riskScore >= 65
                  ? "bg-destructive text-white"
                  : twin.riskScore >= 32
                    ? "bg-tint text-foreground"
                    : "bg-tint text-primary"
              }`}
            >
              {twin.verdict}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-muted-foreground">Truck Class:</span>
            {(["Reefer", "Insulated", "Open"] as const).map((t) => (
              <Button
                key={t}
                type="button"
                size="sm"
                variant={twinTruck === t ? "secondary" : "outline"}
                onClick={() => setTwinTruck(t)}
              >
                {t}
              </Button>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="rounded-lg border bg-canvas p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Est. Cargo Temp</p>
              <p className="mt-1 flex items-center gap-1 text-base font-bold text-primary">
                <Thermometer className="size-4" />
                {twin.estimatedCargoTempC}°C
              </p>
              <p className="text-[10px] text-muted-foreground">Safe {twin.safeRangeLabel}</p>
            </div>
            <div className="rounded-lg border bg-canvas p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Spoilage Risk</p>
              <p
                className={`mt-1 text-base font-bold ${
                  twin.riskScore > 60 ? "text-destructive" : "text-primary"
                }`}
              >
                {twin.riskScore}%
              </p>
              <p className="text-[10px] text-muted-foreground">{transitHours}h transit</p>
            </div>
            <div className="rounded-lg border bg-canvas p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Safe Window</p>
              <p className="mt-1 text-sm font-bold">{twin.safeWindowLabel}</p>
              <p className="text-[10px] text-muted-foreground">
                Ambient {currentWeather?.tempC ?? 34}°C
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span>Bacterial / Thermal Contamination Risk</span>
              <span>{twin.riskScore}%</span>
            </div>
            <Progress value={twin.riskScore} danger={twin.riskScore > 60} />
          </div>

          {twin.rerouteHub && (
            <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
              <p className="font-bold">Smart Cold-Hub Reroute Recommended (Risk &gt; 60%)</p>
              <p className="mt-1">
                Divert lorry to nearest Tamil Nadu Cold Hub: <strong>{twin.rerouteHub.name}</strong>{" "}
                ({twin.rerouteHub.distanceKm} km away).
              </p>
            </div>
          )}
        </section>

        {/* 5. Gemini AI Camera QC Inspection */}
        <section className="rounded-xl border bg-card p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                Gemini Vision + Local Visual Fallback
              </p>
              <h2 className="mt-1 text-lg font-bold">AI Camera QC & Claim Evidence</h2>
            </div>
            <span className="rounded-full bg-tint px-3 py-1 text-[11px] font-bold text-primary">
              QC {shipment.qcScore}/100
            </span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Run Gemini Master Prompt QA/QC corridor analysis or capture a crate photo for mold, rot,
            and bruising evidence on <strong>{shipment.code}</strong>.
          </p>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={runningMasterAi}
            onClick={() => void handleRunMasterAi()}
            className="mt-3 w-full border-primary/40 text-primary hover:bg-tint"
          >
            <ShieldCheck className="size-4" />
            {runningMasterAi
              ? "Running Gemini Master Prompt…"
              : "Run Gemini Master Prompt QA/QC Audit"}
          </Button>

          {masterAnalysis && (
            <div className="mt-3 rounded-lg border bg-canvas p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-primary">{masterAnalysis.verdict}</span>
                <span className="rounded bg-tint px-2 py-0.5 font-bold text-primary">
                  Score {masterAnalysis.qcScore}/100
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                {masterAnalysis.hazards.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
              <p className="mt-2 font-medium text-foreground">{masterAnalysis.actionPlan}</p>
              <p className="mt-1 text-[10px] text-muted-foreground">{masterAnalysis.source}</p>
            </div>
          )}

          <div className="mt-4">
            <ClientOnly fallback={<div className="h-56 animate-pulse rounded-xl bg-muted" />}>
              <LiveCameraQCScanner
                packCode={shipment.code}
                produceName={company.catalog[0]?.name ?? company.category}
                originCity={company.city}
                destinationHub={company.destination}
                locationName={currentPos?.name ?? company.city}
                onAnalyzed={(report, previewUrl) => {
                  db.recordVisionCheck(
                    shipment.code,
                    {
                      qcScore: report.qaScore,
                      condition: report.qcVerdict,
                      moldRisk:
                        report.contaminationRiskPercent >= 50
                          ? "High"
                          : report.contaminationRiskPercent >= 25
                            ? "Moderate"
                            : "Low",
                      defects: report.defectsDetected.length
                        ? report.defectsDetected.join(", ")
                        : "None",
                      moisturePercent: report.moistureContentPercent,
                      safeWindow: report.safeConsumptionWindow,
                      summary: `${report.detectedItem}: ${report.surfaceCondition}`,
                      recommendation: report.storageRecommendation,
                      source: "Gemini 2.5 Flash Vision",
                      analyzedAt: report.analyzedAt,
                    },
                    previewUrl,
                    user?.name ?? "QC Inspector",
                  );
                  toast.success(
                    `Gemini AI QC: ${report.detectedItem} · ${report.freshnessPercent}% Fresh`,
                  );
                }}
              />
            </ClientOnly>
          </div>

          <div className="mt-4 space-y-3">
            {shipment.visionChecks.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No live camera QC frames captured yet for this Pack Code.
              </p>
            ) : (
              shipment.visionChecks.slice(0, 2).map((ev) => (
                <div key={ev.id} className="flex gap-3 rounded-lg border bg-canvas p-3">
                  {ev.previewUrl && (
                    <img
                      src={ev.previewUrl}
                      alt="Produce inspection"
                      className="size-16 shrink-0 rounded-md object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold text-primary">{ev.condition}</span>
                      <span className="font-semibold">QC {ev.qcScore}/100</span>
                    </div>
                    <p className="mt-1 text-muted-foreground">{ev.summary}</p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {ev.source} · Mold risk: {ev.moldRisk} · {fmtTime(ev.at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* 3. 5-Second 1-Click Contamination Recall & Lineage Tree */}
      <section
        className={`rounded-xl border bg-card p-5 ${
          shipment.quarantined ? "border-destructive ring-2 ring-destructive/20" : ""
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              5-Second 1-Click Contamination Recall & Lineage Tree
            </p>
            <h2 className="mt-1 text-lg font-bold">
              Upstream & Downstream Tamil Nadu Traceability
            </h2>
          </div>
          {shipment.quarantined ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                db.restoreBatchRecall(shipment.code);
                toast.success(`${shipment.code} restored to active QC status`);
              }}
            >
              <RotateCcw className="size-4" />
              Restore Demo Batch
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              onClick={() => {
                if (!requireAccount()) return;
                const rec = db.triggerBatchRecall(shipment.code, user?.name ?? "QA/QC Inspector");
                if (rec) {
                  toast.error(
                    `QUARANTINED ${rec.packCode} — Notified ${rec.affectedHubs.join(", ")}`,
                  );
                }
              }}
            >
              <ShieldAlert className="size-4" />
              {user ? "Trigger Emergency Contamination Recall" : "Login to Trigger Recall"}
            </Button>
          )}
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">
              Backward Origin Lot
            </p>
            <p className="mt-1 font-bold">{shipment.parentBatchId}</p>
            <p className="mt-1 text-xs text-muted-foreground">{company.address}</p>
          </div>
          <div
            className={`rounded-lg border p-4 ${
              shipment.quarantined ? "border-destructive bg-destructive/10" : "bg-tint"
            }`}
          >
            <p className="text-[10px] font-bold uppercase text-muted-foreground">
              Primary Corridor Pack
            </p>
            <p className="mt-1 font-bold">{shipment.code}</p>
            <p
              className={`mt-1 text-xs font-bold ${
                shipment.quarantined ? "text-destructive" : "text-primary"
              }`}
            >
              {shipment.qcStatus}
            </p>
          </div>
          <div className="rounded-lg border bg-canvas p-4">
            <p className="text-[10px] font-bold uppercase text-muted-foreground">
              Forward TN Child Batches
            </p>
            <ul className="mt-2 space-y-1.5 text-xs">
              {shipment.childBatches.map((cb) => (
                <li key={cb.code} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-medium">
                    <GitBranch className="size-3.5 text-primary" />
                    {cb.hub} ({cb.weightKg} kg)
                  </span>
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                      cb.status === "QUARANTINED"
                        ? "bg-destructive text-white"
                        : "bg-tint text-primary"
                    }`}
                  >
                    {cb.status}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 4. SHA-256 Tamper-Proof Audit Hash Chain */}
      <section className="rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
              SHA-256 Cryptographic Audit Hash Chain
            </p>
            <h2 className="mt-1 text-lg font-bold">Tamper-Proof Checkpoint Ledger</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" onClick={() => void handleVerifyChain()}>
              <ShieldCheck className="size-4" />
              Verify Integrity
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void handleSimulateTamper()}
            >
              <Lock className="size-4" />
              Demo: Simulate Data Tamper
            </Button>
            {tampered && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => void handleRestoreChain()}
              >
                <RefreshCw className="size-4" />
                Reset
              </Button>
            )}
          </div>
        </div>

        {chainReport && (
          <div
            role="status"
            className={`mt-4 flex items-center gap-2 rounded-lg border p-3 text-xs font-bold ${
              chainReport.valid
                ? "border-primary/30 bg-tint text-primary"
                : "border-destructive bg-destructive/10 text-destructive"
            }`}
          >
            {chainReport.valid ? (
              <CheckCircle2 className="size-4 shrink-0" />
            ) : (
              <AlertTriangle className="size-4 shrink-0" />
            )}
            {chainReport.message}
          </div>
        )}

        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {expectedChain.map((link) => {
            const broken = chainReport?.brokenAtStop === link.index + 1;
            return (
              <div
                key={link.id}
                className={`rounded-lg border p-3 text-xs ${
                  broken ? "border-destructive bg-destructive/10" : "bg-canvas"
                }`}
              >
                <p className="font-bold">
                  Stop #{link.index + 1} · {link.location}
                </p>
                <p className="mt-1 text-muted-foreground">
                  Cabin: {broken ? `${link.tempC + 14}°C (TAMPERED)` : `${link.tempC}°C`}
                </p>
                <p className="mt-1 truncate font-mono text-[10px] text-primary">
                  SHA256: {link.hash.slice(0, 22)}…
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
