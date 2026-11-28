import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AlertTriangle, CheckCircle2, Lock, PackagePlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Card, PageHeader } from "@/components/app/bits";
import { pageHead } from "@/components/app/seo";
import { useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import * as db from "@/services/dbService";
import { checkLoadCompatibility } from "@/utils/darkGapDetector";

export const Route = createFileRoute("/dispatch")({
  head: () => pageHead("New Dispatch", "Create a produce shipment and generate its QA/QC ID."),
  component: DispatchPage,
});

const PRODUCE = [
  "Tomatoes (Grade A)",
  "Onions",
  "Bananas",
  "Mangoes",
  "Leafy Greens",
  "Carrots",
  "Fresh Milk",
  "Paneer",
  "Frozen Peas",
  "Rice",
  "Coconuts",
  "Exotic Vegetables",
];
const schema = z
  .object({
    partnerId: z.string().min(1, "Select a partner"),
    produce: z.string().min(1, "Select produce"),
    weightKg: z.coerce
      .number({ message: "Enter quantity" })
      .int("Whole kg only")
      .min(10, "Minimum 10 kg")
      .max(30000, "Maximum 30,000 kg"),
    vehicleId: z.string().min(1, "Assign a vehicle"),
    origin: z.string().trim().min(2, "Enter origin").max(60),
    via1: z.string().trim().max(60),
    via2: z.string().trim().max(60),
    destination: z.string().trim().min(2, "Enter destination").max(60),
  })
  .refine((d) => d.origin.toLowerCase() !== d.destination.toLowerCase(), {
    path: ["destination"],
    message: "Destination must differ from origin",
  });

const sel =
  "mt-1 h-10 w-full rounded-md border border-input bg-card px-3 text-sm outline-hidden focus-visible:ring-2 focus-visible:ring-ring";

function DispatchPage() {
  const { user, requireAccount, version } = useApp();
  void version;
  const navigate = useNavigate();
  const [f, setF] = useState({
    partnerId: "",
    produce: "",
    weightKg: "",
    vehicleId: "",
    origin: "",
    via1: "",
    via2: "",
    destination: "",
  });
  const [coLoad, setCoLoad] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof f, v: string) => setF((p) => ({ ...p, [k]: v }));
  const loadCheck = checkLoadCompatibility([f.produce, ...coLoad]);
  const toggleCoLoad = (item: string) =>
    setCoLoad((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  const partners = db.listPartners();
  const partner = db.getPartner(f.partnerId);
  const vehicles = db.listVehicles().filter((v) => !partner || v.hub === partner.hub);

  const pickVehicle = (id: string) => {
    set("vehicleId", id);
    const v = db.getVehicle(id);
    if (v && !f.origin)
      setF((p) => ({
        ...p,
        vehicleId: id,
        origin: v.route[0] ?? "",
        via1: v.route[1] ?? "",
        via2: v.route[2] ?? "",
        destination: v.route[3] ?? "",
      }));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!requireAccount()) return;
    const r = schema.safeParse(f);
    if (!r.success) {
      const errs: Record<string, string> = {};
      r.error.issues.forEach((i) => {
        const k = String(i.path[0]);
        if (!errs[k]) errs[k] = i.message;
      });
      setErrors(errs);
      toast.error("Please fix the highlighted fields");
      return;
    }
    setErrors({});
    const batch = db.createBatch({ ...r.data, by: user?.name ?? "User" });
    toast.success(`${batch.id} generated & dispatched`);
    navigate({ to: "/batch/$qaId", params: { qaId: batch.id } });
  };
  const E = ({ k }: { k: string }) =>
    errors[k] ? <p className="mt-1 text-xs font-medium text-destructive">{errors[k]}</p> : null;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="New Dispatch"
        crumbs={[{ label: "Home", to: "/home" }, { label: "New Dispatch" }]}
      />
      {!user && (
        <div className="mb-4 flex items-center gap-2 rounded-xl bg-tint p-3 text-sm text-primary">
          <Lock className="size-4" />
          Log in to dispatch loads.
        </div>
      )}
      <Card>
        <form onSubmit={submit} className="space-y-5" noValidate>
          <section className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="d-partner">Partner Company</Label>
              <select
                id="d-partner"
                value={f.partnerId}
                onChange={(e) => set("partnerId", e.target.value)}
                className={sel}
              >
                <option value="">Select partner</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.code} — {p.hub}
                  </option>
                ))}
              </select>
              <E k="partnerId" />
            </div>
            <div>
              <Label htmlFor="d-produce">Produce Type</Label>
              <select
                id="d-produce"
                value={f.produce}
                onChange={(e) => set("produce", e.target.value)}
                className={sel}
              >
                <option value="">Select produce</option>
                {PRODUCE.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
              <E k="produce" />
            </div>
            <div>
              <Label htmlFor="d-qty">Quantity (kg)</Label>
              <Input
                id="d-qty"
                type="number"
                inputMode="numeric"
                value={f.weightKg}
                onChange={(e) => set("weightKg", e.target.value)}
                className="mt-1"
                placeholder="1200"
              />
              <E k="weightKg" />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="d-vehicle">Fleet Vehicle</Label>
              <select
                id="d-vehicle"
                value={f.vehicleId}
                onChange={(e) => pickVehicle(e.target.value)}
                className={sel}
              >
                <option value="">Assign vehicle</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.number} — {v.driver} ({v.status})
                  </option>
                ))}
              </select>
              <E k="vehicleId" />
            </div>
          </section>
          <section className="rounded-xl border bg-canvas p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  Cross-Contamination Load Guard
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Select co-loaded produce sharing this vehicle to check ethylene &amp; pathogen
                  compatibility.
                </p>
              </div>
              {loadCheck.safe ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-tint px-2.5 py-1 text-[11px] font-bold text-primary">
                  <CheckCircle2 className="size-3.5" />
                  Load Compatible
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-destructive px-2.5 py-1 text-[11px] font-bold text-white">
                  <AlertTriangle className="size-3.5" />
                  Partition Required
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {PRODUCE.filter((p) => p !== f.produce).map((item) => {
                const active = coLoad.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleCoLoad(item)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "bg-card text-foreground hover:bg-tint"
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
            {!loadCheck.safe && (
              <div className="mt-3 space-y-2" role="alert">
                {loadCheck.issues.map((issue) => (
                  <div
                    key={issue.title}
                    className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                  >
                    <p className="font-bold">{issue.title}</p>
                    <p className="mt-1">{issue.detail}</p>
                    <p className="mt-1 font-semibold">Action: {issue.action}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="d-origin">Origin</Label>
              <Input
                id="d-origin"
                value={f.origin}
                onChange={(e) => set("origin", e.target.value)}
                className="mt-1"
                placeholder="Chennai Warehouse"
              />
              <E k="origin" />
            </div>
            <div>
              <Label htmlFor="d-via1">Stop 1 (Toll Gate)</Label>
              <Input
                id="d-via1"
                value={f.via1}
                onChange={(e) => set("via1", e.target.value)}
                className="mt-1"
                placeholder="Vandalur Toll Gate"
              />
            </div>
            <div>
              <Label htmlFor="d-via2">Stop 2 (Transit Hub)</Label>
              <Input
                id="d-via2"
                value={f.via2}
                onChange={(e) => set("via2", e.target.value)}
                className="mt-1"
                placeholder="Trichy Transit Hub"
              />
            </div>
            <div>
              <Label htmlFor="d-dest">Destination</Label>
              <Input
                id="d-dest"
                value={f.destination}
                onChange={(e) => set("destination", e.target.value)}
                className="mt-1"
                placeholder="Madurai Market"
              />
              <E k="destination" />
            </div>
          </section>
          <Button type="submit" size="lg" className="w-full">
            <PackagePlus className="size-5" />
            Generate QA/QC ID & Dispatch
          </Button>
        </form>
      </Card>
    </div>
  );
}
