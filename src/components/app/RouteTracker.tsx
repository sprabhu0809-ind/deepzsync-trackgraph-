import { Check, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import { fmtTime } from "./store";

export function RouteTracker({
  stops,
  current,
  delivered,
}: {
  stops: { name: string; eta?: number; tempC?: number }[];
  current: number;
  delivered: boolean;
}) {
  const labels = [
    "Warehouse Starting Point",
    "Stop 1: Toll Gate",
    "Stop 2: Transit Hub",
    "Final Destination",
  ];
  return (
    <ol className="relative space-y-5">
      {stops.map((s, i) => {
        const done = i < current || (delivered && i === current);
        const here = i === current && !delivered;
        return (
          <li
            key={`${s.name}-${i}`}
            className="relative grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3"
          >
            {i < stops.length - 1 && (
              <span
                className={cn(
                  "absolute left-[15px] top-8 h-[calc(100%-4px)] w-0.5",
                  i < current ? "bg-brand-accent" : "bg-border",
                )}
              />
            )}
            <span
              className={cn(
                "relative z-10 grid size-8 place-items-center rounded-full border-2",
                done
                  ? "border-brand-accent bg-brand-accent text-primary-foreground"
                  : here
                    ? "border-primary bg-card text-primary"
                    : "border-border bg-card text-muted-foreground",
              )}
            >
              {done ? (
                <Check className="size-4" />
              ) : here ? (
                <Truck className="size-4" />
              ) : (
                <span className="text-xs font-bold">{i + 1}</span>
              )}
            </span>
            <span className="min-w-0">
              <span className="block text-xs text-muted-foreground">
                {labels[i] ?? `Stop ${i}`}
              </span>
              <span className="block truncate font-semibold">{s.name}</span>
              {s.eta && (
                <span className="block text-xs text-muted-foreground">
                  {done || here ? "Arrived" : "ETA"} {fmtTime(s.eta)}
                </span>
              )}
            </span>
            {s.tempC !== undefined && (
              <span className="self-center rounded-full bg-tint px-2 py-0.5 text-xs font-semibold text-primary">
                {s.tempC}°C
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** Light-mode route diagram with the vehicle pin at the current stop. */
export function RouteMap({ stops, current }: { stops: string[]; current: number }) {
  const pts = [
    [40, 250],
    [110, 185],
    [200, 120],
    [270, 45],
  ] as const;
  const pin = pts[Math.min(current, 3)] ?? pts[0];
  return (
    <div className="relative h-72 overflow-hidden rounded-xl bg-tint">
      <svg
        viewBox="0 0 300 300"
        className="absolute inset-0 size-full"
        preserveAspectRatio="xMidYMid meet"
        aria-label="Route map"
      >
        <path
          d="M200 0 C 230 70, 250 130, 245 190 S 270 260, 300 300 L 300 0 Z"
          className="fill-card/70"
        />
        <path
          d="M40 250 C 70 220, 90 200, 110 185 S 170 140, 200 120 S 250 70, 270 45"
          className="fill-none stroke-border"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M40 250 C 70 220, 90 200, 110 185 S 170 140, 200 120 S 250 70, 270 45"
          className="fill-none stroke-brand-accent"
          strokeWidth="5"
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={`${(current / 3) * 100} 100`}
        />
        {pts.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r="7"
            strokeWidth="4"
            className={i <= current ? "fill-card stroke-primary" : "fill-card stroke-border"}
          />
        ))}
      </svg>
      <div
        className="absolute flex -translate-x-1/2 -translate-y-full items-center gap-1 rounded-lg bg-primary px-2 py-1 text-[11px] font-semibold text-primary-foreground shadow-sm transition-all duration-700"
        style={{ left: `${(pin[0] / 300) * 100}%`, top: `calc(${(pin[1] / 300) * 100}% - 10px)` }}
      >
        <Truck className="size-3.5" />
        Live
      </div>
      {stops.map((s, i) => {
        const p = pts[i] ?? pts[0];
        return (
          <span
            key={i}
            className="absolute max-w-28 truncate rounded-md bg-card/90 px-1.5 py-0.5 text-[10px] font-medium"
            style={
              i === 3
                ? {
                    right: `calc(${100 - (p[0] / 300) * 100}% + 10px)`,
                    top: `calc(${(p[1] / 300) * 100}% - 8px)`,
                  }
                : {
                    left: `calc(${(p[0] / 300) * 100}% + 10px)`,
                    top: `calc(${(p[1] / 300) * 100}% + 4px)`,
                  }
            }
          >
            {s}
          </span>
        );
      })}
    </div>
  );
}
