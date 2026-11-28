import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Boxes,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Search,
  ShieldCheck,
  Truck,
  Wifi,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { CompanyLogo } from "@/components/CompanyLogo";
import { Button } from "@/components/ui/button";
import { EmptyState } from "./bits";
import { useApp } from "./store";
import * as db from "@/services/dbService";
import produceImg from "@/assets/produce.jpg";

export { CompanyLogo };

const PAGE_SIZE = 15;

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
  const [originState, setOriginState] = useState("All states");
  const [tnDest, setTnDest] = useState("All TN hubs");
  const [category, setCategory] = useState("All produce");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setQ(initialQuery);
    setPage(1);
  }, [initialQuery]);

  const companies = db.listCompanies();

  const states = useMemo(
    () => ["All states", ...Array.from(new Set(companies.map((c) => c.state))).sort()],
    [companies],
  );
  const tnHubs = useMemo(
    () => ["All TN hubs", ...Array.from(new Set(companies.map((c) => c.destination))).sort()],
    [companies],
  );
  const categories = useMemo(
    () => ["All produce", ...Array.from(new Set(companies.map((c) => c.category))).sort()],
    [companies],
  );

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return companies.filter((c) => {
      if (hub !== "All Hubs" && c.destination !== hub && `${c.destination} Hub` !== hub) {
        return false;
      }
      if (originState !== "All states" && c.state !== originState) return false;
      if (tnDest !== "All TN hubs" && c.destination !== tnDest) return false;
      if (category !== "All produce" && c.category !== category) return false;
      if (!query) return true;
      const fleetText = c.fleet.map((t) => `${t.rtoNumber} ${t.packCode}`).join(" ");
      return `${c.name} ${c.city} ${c.state} ${c.products.join(" ")} ${c.address} ${c.cnfCode} ${fleetText}`
        .toLowerCase()
        .includes(query);
    });
  }, [companies, hub, originState, tnDest, category, q]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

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
            <div className="absolute inset-0 bg-primary/78" />
            <div className="absolute inset-0 flex flex-col justify-center px-5 text-primary-foreground sm:px-8 lg:px-10">
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest">
                150 Pan-India Hubs · 675+ Verified Reefers
              </p>
              <h1 className="max-w-xl text-3xl font-extrabold leading-tight sm:text-4xl">
                TrackGraph
              </h1>
              <p className="mt-3 max-w-lg text-sm leading-6 text-primary-foreground/90">
                Unique ID and NFC food tracking — Pan-India Food Safety &amp; QA/QC Supply Chain
                Traceability into Tamil Nadu.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Button asChild variant="secondary">
                  <Link to="/scan">
                    <Wifi className="size-4" />
                    NFC / Live AI Produce Scan
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </section>
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: MapPin, value: String(companies.length), label: "Pan-India Companies" },
              {
                icon: Truck,
                value: String(companies.reduce((n, c) => n + c.fleet.length, 0)),
                label: "Unique Fleet Trucks",
              },
              { icon: Boxes, value: "8", label: "Tamil Nadu Hubs" },
              { icon: ShieldCheck, value: "96%", label: "Avg QA/QC Score" },
            ].map((k) => (
              <div
                key={k.label}
                className="flex items-center gap-3 rounded-xl border bg-card p-3.5 shadow-2xs"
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
          <h1 className="mt-2 text-3xl font-bold">150 Produce Companies &amp; Food Hubs</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            35+ Indian agricultural origins shipping into 8 Tamil Nadu wholesale hubs.
          </p>
        </header>
      )}

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">
              {home ? "Fresh from across India" : "Explore all 150 origins"}
            </h2>
            <p className="mt-1 text-xs leading-5 text-muted-foreground">
              Showing {pageItems.length} of {filtered.length} matching companies (Page {safePage} of{" "}
              {totalPages})
            </p>
          </div>
          <span className="rounded-full bg-tint px-3 py-1 text-xs font-semibold text-primary">
            {filtered.length} of {companies.length} companies
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <label className="flex items-center gap-2 rounded-lg border bg-card px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              className="h-11 min-w-0 w-full bg-transparent text-sm outline-hidden"
              placeholder="Name, city, RTO, or PKG-QAQC"
              aria-label="Search companies"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <select
            aria-label="Origin State"
            value={originState}
            onChange={(e) => {
              setOriginState(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border bg-card px-3 text-sm"
          >
            {states.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <select
            aria-label="Destination TN Hub"
            value={tnDest}
            onChange={(e) => {
              setTnDest(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border bg-card px-3 text-sm"
          >
            {tnHubs.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
          <select
            aria-label="Produce Category"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="h-11 rounded-lg border bg-card px-3 text-sm"
          >
            {categories.map((cat) => (
              <option key={cat}>{cat}</option>
            ))}
          </select>
        </div>

        {pageItems.length ? (
          <>
            <ul className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {pageItems.map((c) => (
                <li
                  key={c.id}
                  className="flex min-w-0 flex-col rounded-xl border bg-card p-5 shadow-2xs transition-shadow hover:shadow-md"
                >
                  <div className="flex items-center gap-3">
                    <CompanyLogo company={c} />
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-widest text-primary">
                        {c.city}, {c.stateCode} · {c.category}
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
                      → {c.destination}, Tamil Nadu · {c.fleet.length} Reefers
                    </p>
                  </div>
                  <p className="mt-3 text-xs leading-5 text-muted-foreground">{c.about}</p>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {c.products.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-tint px-2.5 py-1 text-[10px] font-semibold text-primary"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 flex items-start gap-2 border-l-2 border-brand-accent pl-3">
                    <Boxes className="mt-0.5 size-4 shrink-0 text-primary" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-medium uppercase text-muted-foreground">
                        Primary Batch · Pack Code ID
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
                    View Lorry Details, Contacts &amp; Full Operations
                    <ArrowRight className="size-4 shrink-0" />
                  </Button>
                </li>
              ))}
            </ul>

            {totalPages > 1 && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                <p className="text-xs text-muted-foreground">
                  Page {safePage} of {totalPages} ({filtered.length} companies)
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="size-4" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Next
                    <ChevronRight className="size-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="mt-5">
            <EmptyState title="No companies match your filters" />
            <Button
              variant="link"
              onClick={() => {
                setQ("");
                setOriginState("All states");
                setTnDest("All TN hubs");
                setCategory("All produce");
                setPage(1);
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
