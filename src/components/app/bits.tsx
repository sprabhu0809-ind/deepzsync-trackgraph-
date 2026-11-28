import { Link, useRouter } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function TrackGraphMark({ className = "size-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path
        d="M12 31l3-3.5c6.5 1.3 13.4-2.5 14.6-10.2.8-5-0.4-8.8-1.6-11-5 1.7-11.2 5.2-13.8 11.8-1.3 3.4-.8 6.8.9 9.3L12 31z"
        fill="#ECFDF5"
      />
      <path
        d="M18 25a4 4 0 0 1 4 4"
        fill="none"
        stroke="#047857"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18 21.5a7.5 7.5 0 0 1 7.5 7.5"
        fill="none"
        stroke="#10B981"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M18 18a11 11 0 0 1 11 11"
        fill="none"
        stroke="#047857"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="17" cy="26.8" r="2.6" fill="#10B981" stroke="#FFFFFF" strokeWidth="1" />
    </svg>
  );
}

export function Logo({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/trackgraph-logo.jpg"
        alt="TrackGraph logo"
        className={cn(
          "size-10 shrink-0 rounded-xl border bg-white object-cover shadow-xs",
          inverted ? "border-white/30" : "border-[#E2E8F0]",
        )}
      />
      {!compact && (
        <div className="leading-tight">
          <p
            className={cn(
              "font-display text-sm font-extrabold tracking-tight",
              inverted ? "text-primary-foreground" : "text-[#0F172A]",
            )}
          >
            TrackGraph
          </p>
          <p
            className={cn(
              "font-display text-[10px] font-bold uppercase tracking-wider",
              inverted ? "text-primary-foreground/85" : "text-[#047857]",
            )}
          >
            Unique ID &amp; NFC Tracking
          </p>
        </div>
      )}
    </div>
  );
}

const pillTone: Record<string, string> = {
  Loading: "bg-secondary text-secondary-foreground",
  "In Transit": "bg-brand-accent/20 text-primary",
  "At Checkpoint": "bg-tint text-primary",
  Delivered: "bg-primary text-primary-foreground",
};
export function StatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        pillTone[status] ?? "bg-tint text-primary",
        className,
      )}
    >
      {status}
    </span>
  );
}

export function PageHeader({
  title,
  crumbs,
  back = true,
  actions,
}: {
  title: string;
  crumbs?: { label: string; to?: string }[];
  back?: boolean;
  actions?: ReactNode;
}) {
  const router = useRouter();
  return (
    <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <div className="min-w-0">
        {crumbs && (
          <nav
            aria-label="Breadcrumb"
            className="mb-1 flex flex-wrap items-center gap-1 text-xs text-muted-foreground"
          >
            {crumbs.map((c, i) => (
              <span key={c.label} className="flex items-center gap-1">
                {i > 0 && <ChevronRight className="size-3" />}
                {c.to ? (
                  <Link to={c.to} className="hover:text-primary">
                    {c.label}
                  </Link>
                ) : (
                  <span className="text-foreground">{c.label}</span>
                )}
              </span>
            ))}
          </nav>
        )}
        <div className="flex items-center gap-2">
          {back && (
            <button
              onClick={() => router.history.back()}
              className="inline-flex shrink-0 items-center gap-0.5 rounded-lg px-2 py-1 text-sm font-medium text-primary hover:bg-tint"
              aria-label="Back"
            >
              <ChevronLeft className="size-4" /> Back
            </button>
          )}
          <h1 className="truncate text-xl font-bold lg:text-2xl">{title}</h1>
        </div>
      </div>
      {actions}
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed bg-card py-12 text-center">
      <SearchX className="size-8 text-muted-foreground" />
      <p className="mt-3 font-semibold">{title}</p>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("rounded-2xl border bg-card p-5 shadow-xs", className)}>{children}</div>
  );
}

export function Progress({ value, danger = false }: { value: number; danger?: boolean }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div
        className={cn(
          "h-full rounded-full transition-all duration-700",
          danger ? "bg-destructive" : "bg-brand-accent",
        )}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
    </div>
  );
}

export function Gauge({
  value,
  max,
  min = 0,
  label,
  unit,
  ok,
}: {
  value: number;
  max: number;
  min?: number;
  label: string;
  unit: string;
  ok: boolean;
}) {
  const r = 42;
  const C = 2 * Math.PI * r;
  const arc = C * 0.75;
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 100 100"
        className="size-28"
        role="img"
        aria-label={`${label} ${value}${unit}`}
      >
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className="stroke-muted"
          strokeDasharray={`${arc} ${C}`}
          transform="rotate(135 50 50)"
        />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          className={cn(
            "transition-all duration-700",
            ok ? "stroke-brand-accent" : "stroke-destructive",
          )}
          strokeDasharray={`${arc * pct} ${C}`}
          transform="rotate(135 50 50)"
        />
        <text
          x="50"
          y="54"
          textAnchor="middle"
          className="fill-foreground font-display text-[17px] font-bold"
        >
          {value}
          {unit}
        </text>
      </svg>
      <p className="-mt-3 text-sm font-semibold">{label}</p>
    </div>
  );
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className="flex animate-pulse items-center gap-3 rounded-2xl border bg-card p-4"
        >
          <div className="size-12 rounded-xl bg-muted" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-1/2 rounded bg-muted" />
            <div className="h-3 w-1/3 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}

import { useEffect, useState } from "react";
/** Short skeleton on first paint of list pages so data swaps in without a jump. */
export function useBriefLoading(ms = 350) {
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), ms);
    return () => clearTimeout(t);
  }, [ms]);
  return loading;
}
