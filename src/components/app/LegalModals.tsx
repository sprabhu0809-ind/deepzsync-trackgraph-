import { Cookie, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import * as db from "@/services/dbService";
import { Logo } from "./bits";
import { useApp } from "./store";
const terms = [
  [
    "Platform Use",
    "Public hub browsing is open to all visitors. Registered business accounts unlock operational company details. Keep your information accurate and credentials private.",
  ],
  [
    "Live Transit Tracking Accuracy",
    "This preview uses simulated GPS, forecasts, stops and cargo records. It is not connected to fleet devices or live weather services. Tracking readings do not guarantee delivery times or certify cargo contents.",
  ],
  [
    "Logistics & Spoilage Claim Policy",
    "Carriers remain responsible for transport under their shipping agreements. Any claim requires dispatch and delivery QA/QC evidence and verified temperature records. This demonstration does not process claims or payments.",
  ],
];
const privacy = [
  [
    "Privacy & Storage",
    "Account profiles, demo passwords, preferences and scan records are stored on this browser only. Do not use a real-world password or sensitive operational data in this demonstration. No analytics or route data is transmitted to external tracking services.",
  ],
  [
    "Your Choices",
    "Optional analytics and route caching can be changed at any time from Account. Essential local storage supports sign-in, consent and saved records.",
  ],
  [
    "Refund Policy",
    "No purchases are processed in this demo. Refund eligibility, liability and service terms must be agreed with the actual logistics operator before live use.",
  ],
];
function Clauses({ items }: { items: string[][] }) {
  return (
    <div className="space-y-5">
      {items.map(([title, body]) => (
        <section key={title}>
          <h3 className="text-sm font-bold">{title}</h3>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
        </section>
      ))}
    </div>
  );
}
export function LegalModals() {
  const { modal, closeModal, agree } = useApp();
  const legal = modal === "terms" || modal === "privacy" || modal === "refund";
  return (
    <>
      <Dialog open={legal} onOpenChange={(v) => !v && closeModal()}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-[20px]">
          <DialogHeader>
            <DialogTitle>
              {modal === "terms"
                ? "Terms & Conditions"
                : modal === "refund"
                  ? "Refund & Spoilage Policy"
                  : "Privacy Policy"}
            </DialogTitle>
            <DialogDescription>TrackGraph · Demonstration policies</DialogDescription>
          </DialogHeader>
          <Clauses items={modal === "terms" ? terms : privacy} />
          <Button onClick={agree}>I Agree</Button>
        </DialogContent>
      </Dialog>
      <CookieDialog open={modal === "cookies"} dismissable onDone={closeModal} />
    </>
  );
}
export function PolicyLinks({ className = "" }: { className?: string }) {
  const { openModal } = useApp();
  return (
    <span className={className}>
      {(["terms", "privacy", "refund"] as const).map((m, i) => (
        <Button
          key={m}
          type="button"
          variant="link"
          className="h-auto px-1 text-xs"
          onClick={() => openModal(m)}
        >
          {["Terms & Conditions", "Privacy Policy", "Refund Policy"][i]}
        </Button>
      ))}
    </span>
  );
}
export function CookieDialog({
  open,
  dismissable = false,
  onDone,
}: {
  open: boolean;
  dismissable?: boolean;
  onDone?: () => void;
  startManaged?: boolean;
}) {
  const [tab, setTab] = useState("Cookies");
  const [analytics, setAnalytics] = useState(false);
  const [telemetry, setTelemetry] = useState(false);
  useEffect(() => {
    if (open) {
      const c = db.getConsent();
      setAnalytics(c?.analytics ?? false);
      setTelemetry(c?.telemetryCache ?? false);
    }
  }, [open]);
  const save = (accept: boolean) => {
    db.saveConsent({
      analytics: accept ? analytics : false,
      telemetryCache: accept ? telemetry : false,
    });
    onDone?.();
  };
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        if (!v && dismissable) onDone?.();
      }}
    >
      <DialogContent
        onInteractOutside={(e) => {
          if (!dismissable) e.preventDefault();
        }}
        onEscapeKeyDown={(e) => {
          if (!dismissable) e.preventDefault();
        }}
        className={`consent-popup max-h-[90dvh] w-[calc(100%-2rem)] max-w-2xl gap-0 overflow-y-auto rounded-[20px] border-t-4 border-t-primary p-0 ${!dismissable ? "[&>button:last-child]:hidden" : ""}`}
      >
        <div className="grid sm:grid-cols-[160px_minmax(0,1fr)]">
          <aside className="hidden flex-col justify-between bg-tint p-6 sm:flex">
            <Cookie className="size-10 text-primary" />
            <div>
              <p className="font-display text-lg font-bold text-primary">
                Your choices.
                <br />
                Your journey.
              </p>
              <LockKeyhole className="mt-4 size-5 text-primary" />
            </div>
          </aside>
          <div className="p-5 sm:p-7">
            <DialogHeader>
              <Logo />
              <DialogTitle className="mt-3 text-xl">Privacy &amp; Compliance</DialogTitle>
              <DialogDescription className="mt-1">
                Choose what stays on this device.
              </DialogDescription>
            </DialogHeader>
            <div
              role="tablist"
              aria-label="Cookies and policies"
              className="my-5 flex flex-wrap gap-1 border-b pb-2"
            >
              {["Cookies", "Terms & Conditions", "Privacy & Refund Policy"].map((t) => (
                <Button
                  role="tab"
                  aria-selected={tab === t}
                  key={t}
                  size="sm"
                  variant={tab === t ? "secondary" : "ghost"}
                  onClick={() => setTab(t)}
                  className="h-auto whitespace-normal px-2 py-2 text-xs"
                >
                  {t}
                </Button>
              ))}
            </div>
            <div className="min-h-48 max-h-64 overflow-y-auto pr-1">
              {tab === "Cookies" ? (
                <div className="space-y-6">
                  <Row
                    label="Essential Cookies"
                    hint="Required for sign-in and saved choices"
                    checked
                    disabled
                  />
                  <Row
                    label="Telemetry & Route Caching"
                    hint="Optional device caching preference"
                    checked={telemetry}
                    onChange={setTelemetry}
                  />
                  <Row
                    label="Analytics"
                    hint="Optional usage measurement preference"
                    checked={analytics}
                    onChange={setAnalytics}
                  />
                </div>
              ) : (
                <Clauses items={tab === "Terms & Conditions" ? terms : privacy} />
              )}
            </div>
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <Button variant="outline" onClick={() => save(false)} className="px-2 text-xs">
                Reject Non-Essential
              </Button>
              <Button onClick={() => save(true)} className="px-2 text-xs">
                Accept & Continue
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
function Row({
  label,
  hint,
  checked,
  disabled = false,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  disabled?: boolean;
  onChange?: (v: boolean) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        <span className="mt-1 block text-xs leading-5 text-muted-foreground">{hint}</span>
      </span>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={(v) => onChange?.(v)}
        aria-label={label}
      />
    </label>
  );
}
