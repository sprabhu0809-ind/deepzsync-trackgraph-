import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
  Warehouse,
} from "lucide-react";
import { CompanyLogo } from "@/components/app/CompanyDirectory";
import { EmptyState } from "@/components/app/bits";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Button } from "@/components/ui/button";
import * as db from "@/services/dbService";
import truckImg from "@/assets/truck.jpg";
export const Route = createFileRoute("/company/$id")({
  head: ({ params }) =>
    pageHead(
      `${params.id} Company Intelligence`,
      "Company product catalog, fine batches, lorry details and CNF/NFC shipment tracking.",
    ),
  component: CompanyPage,
});
function CompanyPage() {
  const { id } = Route.useParams();
  const { user, openModal } = useApp();
  const c = db.getCompany(id);
  if (!c) return <EmptyState title="Company not found" />;
  if (!user) return <Button onClick={() => openModal("signin")}>Login / Register</Button>;
  const s = db.getShipment(c.cnfCode);
  return (
    <div className="space-y-8">
      <Link to="/companies" className="text-sm text-primary">
        ← All companies
      </Link>
      <header className="flex items-start gap-4">
        <CompanyLogo company={c} />
        <div>
          <p className="text-xs font-semibold text-primary">
            {c.city} → {c.destination}, Tamil Nadu
          </p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{c.name}</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            Sample operator & operational records · Real origin market
          </p>
        </div>
      </header>
      <section className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="text-xl font-bold">From origin to opportunity</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            {c.about} Produce is consolidated at the origin loading dock, graded into food-safe
            packaging, inspected before dispatch and transported in sealed temperature-controlled
            lorries. Checkpoint scans preserve a complete chain of custody.
          </p>
          <p className="mt-4 flex items-start gap-2 text-sm">
            <MapPin className="size-4 shrink-0 text-primary" />
            {c.address}, {c.city}, {c.state}
          </p>
          <div className="mt-5 grid grid-cols-3 gap-3 border-y py-4">
            {[
              [Warehouse, `${c.capacity} MT`, "Hub capacity"],
              [Truck, `${c.dailyTonnes} MT`, "Daily dispatch"],
              [ShieldCheck, "96%", "Sample QA/QC"],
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
          <p className="mt-3 text-xs text-muted-foreground">{c.certification}</p>
        </div>
        <img
          src={truckImg}
          alt="Refrigerated produce lorry"
          className="h-64 w-full rounded-lg object-cover"
        />
      </section>
      <section>
        <h2 className="text-xl font-bold">Product catalog & fine batches</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {c.catalog.map((p) => (
            <article key={p.batch} className="rounded-lg border bg-card p-5">
              <Boxes className="size-5 text-primary" />
              <h3 className="mt-3 font-bold">{p.name}</h3>
              <p className="mt-1 text-xs text-primary">
                Batch #{p.batch} · {p.grade}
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
                  <dt className="text-muted-foreground">QA/QC score</dt>
                  <dd className="font-bold text-primary">{p.score}/100</dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>
      {s && (
        <section>
          <h2 className="text-xl font-bold">Assigned lorry</h2>
          <div className="mt-4 grid gap-4 rounded-lg border bg-card p-5 sm:grid-cols-2">
            <div>
              <p className="text-xl font-bold">{s.number}</p>
              <p className="mt-1 text-sm text-muted-foreground">{s.type}</p>
              <p className="mt-3 text-sm">Driver: {s.driver}</p>
              <p className="mt-1 text-sm">Current load: {s.weightKg.toLocaleString("en-IN")} kg</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">Active QA/QC Pack Code ID</p>
              <p className="mt-1 break-all font-bold text-primary">{s.code}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  QA {s.qaScore}/100
                </span>
                <span className="rounded-full bg-tint px-2.5 py-0.5 text-[11px] font-bold text-primary">
                  {s.qcStatus}
                </span>
              </div>
              <Button asChild className="mt-4 h-auto whitespace-normal py-3">
                <Link to="/track/$cnfCode" params={{ cnfCode: s.code }}>
                  Track via NFC / QA-QC Code
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      )}
      {db.getMarketSource(c.id) && (
        <section className="border-y py-5">
          <h2 className="text-xl font-bold">Original market information</h2>
          <p className="mt-3 font-semibold">{db.getMarketSource(c.id)?.name}</p>
          <p className="mt-2 text-xs leading-6 text-muted-foreground">
            {db.getMarketSource(c.id)?.note}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <a href={db.getMarketSource(c.id)?.url} target="_blank" rel="noreferrer">
                Official market source ↗
              </a>
            </Button>
            {db.getMarketSource(c.id)?.officePhone && (
              <Button asChild variant="outline">
                <a href={`tel:${db.getMarketSource(c.id)?.officePhone}`}>
                  <Phone className="size-4" />
                  Market office
                </a>
              </Button>
            )}
          </div>
        </section>
      )}
      <section>
        <h2 className="text-xl font-bold">Direct contacts</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {[
            ["Hub Manager", c.managerPhone],
            ["Dispatch Desk", c.dispatchPhone],
          ].map(([label, phone]) => (
            <article key={label} className="rounded-lg border bg-card p-5">
              <p className="font-semibold">{label}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {phone ?? "Verified contact not yet supplied"}
              </p>
              <div className="mt-3 flex gap-2">
                {phone ? (
                  <>
                    <Button asChild variant="outline">
                      <a href={`tel:${phone}`}>
                        <Phone className="size-4" />
                        Call
                      </a>
                    </Button>
                    <Button asChild variant="outline">
                      <a
                        href={`https://wa.me/${phone.replace(/\D/g, "")}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        <MessageCircle className="size-4" />
                        WhatsApp
                      </a>
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" disabled>
                      <Phone className="size-4" />
                      Call unavailable
                    </Button>
                    <Button
                      variant="outline"
                      disabled
                      size="icon"
                      aria-label="WhatsApp unavailable"
                    >
                      <MessageCircle className="size-4" />
                    </Button>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
