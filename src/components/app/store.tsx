import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as auth from "@/services/authService";
import * as db from "@/services/dbService";
import type { User } from "@/services/authService";

export type ModalKey = "terms" | "privacy" | "refund" | "cookies" | "signin" | null;

type AppCtx = {
  ready: boolean;
  version: number;
  user: User | null;
  consent: ReturnType<typeof db.getConsent>;
  hub: string;
  setHub: (h: string) => void;
  modal: ModalKey;
  openModal: (m: Exclude<ModalKey, null>, onAgree?: () => void) => void;
  closeModal: () => void;
  agree: () => void;
  /** true when the user may write; otherwise opens the Sign In Required modal */
  requireAccount: () => boolean;
};

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [version, setVersion] = useState(0);
  const [modal, setModal] = useState<ModalKey>(null);
  const agreeRef = useRef<(() => void) | undefined>(undefined);

  useEffect(() => {
    db.init();
    auth.initAuth();
    setReady(true);
    const bump = () => setVersion((v) => v + 1);
    const u1 = db.subscribe(bump);
    const u2 = auth.subscribe(bump);
    const onStorage = () => bump();
    window.addEventListener("storage", onStorage);
    return () => {
      u1();
      u2();
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  const user = ready ? auth.getCurrentUser() : null;
  const consent = ready ? db.getConsent() : null;
  const hub = ready ? db.getPrefs().hub : "All Hubs";

  const openModal = useCallback((m: Exclude<ModalKey, null>, onAgree?: () => void) => {
    agreeRef.current = onAgree;
    setModal(m);
  }, []);
  const closeModal = useCallback(() => setModal(null), []);
  const agree = useCallback(() => {
    agreeRef.current?.();
    setModal(null);
  }, []);
  const requireAccount = () => {
    if (user) return true;
    setModal("signin");
    return false;
  };

  return (
    <Ctx.Provider
      value={{
        ready,
        version,
        user,
        consent,
        hub,
        setHub: (h) => db.savePrefs({ hub: h }),
        modal,
        openModal,
        closeModal,
        agree,
        requireAccount,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}

export const inHub = (hub: string, itemHub: string) => hub === "All Hubs" || hub === itemHub;

export function timeAgo(ts: number) {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
export const fmtTime = (ts: number) =>
  new Date(ts).toLocaleString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  });
