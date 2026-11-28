import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Boxes, MapPin, Search, ShieldCheck, Truck, Wifi } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./bits";
import { useApp } from "./store";
import * as db from "@/services/dbService";
import type { Company } from "@/services/transitSeed";
import produceImg from "@/assets/produce.jpg";
export function CompanyLogo({ company }: { company: Company }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className="size-14 shrink-0 text-primary"
      role="img"
      aria-label={`${company.name} emblem`}
    >
      <rect width="64" height="64" rx="8" className="fill-tint" />
      <path
        d="M32 16v12M32 22c-9 0-12-6-12-10 8 0 12 5 12 10M32 25c8 0 12-5 12-10-8 0-12 5-12 10"
        className="fill-none stroke-primary"
        strokeWidth="2"
      />
      <text x="32" y="48" textAnchor="middle" className="fill-primary text-[15px] font-bold">
        {company.initials}
      </text>
    </svg>
  );
}
export function CompanyDirectory({
  home = false,
  initialQuery = "",
}: {
  home?: boolean;
  initialQuery?: string;
}) {
  const { user, openModal, hub, version } = useApp();
  void version;
  const navigate = useNavigate();
  const [q, setQ] = useState(initialQuery);
  const [city, setCity] = useState("All origins");
  const [category, setCategory] = useState("All produce");
  useEffect(() => {
    setQ(initialQuery);
  }, [initialQuery]);
  const companies = db.listCompanies();
  const filtered = companies.filter(
    (c) =>
      (hub === "All Hubs" || c.destination === hub || `${c.destination} Hub` === hub) &&
      (city === "All origins" || c.city === city) &&
      (category === "All produce" || c.category === category) &&
      `${c.name} ${c.city} ${c.products.join(" ")} ${c.address}`
        .toLowerCase()
        .includes(q.trim().toLowerCase()),
  );
  return (
    <div className="space-y-7">
      {home ? (
        <>
          <section className="relative -mx-4 overflow-hidden bg-primary sm:-mx-6 lg:-mx-9">
            <img
              src={produceImg}
              alt="Fresh vegetables prepared for wholesale dispatch"
              className="h-60 w-full object-cover sm:h-72"
            />
            <div className="absolute inset-0 bg-primary/75" />
            <div className="absolute inset-0 flex flex-col justify-center px-5 text-primary-foreground sm:px-8 lg:px-10">
              <p className="mb-3 text-xs font-semibold uppercase tracking-widest">
                20 origins. One connected supply chain.
              </p>
              <h1 className="max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">
                TrackGraph
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-6 text-primary-foreground/90">
                Unique ID and NFC food tracking — Pan-India Food Safety &amp; QA/QC Supply Chain
                Traceability.
                <br className="hidden sm:block" />
                Every crate verified from origin hub into Tamil Nadu.
              </p>
              <Button asChild variant="secondary" className="mt-5 w-fit">
                <Link to="/scan">
                  <Wifi className="size-4" />
                  Scan a shipment
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          </section>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: MapPin, value: "20", label: "Origin cities" },
              { icon: Truck, value: "20", label: "Active corridors" },
              { icon: Boxes, value: "6", label: "Tamil Nadu hubs" },
              { icon: ShieldCheck, value: "96%", label: "Sample QA/QC score" },
            ].map((k) => (
              <div
                key={k.label}
                className="flex items-center gap-3 border-b-2 border-primary/15 py-3"
              >
                <k.icon className="size-6 shrink-0 text-primary" />
                <div>
                  <p className="text-xl font-bold">{k.value}</p>
                  <p className="text-[11px] text-muted-foreground">{k.label}</p>
                </div>
              </div>
            ))}
          </section>
        </>
      ) : (
        <header>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Pan-India directory
          </p>
          <h1 className="mt-2 text-3xl font-bold">Companies & food hubs</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Regional produce origins connected to Tamil Nadu markets.
          </p>
        </header>
      )}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {home ? "Fresh from across India" : "Explore all origins"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Sample operators at real market locations · Fleet, batches and journeys are simulated.
            </p>
          </div>
          <span className="text-xs font-medium text-primary">
            {filtered.length} of 20 companies
          </span>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <label className="flex items-center gap-2 rounded-md border bg-card px-3">
            <Search className="size-4 text-muted-foreground" />
            <input
              className="h-11 min-w-0 w-full bg-transparent text-sm outline-hidden"
              placeholder="Search company or produce"
              aria-label="Search companies"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
          <select
            aria-label="Origin City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-11 rounded-md border bg-card px-3 text-sm"
          >
            {["All origins", ...companies.map((c) => c.city)].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            aria-label="Produce Category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="h-11 rounded-md border bg-card px-3 text-sm"
          >
            {["All produce", ...new Set(companies.map((c) => c.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
        {filtered.length ? (
          <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filtered.map((c) => (
              <li
                key={c.id}
                className="flex min-w-0 flex-col rounded-lg border bg-card p-5 transition-shadow hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <CompanyLogo company={c} />
                  <div className="min-w-0">
                    <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                      {c.city} · {c.category}
                    </p>
                    <h3 className="text-base font-bold leading-6">{c.name}</h3>
                  </div>
                </div>
                <div className="mt-4 border-y py-3 text-xs leading-5">
                  <p className="flex items-start gap-1.5">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    {c.address}, {c.state}
                  </p>
                  <p className="mt-1 pl-5 font-semibold text-primary">
                    → {c.destination}, Tamil Nadu
                  </p>
                </div>
                <p className="mt-3 text-xs leading-5 text-muted-foreground">{c.about}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {c.products.map((p) => (
                    <span
                      key={p}
                      className="rounded-full bg-tint px-2 py-1 text-[10px] font-medium text-primary"
                    >
                      {p}
                    </span>
                  ))}
                </div>
                {db.getMarketSource(c.id) && (
                  <a
                    href={db.getMarketSource(c.id)?.url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 text-[10px] font-semibold text-primary underline"
                  >
                    Original market reference ↗
                  </a>
                )}
                <div className="mt-4 flex items-start gap-2 border-l-2 border-brand-accent pl-3">
                  <Boxes className="mt-0.5 size-4 shrink-0 text-primary" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-medium uppercase text-muted-foreground">
                      Current fine batch · Pack Code ID
                    </p>
                    <p className="mt-1 text-xs font-semibold">
                      Grade-A {c.catalog[0]?.name} · {c.cnfCode}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      <span className="rounded bg-tint px-1.5 py-0.5 text-[10px] font-bold text-primary">
                        QA {c.catalog[0]?.score ?? 95}/100
                      </span>
                      <span className="rounded bg-tint px-1.5 py-0.5 text-[10px] font-bold text-primary">
                        QC PASSED — SAFE
                      </span>
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  className="mt-5 h-auto w-full justify-between whitespace-normal px-3 py-3 text-left text-xs font-semibold"
                  onClick={() => {
                    if (!user) {
                      openModal("signin");
                      return;
                    }
                    navigate({ to: "/company/$id", params: { id: c.id } });
                  }}
                >
                  View Lorry Details, Contacts & Full Operations
                  <ArrowRight className="size-4 shrink-0" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-5">
            <EmptyState title="No companies match your filters" />
            <Button
              variant="link"
              onClick={() => {
                setQ("");
                setCity("All origins");
                setCategory("All produce");
              }}
            >
              Clear filters
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}
