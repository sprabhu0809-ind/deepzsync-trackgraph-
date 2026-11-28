import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { pageHead } from "@/components/app/seo";
import { fmtTime, useApp } from "@/components/app/store";
import { Input } from "@/components/ui/input";
import * as db from "@/services/dbService";
export const Route = createFileRoute("/history")({
  head: () =>
    pageHead(
      "Saved CNF Scan History",
      "Your saved CNF code-card scans, NFC tag reads and phone handoff records.",
    ),
  component: HistoryPage,
});
function HistoryPage() {
  const { user, version } = useApp();
  void version;
  const [q, setQ] = useState("");
  const scans = db
    .savedCnfScans(user?.id ?? null)
    .filter((s) => `${s.code} ${s.method}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-bold">Saved scan history</h1>
      <Input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search saved scans"
        placeholder="Search CNF code or scan method"
      />
      <div className="space-y-3">
        {scans.map((s) => (
          <Link
            key={s.id}
            to="/track/$cnfCode"
            params={{ cnfCode: s.code }}
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4"
          >
            <span>
              <span className="block text-sm font-bold text-primary">{s.code}</span>
              <span className="mt-1 block text-xs text-muted-foreground">{s.method}</span>
            </span>
            <span className="text-xs text-muted-foreground">{fmtTime(s.at)} →</span>
          </Link>
        ))}
        {!scans.length && (
          <p className="py-8 text-center text-muted-foreground">
            No saved scans match.{" "}
            <Link to="/scan" className="text-primary">
              Open scanner
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
