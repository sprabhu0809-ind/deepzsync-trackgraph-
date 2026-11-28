import { useNavigate } from "@tanstack/react-router";
import {
  Camera,
  CheckCircle2,
  CreditCard,
  PenLine,
  Radio,
  Send,
  ShieldCheck,
  Smartphone,
  Wifi,
  X,
} from "lucide-react";
import { ClientOnly } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { LiveCameraQCScanner } from "@/components/LiveCameraQCScanner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import * as db from "@/services/dbService";
import { broadcastNfcTap, listenForNearbyTap } from "@/services/nfcSyncService";
import { fmtTime, useApp } from "./store";

type NfcEvent = {
  message: { records: { recordType: string; data: DataView; encoding?: string }[] };
};
type NfcReader = {
  scan: (options: { signal: AbortSignal }) => Promise<void>;
  write: (message: { records: { recordType: string; data: string }[] }) => Promise<void>;
  onreading: ((event: NfcEvent) => void) | null;
  onreadingerror: (() => void) | null;
};

export function Scanner() {
  const { user } = useApp();
  const navigate = useNavigate();
  const shipments = db.listShipments();
  const [supported, setSupported] = useState(false);
  const [mode, setMode] = useState<"card" | "phone" | "write" | "camera">("card");
  const [code, setCode] = useState("");
  const [writeCode, setWriteCode] = useState(shipments[0]?.code ?? "PKG-QAQC-8092");
  const [broadcastCode, setBroadcastCode] = useState(shipments[0]?.code ?? "PKG-QAQC-8092");
  const [cameraPackCode, setCameraPackCode] = useState(shipments[0]?.code ?? "PKG-QAQC-8092");
  const [status, setStatus] = useState("");
  const [scanning, setScanning] = useState(false);
  const [listeningSync, setListeningSync] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const syncUnsub = useRef<(() => void) | null>(null);

  useEffect(() => {
    setSupported("NDEFReader" in window && window.isSecureContext);
    return () => {
      abort.current?.abort();
      if (timer.current) clearTimeout(timer.current);
      syncUnsub.current?.();
    };
  }, []);

  const open = (value: string, method: string) => {
    const s = db.getShipment(value);
    if (!s) {
      setStatus("Pack Code not found. Choose a visual pack card or check PKG-QAQC-XXXX.");
      setScanning(false);
      return;
    }
    db.recordCnfScan(s.code, method, user?.id ?? null);
    setScanning(false);
    abort.current?.abort();
    syncUnsub.current?.();
    setListeningSync(false);
    navigate({ to: "/track/$cnfCode", params: { cnfCode: s.code } });
  };

  const simulate = (value: string) => {
    if (scanning) return;
    setScanning(true);
    setStatus("Reading QA/QC NFC Pack Code…");
    timer.current = setTimeout(
      () => open(value, mode === "phone" ? "2-Phone Tap Simulation" : "Visual QA/QC Pack Card Tap"),
      750,
    );
  };

  const hardwareRead = async () => {
    if (scanning) return;
    const Reader = (window as unknown as { NDEFReader?: new () => NfcReader }).NDEFReader;
    if (!Reader) {
      setStatus("Web NFC is unavailable on this browser. Use a visual pack card or 2-Phone Sync.");
      return;
    }
    const reader = new Reader();
    abort.current = new AbortController();
    setScanning(true);
    setStatus("Hold a physical NFC sticker/tag close to your phone.");
    reader.onreading = (event) => {
      const record = event.message.records.find(
        (r) => r.recordType === "text" || r.recordType === "url",
      );
      if (!record) {
        setStatus("This NFC tag contains no supported text or URL record.");
        return;
      }
      const text = new TextDecoder(record.encoding ?? "utf-8").decode(record.data);
      const match = text.match(/PKG-QAQC-\d{4}/i) ?? text.match(/CNF-[A-Z]{3}-TN-\d{4}/i);
      if (match) open(match[0], "Web NFC hardware tap");
      else setStatus("No PKG-QAQC-XXXX Pack Code found on this tag.");
    };
    reader.onreadingerror = () =>
      setStatus("Tag unreadable. Hold it steady or use a visual pack card.");
    try {
      await reader.scan({ signal: abort.current.signal });
    } catch (e) {
      setScanning(false);
      setStatus(
        e instanceof Error
          ? `NFC scan could not start: ${e.message}`
          : "NFC permission denied. Use a visual pack card.",
      );
    }
  };

  const hardwareWrite = async () => {
    const Reader = (window as unknown as { NDEFReader?: new () => NfcReader }).NDEFReader;
    if (!Reader) {
      setStatus(
        `Simulated NFC Tag Write complete for ${writeCode} (Web NFC write requires Chrome on Android).`,
      );
      toast.success(`Prepared NDEF payload: ${writeCode}`);
      return;
    }
    try {
      setScanning(true);
      setStatus(`Hold blank NDEF tag near phone to write ${writeCode}…`);
      const ndef = new Reader();
      await ndef.write({
        records: [{ recordType: "text", data: writeCode }],
      });
      setScanning(false);
      setStatus(`Successfully wrote ${writeCode} onto physical NFC tag!`);
      toast.success(`Wrote ${writeCode} to NFC tag`);
    } catch (e) {
      setScanning(false);
      setStatus(
        e instanceof Error
          ? `NFC write failed: ${e.message}`
          : "Could not write NFC tag. Check Android NFC settings.",
      );
    }
  };

  const handleBroadcastTap = async () => {
    const res = await broadcastNfcTap(broadcastCode, user?.name ?? "Phone 1 Sender");
    const msg = res.cloudSynced
      ? `Broadcasted ${broadcastCode} to Firestore & nearby receivers.`
      : `Broadcasted ${broadcastCode} via local 2-Phone Tap Sync.`;
    setStatus(msg);
    toast.success(`Broadcasting ${broadcastCode}`);
  };

  const toggleReceiveTap = () => {
    if (listeningSync) {
      syncUnsub.current?.();
      syncUnsub.current = null;
      setListeningSync(false);
      setStatus("Stopped listening for nearby tap.");
      return;
    }
    setListeningSync(true);
    setStatus("Listening via Firestore & local channel for Phone 1 tap ping…");
    syncUnsub.current = listenForNearbyTap((ping) => {
      toast.success(`Received tap from ${ping.senderName}: ${ping.packCode}`);
      open(ping.packCode, `2-Phone Digital Tap (${ping.via})`);
    });
  };

  return (
    <div className="space-y-7">
      <header>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Pure NFC & QA/QC Pack Code Engine
        </p>
        <h1 className="mt-2 text-3xl font-bold">NFC Tap & Pack Lookup</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Zero QR codes. Trace any shipment via physical NDEF tag, 2-Phone Tap Sync, or Pack Code ID
          (<code className="font-semibold text-primary">PKG-QAQC-XXXX</code>).
        </p>
      </header>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <div className="flex flex-wrap gap-2 border-b pb-3" role="tablist" aria-label="Scan mode">
            <Button
              role="tab"
              aria-selected={mode === "card"}
              variant={mode === "card" ? "secondary" : "ghost"}
              onClick={() => setMode("card")}
            >
              <CreditCard className="size-4" />
              NFC Read / Cards
            </Button>
            <Button
              role="tab"
              aria-selected={mode === "phone"}
              variant={mode === "phone" ? "secondary" : "ghost"}
              onClick={() => setMode("phone")}
            >
              <Smartphone className="size-4" />
              2-Phone Tap Sync
            </Button>
            <Button
              role="tab"
              aria-selected={mode === "write"}
              variant={mode === "write" ? "secondary" : "ghost"}
              onClick={() => setMode("write")}
            >
              <PenLine className="size-4" />
              Write NFC Tag
            </Button>
            <Button
              role="tab"
              aria-selected={mode === "camera"}
              variant={mode === "camera" ? "default" : "outline"}
              onClick={() => setMode("camera")}
              className={mode === "camera" ? "" : "border-primary/40 text-primary"}
            >
              <Camera className="size-4" />
              Live AI Produce Scan
            </Button>
          </div>

          {mode === "card" && (
            <div className="relative mt-5 flex min-h-72 flex-col items-center justify-center overflow-hidden rounded-lg border bg-tint p-6 text-center">
              <span
                className={`absolute size-52 rounded-full border-2 border-brand-accent/35 ${scanning ? "scan-ring" : ""}`}
              />
              <span className="relative grid size-24 place-items-center rounded-full bg-brand-accent text-primary-foreground">
                <Wifi className="size-12" />
              </span>
              <h2 className="relative mt-6 max-w-sm text-lg font-bold text-primary">
                Tap Physical NFC Sticker or Visual Pack Card
              </h2>
              <p className="relative mt-2 text-xs text-muted-foreground">
                {supported
                  ? "Android Web NFC NDEFReader ready · permission required"
                  : "Visual pack cards and manual lookup active on this browser"}
              </p>
              <div className="relative mt-4 flex gap-2">
                <Button onClick={() => void hardwareRead()} disabled={scanning || !supported}>
                  <Radio className="size-4" />
                  Read Physical NFC Tag
                </Button>
                {scanning && (
                  <Button
                    variant="outline"
                    size="icon"
                    aria-label="Cancel scan"
                    onClick={() => {
                      abort.current?.abort();
                      if (timer.current) clearTimeout(timer.current);
                      setScanning(false);
                      setStatus("Scan cancelled");
                    }}
                  >
                    <X className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          )}

          {mode === "phone" && (
            <div className="mt-5 space-y-4 rounded-lg border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tint text-primary">
                  <Smartphone className="size-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">2-Phone Digital Tap Sync</h2>
                  <p className="text-xs text-muted-foreground">
                    Works on all phones & laptops without physical stickers via Firestore{" "}
                    <code>onSnapshot</code> + local broadcast.
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="broadcast-code" className="text-xs font-semibold">
                  Phone 1: Select Pack Code to Broadcast
                </label>
                <div className="mt-2 flex gap-2">
                  <select
                    id="broadcast-code"
                    value={broadcastCode}
                    onChange={(e) => setBroadcastCode(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-md border bg-card px-3 text-sm"
                  >
                    {shipments.map((s) => (
                      <option key={s.code} value={s.code}>
                        {s.code} — {db.getCompany(s.companyId)?.city} →{" "}
                        {db.getCompany(s.companyId)?.destination}
                      </option>
                    ))}
                  </select>
                  <Button type="button" onClick={() => void handleBroadcastTap()}>
                    <Send className="size-4" />
                    Broadcast Tap
                  </Button>
                </div>
              </div>
              <div className="border-t pt-4">
                <p className="text-xs font-semibold">Phone 2: Listen for Incoming Tap</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Opens the exact shipment history instantly when Phone 1 broadcasts.
                </p>
                <Button
                  type="button"
                  variant={listeningSync ? "secondary" : "outline"}
                  className="mt-3 w-full"
                  onClick={toggleReceiveTap}
                >
                  <Radio
                    className={`size-4 ${listeningSync ? "animate-pulse text-primary" : ""}`}
                  />
                  {listeningSync
                    ? "Listening for Nearby Tap… (Click to Stop)"
                    : "Receive Nearby Tap"}
                </Button>
              </div>
            </div>
          )}

          {mode === "write" && (
            <div className="mt-5 space-y-4 rounded-lg border bg-card p-5">
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-tint text-primary">
                  <PenLine className="size-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">Write QA/QC Pack Code to NFC Tag</h2>
                  <p className="text-xs text-muted-foreground">
                    Program any blank NDEF sticker/card using <code>NDEFReader.write()</code>.
                  </p>
                </div>
              </div>
              <div>
                <label htmlFor="write-code" className="text-xs font-semibold">
                  Choose Shipment Pack Code (20 Corridors)
                </label>
                <select
                  id="write-code"
                  value={writeCode}
                  onChange={(e) => setWriteCode(e.target.value)}
                  className="mt-2 h-10 w-full rounded-md border bg-card px-3 text-sm"
                >
                  {shipments.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} ({db.getCompany(s.companyId)?.city} →{" "}
                      {db.getCompany(s.companyId)?.destination})
                    </option>
                  ))}
                </select>
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={scanning}
                onClick={() => void hardwareWrite()}
              >
                <PenLine className="size-4" />
                Write {writeCode} to NFC Tag
              </Button>
            </div>
          )}

          {mode === "camera" && (
            <div className="mt-5 space-y-4 rounded-xl border bg-card p-5">
              <div>
                <h2 className="text-base font-bold">Effortless 1-Tap Live AI Produce Scan</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  Snap any fruit or vegetable with your front or back camera to inspect Freshness %
                  and Moisture Content % via Gemini 2.5 Flash.
                </p>
                <select
                  aria-label="Attach scan to Pack Code"
                  value={cameraPackCode}
                  onChange={(e) => setCameraPackCode(e.target.value)}
                  className="mt-3 h-10 w-full rounded-md border bg-card px-3 text-sm"
                >
                  {shipments.slice(0, 30).map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {db.getCompany(s.companyId)?.city} →{" "}
                      {db.getCompany(s.companyId)?.destination}
                    </option>
                  ))}
                </select>
              </div>
              <ClientOnly fallback={<div className="h-64 animate-pulse rounded-2xl bg-muted" />}>
                <LiveCameraQCScanner
                  packCode={cameraPackCode}
                  produceName={
                    db.getCompany(db.getShipment(cameraPackCode)?.companyId ?? "")?.catalog[0]
                      ?.name ?? "Fresh Produce"
                  }
                  onAnalyzed={(report, previewUrl) => {
                    db.recordVisionCheck(
                      cameraPackCode,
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
                      user?.name ?? "Field Operator",
                    );
                    toast.success(
                      `Saved ${report.detectedItem} QC (${report.freshnessPercent}% Fresh) to ${cameraPackCode}`,
                    );
                  }}
                />
              </ClientOnly>
            </div>
          )}

          {status && (
            <p
              role="status"
              className="mt-3 rounded-md bg-tint px-3 py-2 text-xs font-semibold text-primary"
            >
              {status}
            </p>
          )}

          <form
            className="mt-5 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              open(code, "Manual QA/QC Pack Code lookup");
            }}
          >
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              aria-label="Manual QA/QC Pack Code"
              placeholder="PKG-QAQC-8092"
            />
            <Button type="submit">Look up</Button>
          </form>
        </section>

        <section>
          <h2 className="text-lg font-bold">Tap a Visual QA/QC Pack Card</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Instant verification test cards across Pan-India → Tamil Nadu corridors.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {shipments.slice(0, 8).map((s) => {
              const comp = db.getCompany(s.companyId);
              return (
                <Button
                  key={s.code}
                  variant="outline"
                  disabled={scanning}
                  onClick={() => simulate(s.code)}
                  className="h-auto min-w-0 flex-col items-start gap-2 rounded-lg bg-card p-4 text-left hover:border-primary"
                >
                  <span className="flex w-full items-center justify-between text-primary">
                    <span className="inline-flex items-center gap-1 rounded bg-tint px-2 py-0.5 text-[10px] font-bold">
                      <ShieldCheck className="size-3" />
                      QA {s.qaScore}%
                    </span>
                    <Wifi className="size-4" />
                  </span>
                  <span className="text-xs font-bold text-foreground">{s.code}</span>
                  <span className="text-xs text-muted-foreground">
                    {comp?.city} → {comp?.destination}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[10px] font-semibold ${
                      s.quarantined ? "text-destructive" : "text-primary"
                    }`}
                  >
                    <CheckCircle2 className="size-3" />
                    {s.qcStatus}
                  </span>
                </Button>
              );
            })}
          </div>
        </section>
      </div>

      <section className="border-t pt-5">
        <h2 className="text-lg font-bold">Recent scans on this account / device</h2>
        <div className="mt-3 space-y-2">
          {db
            .savedCnfScans(user?.id ?? null)
            .slice(0, 6)
            .map((s) => (
              <Button
                key={s.id}
                variant="outline"
                className="h-auto w-full justify-between whitespace-normal bg-card py-3 text-left"
                onClick={() => navigate({ to: "/track/$cnfCode", params: { cnfCode: s.code } })}
              >
                <span className="text-xs">
                  <strong className="text-primary">{s.code}</strong>
                  <span className="block text-muted-foreground">{s.method}</span>
                </span>
                <span className="text-[10px] text-muted-foreground">{fmtTime(s.at)}</span>
              </Button>
            ))}
          {db.savedCnfScans(user?.id ?? null).length === 0 && (
            <p className="text-sm text-muted-foreground">No scans yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}
