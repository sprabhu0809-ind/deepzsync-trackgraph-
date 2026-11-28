import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import * as auth from "@/services/authService";
import { useApp } from "./store";
import { Logo } from "./bits";

const schema = z
  .object({
    name: z.string().trim().min(2, "Enter your full name"),
    email: z.string().trim().email("Enter a valid email"),
    phone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s]{10,15}$/, "Enter a valid phone number"),
    password: z.string().min(6, "At least 6 characters"),
    confirm: z.string(),
    role: z.enum(["Buyer / Distributor", "Logistics Partner", "QA/QC Inspector"]),
    agreed: z.literal(true, { message: "Please agree to the terms" }),
  })
  .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords don't match" });
export function Gateway({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { openModal } = useApp();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [f, setF] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirm: "",
    role: "Buyer / Distributor",
    agreed: false,
  });
  const [identifier, setIdentifier] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [forgot, setForgot] = useState(false);
  const set = (key: keyof typeof f, value: string | boolean) =>
    setF((p) => ({ ...p, [key]: value }));
  const [busy, setBusy] = useState(false);
  const google = async () => {
    setErrors({});
    setBusy(true);
    const r = await auth.loginWithGoogle(f.role);
    setBusy(false);
    if (!r.ok) {
      setErrors({ form: r.error });
      return;
    }
    toast.success(`Welcome, ${r.user.name}`);
    onClose();
  };
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    if (tab === "login") {
      if (!identifier.trim() || !f.password) {
        setErrors({ form: "Enter your email and password." });
        return;
      }
      setBusy(true);
      const r = await auth.login(identifier.trim(), f.password);
      setBusy(false);
      if (!r.ok) {
        setErrors({ form: r.error });
        return;
      }
      toast.success(`Welcome back, ${r.user.name}`);
      onClose();
      return;
    }

    const trimmed = {
      ...f,
      name: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone.trim(),
    };
    if (trimmed.password !== trimmed.confirm) {
      setErrors({ confirm: "Passwords don't match", form: "Passwords do not match." });
      return;
    }

    const parsed = schema.safeParse(trimmed);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      parsed.error.issues.forEach((i) => {
        next[String(i.path[0])] = i.message;
      });
      setErrors(next);
      return;
    }
    setBusy(true);
    const r = await auth.signup({ ...parsed.data, hub: "Chennai Hub" });
    setBusy(false);
    if (!r.ok) {
      console.error("Registration failed:", r.code ?? "unknown", r.error);
      setErrors({ form: r.error });
      return;
    }
    toast.success(`Account created. Welcome, ${r.user.name}`);
    onClose();
  };
  const field = (key: "name" | "email" | "phone", label: string, type = "text") => (
    <div>
      <Label htmlFor={`auth-${key}`}>{label}</Label>
      <Input
        id={`auth-${key}`}
        type={type}
        value={f[key]}
        onChange={(e) => set(key, e.target.value)}
        className="mt-1.5"
        autoComplete={key === "name" ? "name" : key === "phone" ? "tel" : "email"}
      />
      {errors[key] && <p className="mt-1 text-xs text-destructive">{errors[key]}</p>}
    </div>
  );
  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!v) onClose();
        }}
      >
        <DialogContent className="auth-popup max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-[20px] border-t-4 border-t-primary p-6">
          <Logo />
          <DialogHeader>
            <DialogTitle className="mt-2 text-2xl">Welcome to TrackGraph</DialogTitle>
            <DialogDescription>
              Unique ID and NFC food tracking — Pan-India QA/QC Traceability.
            </DialogDescription>
          </DialogHeader>
          <div
            role="tablist"
            aria-label="Account access"
            className="grid grid-cols-2 rounded-lg bg-muted p-1"
          >
            {(["login", "register"] as const).map((t) => (
              <Button
                key={t}
                role="tab"
                aria-selected={t === tab}
                variant={t === tab ? "secondary" : "ghost"}
                onClick={() => {
                  setTab(t);
                  setErrors({});
                }}
              >
                {t === "login" ? "Login" : "Register"}
              </Button>
            ))}
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={busy}
            onClick={() => void google()}
          >
            <GoogleMark />
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            or use email
            <span className="h-px flex-1 bg-border" />
          </div>
          <form onSubmit={(e) => void submit(e)} noValidate className="space-y-3">
            {tab === "login" ? (
              <div>
                <Label htmlFor="auth-identifier">Email</Label>
                <Input
                  id="auth-identifier"
                  value={identifier}
                  type="email"
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="email"
                  placeholder="you@company.in"
                  className="mt-1.5"
                />
              </div>
            ) : (
              <>
                {field("name", "Full Name")}
                {field("email", "Email", "email")}
                {field("phone", "Phone Number", "tel")}
              </>
            )}
            <div>
              <Label htmlFor="auth-password">Password</Label>
              <PasswordInput
                id="auth-password"
                value={f.password}
                onChange={(v) => set("password", v)}
              />
              {errors["password"] && (
                <p className="text-xs text-destructive">{errors["password"]}</p>
              )}
            </div>
            {tab === "register" ? (
              <>
                <div>
                  <Label htmlFor="auth-confirm">Confirm Password</Label>
                  <PasswordInput
                    id="auth-confirm"
                    value={f.confirm}
                    onChange={(v) => set("confirm", v)}
                  />
                  {errors["confirm"] && (
                    <p className="text-xs text-destructive">{errors["confirm"]}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="auth-role">Role</Label>
                  <select
                    id="auth-role"
                    className="mt-1.5 h-10 w-full rounded-md border bg-card px-3 text-sm"
                    value={f.role}
                    onChange={(e) => set("role", e.target.value)}
                  >
                    {auth.ROLES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-start gap-2 text-sm">
                  <Checkbox
                    id="auth-agree"
                    checked={f.agreed}
                    onCheckedChange={(v) => set("agreed", v === true)}
                    aria-label="Agree to Terms & Conditions"
                  />
                  <Label htmlFor="auth-agree" className="inline leading-5">
                    I agree to the{" "}
                    <Button
                      type="button"
                      variant="link"
                      className="h-auto p-0"
                      onClick={() => openModal("terms")}
                    >
                      Terms & Conditions
                    </Button>
                  </Label>
                </div>
                {errors["agreed"] && <p className="text-xs text-destructive">{errors["agreed"]}</p>}
              </>
            ) : (
              <div className="text-right">
                <Button
                  type="button"
                  variant="link"
                  className="h-auto p-0"
                  onClick={() => setForgot(true)}
                >
                  Forgot Password?
                </Button>
              </div>
            )}
            {errors["form"] && (
              <p role="alert" className="text-sm text-destructive">
                {errors["form"]}
              </p>
            )}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? "Please wait…" : tab === "login" ? "Login" : "Create Account"}
            </Button>
          </form>
          <div className="flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
            <ShieldCheck className="size-4 text-primary" />
            Secured by Firebase Authentication
          </div>
        </DialogContent>
      </Dialog>
      <ForgotDialog open={forgot} onClose={() => setForgot(false)} />
    </>
  );
}
function PasswordInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (s: string) => void;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative mt-1.5">
      <Input
        id={id}
        type={show ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pr-11"
        autoComplete="new-password"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title={show ? "Hide password" : "Show password"}
        aria-label={show ? "Hide password" : "Show password"}
        onClick={() => setShow((v) => !v)}
        className="absolute right-0 top-0 size-10"
      >
        {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </Button>
    </div>
  );
}
function ForgotDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState("");
  const [result, setResult] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="w-[calc(100%-2rem)] rounded-[20px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="size-5 text-primary" />
            Password recovery
          </DialogTitle>
          <DialogDescription>
            Enter your account email and we'll send you a link to set a new password.
          </DialogDescription>
        </DialogHeader>
        <Input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-label="Recovery email"
          placeholder="you@company.in"
        />
        <Button
          onClick={async () => {
            const r = await auth.requestPasswordReset(email);
            setResult(
              r.ok ? "Reset link sent. Check your inbox (and spam folder)." : (r.error ?? ""),
            );
          }}
        >
          Send reset link
        </Button>
        {result && (
          <p role="status" className="text-sm text-muted-foreground">
            {result}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path
        fill="#4285F4"
        d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z"
      />
      <path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z"
      />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8z" />
      <path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z"
      />
    </svg>
  );
}
