import { Camera, CheckCircle2, RefreshCw, ShieldCheck, Sparkles, SwitchCamera } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { analyzeProducePhoto } from "@/services/geminiVisionService";

/**
 * Embedded Live Camera Capture & Auto AI Contamination Scanner.
 * Strictly zero file inputs or gallery uploads — captures live video frames (with Demo Produce Feed fallback when no camera hardware exists).
 * @param {{
 *   packCode: string,
 *   produceName: string,
 *   originCity: string,
 *   destinationHub: string,
 *   locationName: string,
 *   onAnalyzed: (result: import("@/services/geminiVisionService").VisionQcResult, previewUrl: string) => void,
 * }} props
 */
export function LiveCameraQCScanner({
  packCode,
  produceName,
  originCity,
  destinationHub,
  locationName,
  onAnalyzed,
}) {
  const videoRef = useRef(/** @type {HTMLVideoElement | null} */ (null));
  const demoCanvasRef = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const captureCanvasRef = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const streamRef = useRef(/** @type {MediaStream | null} */ (null));

  const [facingMode, setFacingMode] = useState(
    /** @type {"environment" | "user"} */ ("environment"),
  );
  const [cameraMode, setCameraMode] = useState(
    /** @type {"starting" | "live" | "demo"} */ ("starting"),
  );
  const [cameraError, setCameraError] = useState("");
  const [scanningFrame, setScanningFrame] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState("");
  const [latestResult, setLatestResult] = useState(
    /** @type {import("@/services/geminiVisionService").VisionQcResult | null} */ (null),
  );

  // Start rear/front physical camera or cleanly fall back to Live Demo Produce Feed
  useEffect(() => {
    let active = true;
    const stopStream = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };

    const startCamera = async () => {
      stopStream();
      setCameraMode("starting");
      setCameraError("");
      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        if (active) {
          setCameraMode("demo");
          setCameraError("Camera API unavailable here — using Live Demo Produce Feed.");
        }
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setCameraMode("live");
      } catch {
        if (active) {
          setCameraMode("demo");
          setCameraError(
            "No physical camera detected or permission denied — Live Demo Produce Feed active.",
          );
        }
      }
    };

    void startCamera();
    return () => {
      active = false;
      stopStream();
    };
  }, [facingMode]);

  // Animate Live Demo Produce Feed when running on headless/camera-less desktop
  useEffect(() => {
    if (cameraMode !== "demo") return;
    let raf = 0;
    const draw = (time = 0) => {
      const c = demoCanvasRef.current;
      if (c) {
        const ctx = c.getContext("2d");
        if (ctx) {
          const w = c.width;
          const h = c.height;
          ctx.fillStyle = "#ECFDF5";
          ctx.fillRect(0, 0, w, h);
          // Draw fresh produce crates grid
          for (let row = 0; row < 2; row++) {
            for (let col = 0; col < 3; col++) {
              const cx = 75 + col * 115;
              const cy = 85 + row * 100;
              ctx.fillStyle = (row + col) % 2 === 0 ? "#10B981" : "#047857";
              ctx.beginPath();
              ctx.arc(cx, cy, 34 + Math.sin(time / 600 + col) * 1.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = "#A7F3D0";
              ctx.beginPath();
              ctx.arc(cx - 10, cy - 10, 9, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.fillStyle = "rgba(4, 120, 87, 0.88)";
          ctx.fillRect(0, h - 32, w, 32);
          ctx.fillStyle = "#FFFFFF";
          ctx.font = "bold 12px Inter, sans-serif";
          ctx.fillText(
            `LIVE DEMO PRODUCE FEED · ${produceName} · ${new Date().toLocaleTimeString()}`,
            12,
            h - 12,
          );
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [cameraMode, produceName]);

  const handleCaptureAndScan = async () => {
    if (scanningFrame) return;
    const outCanvas = captureCanvasRef.current;
    if (!outCanvas) return;
    const w = 420;
    const h = 270;
    outCanvas.width = w;
    outCanvas.height = h;
    const ctx = outCanvas.getContext("2d");
    if (!ctx) return;

    if (cameraMode === "live" && videoRef.current && videoRef.current.videoWidth > 0) {
      ctx.drawImage(videoRef.current, 0, 0, w, h);
    } else if (demoCanvasRef.current) {
      ctx.drawImage(demoCanvasRef.current, 0, 0, w, h);
    } else {
      ctx.fillStyle = "#ECFDF5";
      ctx.fillRect(0, 0, w, h);
    }

    // Stamp anti-fraud live capture watermark (Pack Code + Timestamp + Location)
    const stampTime = new Date().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.fillRect(0, h - 42, w, 42);
    ctx.fillStyle = "#10B981";
    ctx.font = "bold 11px Inter, sans-serif";
    ctx.fillText(`TRACKGRAPH LIVE CAPTURE · ${packCode}`, 10, h - 24);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "11px Inter, sans-serif";
    ctx.fillText(`${stampTime} · ${locationName}`, 10, h - 8);

    const watermarkedUrl = outCanvas.toDataURL("image/jpeg", 0.85);
    setCapturedUrl(watermarkedUrl);
    setScanningFrame(true);

    try {
      const { result, previewUrl } = await analyzeProducePhoto(watermarkedUrl, produceName, {
        originCity,
        destinationHub,
      });
      setLatestResult(result);
      onAnalyzed(result, previewUrl);
    } finally {
      setScanningFrame(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-xl border bg-[#0F172A]">
        {cameraMode === "live" ? (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className="h-56 w-full object-cover"
            aria-label="Live produce QC camera viewfinder"
          />
        ) : (
          <canvas
            ref={demoCanvasRef}
            width={420}
            height={270}
            className="h-56 w-full object-cover"
            aria-label="Live demo produce feed"
          />
        )}

        {/* Emerald AI Scanning Frame / Reticle Overlay */}
        <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-[#10B981]/80">
          <span className="absolute -left-0.5 -top-0.5 size-4 border-l-4 border-t-4 border-[#10B981]" />
          <span className="absolute -right-0.5 -top-0.5 size-4 border-r-4 border-t-4 border-[#10B981]" />
          <span className="absolute -bottom-0.5 -left-0.5 size-4 border-b-4 border-l-4 border-[#10B981]" />
          <span className="absolute -bottom-0.5 -right-0.5 size-4 border-b-4 border-r-4 border-[#10B981]" />
          {scanningFrame && (
            <div className="pt-laser-line absolute inset-x-0 h-0.5 bg-[#10B981] shadow-[0_0_10px_#10B981]" />
          )}
        </div>

        {/* Captured Frame Laser Overlay */}
        {scanningFrame && capturedUrl && (
          <div className="absolute inset-0 bg-[#0F172A]/50">
            <img
              src={capturedUrl}
              alt="Scanning captured crate"
              className="h-full w-full object-cover opacity-80"
            />
            <div className="pt-laser-line absolute inset-x-4 h-1 bg-[#10B981] shadow-[0_0_14px_#10B981]" />
            <span className="absolute left-4 top-4 rounded-full bg-[#047857] px-3 py-1 text-[11px] font-bold text-white">
              AI Laser Scan Active…
            </span>
          </div>
        )}

        <div className="absolute right-3 top-3 flex gap-1.5">
          <Button
            type="button"
            size="icon"
            variant="secondary"
            className="size-8 rounded-full bg-white/90 text-[#0F172A] hover:bg-white"
            title="Flip Camera"
            aria-label="Flip Camera"
            onClick={() => setFacingMode((m) => (m === "environment" ? "user" : "environment"))}
          >
            <SwitchCamera className="size-4" />
          </Button>
        </div>
      </div>

      {/* Hidden snapshot canvas */}
      <canvas ref={captureCanvasRef} className="hidden" aria-hidden="true" />

      {cameraError && (
        <p className="rounded-lg bg-tint px-3 py-2 text-[11px] font-medium text-primary">
          {cameraError}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          className="flex-1 bg-[#10B981] text-white hover:bg-[#047857]"
          disabled={scanningFrame}
          onClick={() => void handleCaptureAndScan()}
        >
          <Camera className="size-4" />
          {scanningFrame ? "Scanning Live Frame…" : "Capture & Scan Live Photo"}
        </Button>
        {capturedUrl && !scanningFrame && (
          <Button
            type="button"
            variant="outline"
            size="icon"
            title="Reset preview"
            aria-label="Reset preview"
            onClick={() => {
              setCapturedUrl("");
              setLatestResult(null);
            }}
          >
            <RefreshCw className="size-4" />
          </Button>
        )}
      </div>

      {latestResult && (
        <div className="rounded-xl border bg-canvas p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-primary">
              <Sparkles className="size-4" />
              Live AI QC Analysis
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                latestResult.condition === "CONTAMINATED — REJECT"
                  ? "bg-destructive text-white"
                  : "bg-tint text-primary"
              }`}
            >
              {latestResult.condition}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-lg border bg-card p-2">
              <p className="text-[10px] text-muted-foreground">Freshness</p>
              <p className="font-bold text-primary">{latestResult.qcScore}%</p>
            </div>
            <div className="rounded-lg border bg-card p-2">
              <p className="text-[10px] text-muted-foreground">Defects</p>
              <p className="font-bold">{latestResult.defects}</p>
            </div>
            <div className="rounded-lg border bg-card p-2">
              <p className="text-[10px] text-muted-foreground">Mold / Risk</p>
              <p className="font-bold">{latestResult.moldRisk}</p>
            </div>
            <div className="rounded-lg border bg-card p-2">
              <p className="text-[10px] text-muted-foreground">Safe Window</p>
              <p className="font-bold text-primary">{latestResult.safeWindowLabel}</p>
            </div>
          </div>
          <p className="mt-2 text-muted-foreground">{latestResult.summary}</p>
          <p className="mt-1 flex items-center gap-1 font-semibold text-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            {latestResult.recommendation}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <CheckCircle2 className="size-3 text-primary" />
            Watermarked frame &amp; AI verdict saved to {packCode} ({latestResult.source})
          </p>
        </div>
      )}
    </div>
  );
}
