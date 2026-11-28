import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Droplets,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  SwitchCamera,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Gauge } from "@/components/app/bits";
import { analyzeProduceWithGemini } from "@/services/geminiVisionService";

/**
 * Effortless 1-Tap Real Phone Camera (Front & Back) -> Real Gemini 2.5 Flash AI Produce QC Scanner.
 * Strictly zero file inputs, zero gallery uploads, and zero fake/mocked scan results.
 * @param {{
 *   packCode: string,
 *   produceName?: string,
 *   originCity?: string,
 *   destinationHub?: string,
 *   locationName?: string,
 *   onAnalyzed?: (report: import("@/services/geminiVisionService").GeminiProduceReport, previewUrl: string) => void,
 * }} props
 */
export function LiveCameraQCScanner({
  packCode,
  produceName = "",
  originCity = "",
  destinationHub = "",
  onAnalyzed,
}) {
  const videoRef = useRef(/** @type {HTMLVideoElement | null} */ (null));
  const captureCanvasRef = useRef(/** @type {HTMLCanvasElement | null} */ (null));
  const streamRef = useRef(/** @type {MediaStream | null} */ (null));

  const [facingMode, setFacingMode] = useState(
    /** @type {"environment" | "user"} */ ("environment"),
  );
  const [cameraState, setCameraState] = useState(
    /** @type {"starting" | "ready" | "error"} */ ("starting"),
  );
  const [cameraError, setCameraError] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [capturedUrl, setCapturedUrl] = useState("");
  const [apiError, setApiError] = useState("");
  const [report, setReport] = useState(
    /** @type {import("@/services/geminiVisionService").GeminiProduceReport | null} */ (null),
  );
  const [cameraNonce, setCameraNonce] = useState(0);

  const stopTracks = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  useEffect(() => {
    let active = true;

    const startCamera = async () => {
      stopTracks();
      setCameraState("starting");
      setCameraError("");

      if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        if (active) {
          setCameraState("error");
          setCameraError(
            "Camera access requires HTTPS or localhost with a supported camera browser.",
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode } },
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
        setCameraState("ready");
      } catch (err) {
        if (!active) return;
        const msg =
          err instanceof Error
            ? err.message
            : "Camera permission denied or no camera hardware found.";
        setCameraState("error");
        setCameraError(
          `Could not open ${facingMode === "environment" ? "back" : "front"} camera: ${msg}`,
        );
      }
    };

    void startCamera();
    return () => {
      active = false;
      stopTracks();
    };
  }, [facingMode, cameraNonce, stopTracks]);

  const handleFlipCamera = () => {
    stopTracks();
    setFacingMode((m) => (m === "environment" ? "user" : "environment"));
  };

  const handleCaptureAndAnalyze = async () => {
    if (analyzing || cameraState !== "ready") return;
    const video = videoRef.current;
    const canvas = captureCanvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      setApiError("Camera stream is still warming up. Wait a moment and tap Capture again.");
      return;
    }

    // Resize to max 1024px width and compress as JPEG 0.85 for fast Gemini Vision upload
    const scale = Math.min(1, 1024 / video.videoWidth);
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const jpegUrl = canvas.toDataURL("image/jpeg", 0.85);

    setCapturedUrl(jpegUrl);
    setApiError("");
    setReport(null);
    setAnalyzing(true);

    try {
      const res = await analyzeProduceWithGemini(jpegUrl, {
        produceName,
        originCity,
        destinationHub,
      });
      if (!res.ok) {
        setApiError(res.error);
        return;
      }
      setReport(res.report);
      if (res.report.isFoodProduce) {
        onAnalyzed?.(res.report, res.previewUrl);
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleRetake = () => {
    setCapturedUrl("");
    setReport(null);
    setApiError("");
  };

  return (
    <div className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border bg-[#0F172A]">
        {capturedUrl ? (
          <img
            src={capturedUrl}
            alt="Captured produce frame"
            className="h-64 w-full object-cover sm:h-72"
          />
        ) : (
          <video
            ref={videoRef}
            playsInline
            muted
            autoPlay
            className={`h-64 w-full object-cover sm:h-72 ${
              facingMode === "user" ? "-scale-x-100" : ""
            }`}
            aria-label="Live camera viewfinder"
          />
        )}

        {/* Emerald Viewfinder Reticle Overlay */}
        {!capturedUrl && cameraState === "ready" && (
          <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-[#10B981]/80">
            <span className="absolute -left-0.5 -top-0.5 size-5 border-l-4 border-t-4 border-[#10B981]" />
            <span className="absolute -right-0.5 -top-0.5 size-5 border-r-4 border-t-4 border-[#10B981]" />
            <span className="absolute -bottom-0.5 -left-0.5 size-5 border-b-4 border-l-4 border-[#10B981]" />
            <span className="absolute -bottom-0.5 -right-0.5 size-5 border-b-4 border-r-4 border-[#10B981]" />
            <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-[#0F172A]/75 px-3 py-1 text-[11px] font-semibold text-white">
              Center fruit or vegetable inside frame (
              {facingMode === "environment" ? "Back" : "Front"} Camera)
            </span>
          </div>
        )}

        {/* Laser Scanning Animation during real Gemini API call */}
        {analyzing && (
          <div className="absolute inset-0 bg-[#0F172A]/45">
            <div className="pt-laser-line absolute inset-x-4 h-1 bg-[#10B981] shadow-[0_0_14px_#10B981]" />
            <span className="absolute left-4 top-4 rounded-full bg-[#047857] px-3 py-1 text-xs font-bold text-white">
              Analyzing with Gemini 2.5 Flash…
            </span>
          </div>
        )}

        {cameraState === "starting" && !capturedUrl && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#0F172A]/70 text-xs font-semibold text-white">
            Starting {facingMode === "environment" ? "rear" : "front"} camera…
          </div>
        )}

        {cameraState === "error" && !capturedUrl && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0F172A]/90 p-5 text-center text-white">
            <AlertTriangle className="size-8 text-[#DC2626]" />
            <p className="max-w-sm text-xs leading-5">{cameraError}</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" size="sm" onClick={() => setCameraNonce((n) => n + 1)}>
                <RefreshCw className="size-4" />
                Retry Camera
              </Button>
              <Button type="button" size="sm" variant="secondary" onClick={handleFlipCamera}>
                <SwitchCamera className="size-4" />
                Try {facingMode === "environment" ? "Front" : "Back"} Camera
              </Button>
            </div>
          </div>
        )}

        {!capturedUrl && (
          <div className="absolute right-3 top-3">
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={handleFlipCamera}
              className="gap-1.5 rounded-full bg-white/95 text-xs font-bold text-[#0F172A] shadow-sm hover:bg-white"
            >
              <SwitchCamera className="size-4 text-primary" />
              Flip Camera ({facingMode === "environment" ? "Back" : "Front"})
            </Button>
          </div>
        )}
      </div>

      {/* Hidden offscreen canvas for JPEG compression */}
      <canvas ref={captureCanvasRef} className="hidden" aria-hidden="true" />

      <div className="flex flex-wrap gap-2">
        {!capturedUrl ? (
          <Button
            type="button"
            className="flex-1 bg-[#10B981] text-white hover:bg-[#047857]"
            disabled={analyzing || cameraState !== "ready"}
            onClick={() => void handleCaptureAndAnalyze()}
          >
            <Camera className="size-4" />
            Capture &amp; Analyze Now
          </Button>
        ) : (
          <Button
            type="button"
            variant="outline"
            className="flex-1"
            disabled={analyzing}
            onClick={handleRetake}
          >
            <RefreshCw className="size-4" />
            Retake Photo
          </Button>
        )}
      </div>

      {/* Honest API Error Banner */}
      {apiError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive"
        >
          <p className="font-bold">Gemini Produce Scan Error</p>
          <p className="mt-1 leading-5">{apiError}</p>
          <div className="mt-3 flex gap-2">
            <Button type="button" size="sm" variant="outline" onClick={handleRetake}>
              Retake Photo
            </Button>
          </div>
        </div>
      )}

      {/* Honest Non-Food Rejection Card */}
      {report && !report.isFoodProduce && (
        <div role="status" className="rounded-xl border bg-tint p-4 text-xs">
          <p className="font-bold text-primary">No fruit or vegetable detected in the frame</p>
          <p className="mt-1 text-muted-foreground">
            Detected: {report.detectedItem}. Point your camera at a real fruit or vegetable item and
            tap Retake.
          </p>
          <Button type="button" size="sm" className="mt-3" onClick={handleRetake}>
            Retake Photo
          </Button>
        </div>
      )}

      {/* Real Gemini AI Produce QC Report */}
      {report && report.isFoodProduce && (
        <div className="rounded-xl border bg-canvas p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-primary">
              <Sparkles className="size-4" />
              {report.detectedItem}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                report.qcVerdict === "CONTAMINATED — REJECT"
                  ? "bg-destructive text-white"
                  : "bg-tint text-primary"
              }`}
            >
              {report.qcVerdict}
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="flex flex-col items-center rounded-xl border bg-card p-2">
              <Gauge
                value={report.freshnessPercent}
                min={0}
                max={100}
                label="Freshness"
                unit="%"
                ok={report.freshnessPercent >= 70}
              />
            </div>
            <div className="flex flex-col items-center rounded-xl border bg-card p-2">
              <Gauge
                value={report.moistureContentPercent}
                min={0}
                max={100}
                label="Moisture"
                unit="%"
                ok={report.moistureContentPercent >= 60 && report.moistureContentPercent <= 95}
              />
            </div>
            <div className="flex flex-col justify-center rounded-xl border bg-card p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Contamination Risk</p>
              <p
                className={`mt-1 text-xl font-bold ${
                  report.contaminationRiskPercent >= 50 ? "text-destructive" : "text-primary"
                }`}
              >
                {report.contaminationRiskPercent}%
              </p>
              <p className="mt-1 text-[10px] text-muted-foreground">QA {report.qaScore}/100</p>
            </div>
            <div className="flex flex-col justify-center rounded-xl border bg-card p-3">
              <p className="text-[10px] uppercase text-muted-foreground">Safe Window</p>
              <p className="mt-1 font-bold text-primary">{report.safeConsumptionWindow}</p>
            </div>
          </div>

          <div className="mt-3 space-y-1.5 rounded-xl border bg-card p-3">
            <p>
              <strong>Surface Condition:</strong> {report.surfaceCondition}
            </p>
            <p>
              <strong>Defects Detected:</strong>{" "}
              {report.defectsDetected.length ? report.defectsDetected.join(", ") : "None"}
            </p>
            <p className="flex items-start gap-1.5">
              <Droplets className="mt-0.5 size-3.5 shrink-0 text-primary" />
              <span>
                <strong>Storage:</strong> {report.storageRecommendation}
              </span>
            </p>
            <p className="text-muted-foreground">{report.detailedExplanation}</p>
          </div>

          <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-primary">
            <CheckCircle2 className="size-3.5" />
            Verified by Gemini 2.5 Flash Vision &amp; archived to {packCode}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[10px] text-muted-foreground">
            <ShieldCheck className="size-3.5 text-primary" />
            Live timestamped camera proof attached for QA/QC claims
          </p>
        </div>
      )}
    </div>
  );
}
