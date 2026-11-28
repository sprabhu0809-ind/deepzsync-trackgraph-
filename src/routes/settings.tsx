import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ChevronRight,
  Cookie,
  FileText,
  History,
  LogOut,
  RotateCcw,
  Scale,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Card, PageHeader } from "@/components/app/bits";
import { InstallAppButton } from "@/components/app/pwa";
import { pageHead } from "@/components/app/seo";
import { useApp } from "@/components/app/store";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import * as auth from "@/services/authService";
import * as db from "@/services/dbService";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead("Settings", "Profile, role, legal policies, privacy preferences and logout."),
  component: SettingsPage,
});

const profileSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || /^\+?[0-9\s]{10,15}$/.test(v), "Enter a valid phone number"),
  hub: z.string().min(1),
});
const sel = "mt-1 h-10 w-full rounded-md border border-input bg-card px-3 text-sm";

function SettingsPage() {
  const { user, openModal } = useApp();
  const [f, setF] = useState({ name: "", phone: "", hub: "" });
  const [err, setErr] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => {
    if (user) setF({ name: user.name, phone: user.phone, hub: user.hub });
  }, [user]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const r = profileSchema.safeParse(f);
    if (!r.success) {
      const o: Record<string, string> = {};
      r.error.issues.forEach((i) => {
        o[String(i.path[0])] = i.message;
      });
      setErr(o);
      return;
    }
    setErr({});
    void auth.updateProfile(r.data);
    toast.success("Profile updated");
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader
        title="Account"
        back={false}
        crumbs={[{ label: "Home", to: "/home" }, { label: "Settings" }]}
      />
      <Card>
        <div className="mb-4 flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-full bg-tint text-primary">
            <UserRound className="size-6" />
          </span>
          <div>
            <p className="font-bold">{user?.name}</p>
            <p className="text-sm text-muted-foreground">
              {user?.role}
              {user?.email ? ` • ${user.email}` : ""}
            </p>
          </div>
        </div>
        {!user ? (
          <div className="rounded-xl bg-tint p-4 text-sm">
            You are not signed in.{" "}
            <button
              className="font-semibold text-primary underline"
              onClick={() => openModal("signin")}
            >
              Login / Register
            </button>{" "}
            to edit your profile.
          </div>
        ) : (
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2" noValidate>
            <div>
              <Label htmlFor="p-name">Name</Label>
              <Input
                id="p-name"
                value={f.name}
                onChange={(e) => setF({ ...f, name: e.target.value })}
                className="mt-1"
              />
              {err["name"] && <p className="mt-1 text-xs text-destructive">{err["name"]}</p>}
            </div>
            <div>
              <Label htmlFor="p-phone">Phone</Label>
              <Input
                id="p-phone"
                value={f.phone}
                onChange={(e) => setF({ ...f, phone: e.target.value })}
                className="mt-1"
              />
              {err["phone"] && <p className="mt-1 text-xs text-destructive">{err["phone"]}</p>}
            </div>
            <div>
              <Label htmlFor="p-hub">Default Hub</Label>
              <select
                id="p-hub"
                value={f.hub}
                onChange={(e) => setF({ ...f, hub: e.target.value })}
                className={sel}
              >
                {db.HUBS.map((h) => (
                  <option key={h}>{h}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="p-role">Role (testing switcher)</Label>
              <select
                id="p-role"
                value={user?.role}
                onChange={(e) => {
                  void auth.updateProfile({ role: e.target.value });
                  toast.success(`Role switched to ${e.target.value}`);
                }}
                className={sel}
              >
                {auth.ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </div>
            <Button type="submit" className="sm:col-span-2">
              Save Profile
            </Button>
          </form>
        )}
      </Card>

      <Card className="flex flex-wrap items-center justify-between gap-3 bg-tint/60">
        <div>
          <p className="text-sm font-bold text-foreground">
            TrackGraph Mobile App (PWA / APK Ready)
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Install directly on Android or iPhone with zero Play Store download.
          </p>
        </div>
        <InstallAppButton />
      </Card>

      <Card className="p-2">
        <Item icon={History} label="Scan History" asLink />
        <Item
          icon={Cookie}
          label="Cookie & Privacy Settings"
          onClick={() => openModal("cookies")}
        />
        <Item icon={FileText} label="Terms & Conditions" onClick={() => openModal("terms")} />
        <Item icon={ShieldCheck} label="Data Privacy Policy" onClick={() => openModal("privacy")} />
        <Item icon={Scale} label="Refund & Claim Policy" onClick={() => openModal("refund")} />
        <Item icon={RotateCcw} label="Reset Demo Data" onClick={() => setConfirmReset(true)} />
        <Item
          icon={LogOut}
          label="Logout"
          danger
          onClick={() => {
            void auth.logout();
            toast.success("Signed out");
          }}
        />
      </Card>

      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent className="bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Reset demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              All dispatches, scans, status changes and alerts return to the original sample data.
              Your account stays signed in.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                db.resetDemo();
                toast.success("Demo data restored");
              }}
            >
              Reset
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Item({
  icon: Icon,
  label,
  onClick,
  danger,
  asLink,
}: {
  icon: typeof History;
  label: string;
  onClick?: () => void;
  danger?: boolean;
  asLink?: boolean;
}) {
  const cls = `flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium hover:bg-tint ${danger ? "text-destructive" : ""}`;
  const inner = (
    <>
      <Icon className="size-5" />
      <span className="flex-1">{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" />
    </>
  );
  return asLink ? (
    <Link to="/history" className={cls}>
      {inner}
    </Link>
  ) : (
    <button onClick={onClick} className={cls}>
      {inner}
    </button>
  );
}
