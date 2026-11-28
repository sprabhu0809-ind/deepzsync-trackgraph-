import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Bell,
  Home,
  MapPin,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  Wifi,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import * as db from "@/services/dbService";
import { Logo, TrackGraphMark } from "./bits";
import { Gateway } from "./Gateway";
import { CookieDialog, LegalModals } from "./LegalModals";
import { InstallAppButton } from "./pwa";
import { useApp } from "./store";
const NAV = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/companies", label: "Companies", icon: Users },
  { to: "/scan", label: "NFC Tap", icon: Wifi },
  { to: "/live-routes", label: "Live Routes", icon: RouteIcon },
  { to: "/settings", label: "Account", icon: UserRound },
] as const;
export function AppShell({ children }: { children: ReactNode }) {
  const { ready, consent, user, modal, closeModal, openModal } = useApp();
  const [initialLogin, setInitialLogin] = useState(true);
  const path = useRouterState({ select: (s) => s.location.pathname });
  if (!ready)
    return (
      <div className="min-h-screen bg-canvas p-6">
        <Logo />
        <div className="mt-10 h-60 animate-pulse rounded-lg bg-muted" />
      </div>
    );
  const protectedPage =
    /^\/(company|partners)\/[^/]+/.test(path) || path.startsWith("/fleet") || path === "/dispatch";
  return (
    <>
      <Layout>
        {protectedPage && !user ? (
          <div className="flex min-h-96 flex-col items-center justify-center text-center">
            <ShieldCheck className="size-12 text-primary" />
            <h1 className="mt-4 text-2xl font-bold">Company operations</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Log in to view full fleet, contacts and shipment intelligence.
            </p>
            <Button className="mt-5" onClick={() => openModal("signin")}>
              Login / Register
            </Button>
            <Link to="/companies" className="mt-4 text-sm text-primary">
              Back to companies
            </Link>
          </div>
        ) : (
          children
        )}
      </Layout>
      <CookieDialog open={!consent} onDone={() => setInitialLogin(true)} />
      <Gateway
        open={!!consent && !user && (initialLogin || modal === "signin")}
        onClose={() => {
          setInitialLogin(false);
          if (modal === "signin") closeModal();
        }}
      />
      <LegalModals />
    </>
  );
}
function Layout({ children }: { children: ReactNode }) {
  const { user, openModal } = useApp();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const active = (to: string) =>
    path === to ||
    (to === "/companies" && path.startsWith("/company/")) ||
    (to === "/scan" && path.startsWith("/track/"));
  const account = (e: React.MouseEvent) => {
    if (!user) {
      e.preventDefault();
      openModal("signin");
    }
  };
  return (
    <div className="flex min-h-screen bg-canvas">
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-card p-5 lg:flex">
        <Link to="/home">
          <Logo />
        </Link>
        <p className="mt-9 px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          Workspace
        </p>
        <nav className="mt-3 space-y-2" aria-label="Desktop navigation">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={n.to === "/settings" ? account : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold transition-colors",
                active(n.to)
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-tint hover:text-primary",
              )}
            >
              <n.icon className="size-5" />
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t pt-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <ShieldCheck className="size-5" />
            Farm to destination
          </div>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">
            Pan-India origins.
            <br />
            Tamil Nadu connections.
          </p>
          <p className="mt-4 text-[10px] text-muted-foreground">SIMULATED OPERATIONS</p>
        </div>
      </aside>
      <div className="min-w-0 flex-1 pb-24 lg:pb-0">
        <TopHeader />
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-9">{children}</main>
      </div>
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid h-20 grid-cols-5 items-center border-t bg-card px-1 pb-2 lg:hidden"
        aria-label="Main"
      >
        {NAV.map((n) => (
          <Link
            key={n.to}
            to={n.to}
            onClick={n.to === "/settings" ? account : undefined}
            aria-label={n.label}
            className={cn(
              "flex min-w-0 flex-col items-center gap-1 text-center text-[10px] font-semibold",
              active(n.to) ? "text-primary" : "text-muted-foreground",
              n.to === "/scan" && "-mt-6",
            )}
          >
            <span
              className={
                n.to === "/scan"
                  ? "grid size-14 place-items-center rounded-full bg-brand-accent text-primary-foreground ring-4 ring-card"
                  : "grid size-7 place-items-center"
              }
            >
              <n.icon className={n.to === "/scan" ? "size-6" : "size-5"} />
            </span>
            <span>{n.to === "/scan" ? "NFC Tap" : n.label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}
function TopHeader() {
  const { user, openModal, hub, setHub } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [notifications, setNotifications] = useState(false);
  const [focused, setFocused] = useState(false);
  const query = search.trim().toLowerCase();
  const hits = query
    ? db
        .listCompanies()
        .filter((c) =>
          `${c.name} ${c.city} ${c.destination} ${c.cnfCode} ${c.products.join(" ")}`
            .toLowerCase()
            .includes(query),
        )
        .slice(0, 6)
    : [];
  const packHits = query
    ? db
        .listShipments()
        .filter((s) => `${s.code} ${s.legacyCode} ${s.number}`.toLowerCase().includes(query))
        .slice(0, 4)
    : [];
  return (
    <>
      <header className="sticky top-0 z-20 border-b bg-card px-4 py-3 sm:px-6 lg:px-9">
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/home" className="lg:hidden">
            <Logo />
          </Link>
          <div className="hidden items-center gap-2 text-xs font-medium text-muted-foreground lg:flex">
            <MapPin className="size-4 text-primary" />
            Pan-India / Tamil Nadu
          </div>
          <div className="ml-auto flex items-center gap-2">
            <InstallAppButton compact />
            <Button
              variant="ghost"
              size="icon"
              title="Notifications"
              aria-label="Notifications"
              onClick={() => setNotifications(true)}
            >
              <Bell className="size-5" />
            </Button>
            {user ? (
              <Button
                variant="outline"
                onClick={() => navigate({ to: "/settings" })}
                className="max-w-40 truncate"
              >
                <UserRound className="size-4" />
                <span className="truncate">{user.name.split(" ")[0]}</span>
              </Button>
            ) : (
              <Button onClick={() => openModal("signin")} size="sm">
                Login / Register
              </Button>
            )}
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <div className="relative min-w-0 flex-1">
            <label className="flex h-11 items-center gap-2 rounded-xl border bg-canvas px-2.5 shadow-2xs focus-within:ring-2 focus-within:ring-ring/40">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground">
                <TrackGraphMark className="size-4" />
                <span className="hidden sm:inline">TrackGraph</span>
              </span>
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                value={search}
                onFocus={() => setFocused(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setFocused(true);
                }}
                placeholder="Search 20 hubs, companies, produce, or PKG-QAQC-8092…"
                aria-label="Global search"
                className="min-w-0 flex-1 bg-transparent text-sm outline-hidden"
              />
            </label>
            {focused && search && (
              <div className="absolute inset-x-0 z-40 mt-1 rounded-xl border bg-card p-2 shadow-lg">
                {packHits.map((s) => (
                  <Button
                    key={s.code}
                    variant="ghost"
                    className="h-auto w-full justify-between whitespace-normal py-2.5 text-left text-xs"
                    onClick={() => {
                      setSearch("");
                      setFocused(false);
                      navigate({ to: "/track/$cnfCode", params: { cnfCode: s.code } });
                    }}
                  >
                    <span className="font-bold text-primary">{s.code}</span>
                    <span className="text-muted-foreground">
                      {db.getCompany(s.companyId)?.city} → {db.getCompany(s.companyId)?.destination}
                    </span>
                  </Button>
                ))}
                {hits.length ? (
                  hits.map((c) => (
                    <Button
                      key={c.id}
                      variant="ghost"
                      className="h-auto w-full justify-between whitespace-normal py-2.5 text-left text-xs"
                      onClick={() => {
                        setSearch("");
                        setFocused(false);
                        navigate({ to: "/companies", search: { q: c.city } });
                      }}
                    >
                      <span className="font-semibold">{c.name}</span>
                      <span className="text-muted-foreground">{c.cnfCode}</span>
                    </Button>
                  ))
                ) : packHits.length === 0 ? (
                  <p className="p-2 text-sm text-muted-foreground">No hubs or pack codes found</p>
                ) : null}
                <Button variant="link" size="sm" onClick={() => setFocused(false)}>
                  Close results
                </Button>
              </div>
            )}
          </div>
          <select
            aria-label="Destination hub"
            value={hub}
            onChange={(e) => setHub(e.target.value)}
            className="w-28 rounded-md border bg-card px-2 text-xs sm:w-44"
          >
            {[
              "All Hubs",
              "Chennai Koyambedu",
              "Coimbatore",
              "Madurai",
              "Trichy",
              "Salem",
              "Oddanchatram",
              "Erode",
              "Tirunelveli",
            ].map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </div>
      </header>
      <Sheet open={notifications} onOpenChange={setNotifications}>
        <SheetContent className="overflow-y-auto bg-card">
          <SheetHeader>
            <SheetTitle>Transit notifications</SheetTitle>
          </SheetHeader>
          <div className="space-y-3 p-4">
            {db
              .listShipments()
              .slice(0, 6)
              .map((s) => (
                <Button
                  key={s.code}
                  variant="outline"
                  className="h-auto w-full justify-start whitespace-normal py-3 text-left"
                  onClick={() => {
                    setNotifications(false);
                    navigate({ to: "/track/$cnfCode", params: { cnfCode: s.code } });
                  }}
                >
                  <span>
                    <span className="block font-semibold">
                      {db.getCompany(s.companyId)?.city} → Tamil Nadu
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {s.code} · {s.progress}% complete
                    </span>
                  </span>
                </Button>
              ))}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
