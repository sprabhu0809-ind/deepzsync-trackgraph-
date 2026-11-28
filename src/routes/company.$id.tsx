import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  History,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Warehouse,
} from "lucide-react";
import { CompanyLogo } from "@/components/CompanyLogo";
import { TruckPhotoCard } from "@/components/TruckPhotoCard";
import { EmptyState } from "@/components/app/bits";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import * as db from "@/services/dbService";

export const Route = createFileRoute("/company/$id")({
  head: ({ params }) =>
    pageHead(
      `${params.id} Company Operations`,
      "Company product catalog, 4–5 vehicle fleet, unique contacts and NFC/QA-QC tracking.",
    ),
  component: CompanyPage,
});

function CompanyPage() {
  const { id } = Route.useParams();
  const { user, openModal } = useApp();
  const c = db.getCompany(id);
  if (!c) return <EmptyState title="Company not found" />;
  if (!user) return <Button onClick={() => openModal("signin")}>Login / Register</Button>;

  return (
    <div className="space-y-8">
      <Link to="/companies" className="text-sm font-semibold text-primary">
        ← All 150 companies
      </Link>

      <header className="flex flex-wrap items-start gap-4">
        <CompanyLogo company={c} size="lg" />
        <div>
          <p className="text-xs font-semibold text-primary">
            {c.city}, {c.state} → {c.destination}, Tamil Nadu
          </p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{c.name}</h1>
          <p className="mt-1 text-xs font-medium text-muted-foreground">{c.certification}</p>
        </div>
      </header>

      <section className="rounded-xl border bg-card p-5">
        <h2 className="text-xl font-bold">Operational Intelligence</h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">
          {c.about} {c.operationalNotes}
        </p>
        <p className="mt-4 flex items-start gap-2 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
          {c.address}, {c.city}, {c.state}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-3 border-t pt-4">
          {[
            [Warehouse, `${c.capacity} MT`, "Cold storage"],
            [Truck, `${c.fleet.length} Reefers`, "Active fleet"],
            [ShieldCheck, `${c.dailyTonnes} MT/day`, "TN dispatch"],
          ].map(([Icon, value, label]) => {
            const I = Icon as typeof Truck;
            return (
              <div key={String(label)}>
                <I className="size-5 text-primary" />
                <p className="mt-2 font-bold">{String(value)}</p>
                <p className="text-[10px] text-muted-foreground">{String(label)}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold">Active Fleet ({c.fleet.length} Unique Vehicles)</h2>
          <span className="rounded-full bg-tint px-3 py-1 text-xs font-bold text-primary">
            1-Tap NFC / QA-QC Tracking
          </span>
        </div>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {c.fleet.map((trk) => (
            <article
              key={trk.id}
              className="flex flex-col rounded-xl border bg-card p-4 shadow-2xs"
            >
              <TruckPhotoCard
                variantIndex={trk.variantIndex}
                truckType={trk.truckType}
                rtoNumber={trk.rtoNumber}
              />
              <div className="mt-4 flex-1 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-foreground">{trk.rtoNumber}</span>
                  <span className="rounded bg-tint px-2 py-0.5 font-bold text-primary">
                    {trk.packCode}
                  </span>
                </div>
                <p className="font-medium text-muted-foreground">{trk.truckType}</p>
                <p>
                  Driver: <strong>{trk.driverName}</strong> ({trk.driverPhone})
                </p>
                <p>
                  Load: <strong>{trk.weightKg.toLocaleString("en-IN")} kg</strong> · Cabin{" "}
                  <strong>{trk.cabinTempC}°C</strong>
                </p>
                <p className="text-primary font-semibold">
                  {trk.highway} · {trk.progress}% → {trk.destinationHub}
                </p>
              </div>
              <Button asChild className="mt-4 w-full">
                <Link to="/track/$cnfCode" params={{ cnfCode: trk.packCode }}>
                  Track via NFC / QA-QC Code
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Product Catalog &amp; Fine Batches</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {c.catalog.map((p) => (
            <article key={p.batch} className="rounded-xl border bg-card p-5">
              <Boxes className="size-5 text-primary" />
              <h3 className="mt-3 font-bold">{p.name}</h3>
              <p className="mt-1 text-xs text-primary">
                Batch #{p.batch} · {p.grade} · {p.safeWindow}
              </p>
              <dl className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Packaging</dt>
                  <dd className="text-right">{p.packaging}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Harvested</dt>
                  <dd>{fmtTime(p.harvestedAt)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">QA Score</dt>
                  <dd className="font-bold text-primary">{p.score}/100</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Historical Shipment Log</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {c.historyLog.map((h) => (
            <div key={h.id} className="rounded-xl border bg-card p-4 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 font-bold text-primary">
                  <History className="size-3.5" />
                  {h.packCode}
                </span>
                <span className="rounded bg-tint px-2 py-0.5 text-[10px] font-bold text-primary">
                  QA {h.qaScore}%
                </span>
              </div>
              <p className="mt-2 font-semibold">{h.destination}, Tamil Nadu</p>
              <p className="mt-1 text-muted-foreground">
                {h.weightKg.toLocaleString("en-IN")} kg · {fmtTime(h.date)}
              </p>
              <p className="mt-1 font-medium text-primary">{h.status}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">Direct Hub Contacts</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {(
            [
              ["Hub Manager", c.hubManagerPhone],
              ["Dispatch Desk", c.dispatchDeskPhone],
              ["WhatsApp Operations", c.whatsappNumber],
            ] as const
          ).map(([label, phone]) => (
            <article key={label} className="rounded-xl border bg-card p-5">
              <p className="font-semibold">{label}</p>
              <p className="mt-2 text-sm text-muted-foreground">{phone}</p>
              <div className="mt-3 flex gap-2">
                <Button asChild variant="outline" size="sm">
                  <a href={`tel:${phone}`}>
                    <Phone className="size-4" />
                    Call
                  </a>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <a
                    href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="size-4" />
                    WhatsApp
                  </a>
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
