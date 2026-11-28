import { CheckCircle2, Download, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

let deferredPrompt: BeforeInstallPromptEvent | null = null;
let swRegistered = false;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());

export function initPwaListeners() {
  if (typeof window === "undefined") return;
  if (!swRegistered && "serviceWorker" in navigator) {
    swRegistered = true;
    navigator.serviceWorker.register("/service-worker.js").catch(() => {
      // Service worker registration is optional in unsupported dev sandboxes.
    });
  }
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    notify();
  });
}

export function usePwaInstall() {
  const [, setTick] = useState(0);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    initPwaListeners();
    const standalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(standalone);
    const bump = () => setTick((t) => t + 1);
    listeners.add(bump);
    return () => {
      listeners.delete(bump);
    };
  }, []);

  return {
    canPrompt: deferredPrompt !== null,
    installed,
    promptInstall: async (): Promise<"accepted" | "dismissed" | "manual"> => {
      if (!deferredPrompt) return "manual";
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          deferredPrompt = null;
          notify();
        }
        return choice.outcome;
      } catch {
        return "manual";
      }
    },
  };
}

export function InstallAppButton({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { installed, promptInstall } = usePwaInstall();
  const [guideOpen, setGuideOpen] = useState(false);

  const handleClick = async () => {
    const res = await promptInstall();
    if (res === "accepted") {
      toast.success("TrackGraph installed on your device");
    } else if (res === "manual") {
      setGuideOpen(true);
    }
  };

  if (installed) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full bg-tint px-3 py-1.5 text-xs font-semibold text-primary ${className}`}
      >
        <CheckCircle2 className="size-3.5" />
        App Installed
      </span>
    );
  }

  return (
    <>
      <Button
        type="button"
        size={compact ? "sm" : "default"}
        onClick={() => void handleClick()}
        className={`bg-primary text-primary-foreground hover:bg-primary/90 ${className}`}
      >
        <Download className="size-4" />
        <span className={compact ? "hidden sm:inline" : ""}>Install TrackGraph App</span>
        {compact && <span className="sm:hidden">Install App</span>}
      </Button>
      <Dialog open={guideOpen} onOpenChange={setGuideOpen}>
        <DialogContent className="w-[calc(100%-2rem)] max-w-md rounded-[20px] border-t-4 border-t-primary bg-card">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Smartphone className="size-5 text-primary" />
              Install TrackGraph on Phone
            </DialogTitle>
            <DialogDescription>
              Zero Play Store required — install TrackGraph directly to your home screen.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-xs leading-6 text-muted-foreground">
            <div className="rounded-lg border bg-canvas p-3">
              <p className="font-bold text-foreground">Android (Chrome / Edge)</p>
              <p>Tap the browser menu (⋮) → "Install app" or "Add to Home screen".</p>
            </div>
            <div className="rounded-lg border bg-canvas p-3">
              <p className="font-bold text-foreground">iPhone / iPad (Safari)</p>
              <p>Tap Share (↑) → scroll down and tap "Add to Home Screen".</p>
            </div>
            <div className="rounded-lg border bg-canvas p-3">
              <p className="font-bold text-foreground">Android APK (PWABuilder)</p>
              <p>
                This app serves a complete W3C <code className="text-primary">manifest.json</code>{" "}
                and offline <code className="text-primary">service-worker.js</code> ready for
                PWABuilder APK packaging.
              </p>
            </div>
          </div>
          <Button type="button" onClick={() => setGuideOpen(false)}>
            Got it
          </Button>
        </DialogContent>
      </Dialog>
    </>
  );
}
