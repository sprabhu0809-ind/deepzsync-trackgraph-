// 2-Phone Digital Tap Sync: Firestore nfcTapPings onSnapshot + BroadcastChannel/localStorage fallback.
import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseConfigured, getFirebase } from "@/firebase";

const CHANNEL_NAME = "dz_nfc_tap_sync";
const PING_KEY = "dz_nfc_tap_ping_v1";

/**
 * Phone 1: Broadcasts an active tap ping for the given Pack Code ID.
 * @param {string} packCode
 * @param {string} senderName
 */
export async function broadcastNfcTap(packCode, senderName = "Field Operator") {
  const payload = {
    packCode: packCode.trim().toUpperCase(),
    senderName,
    at: Date.now(),
  };

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(PING_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
    try {
      if ("BroadcastChannel" in window) {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage(payload);
        ch.close();
      }
    } catch {
      // Ignore BroadcastChannel errors
    }
  }

  let cloudSynced = false;
  if (firebaseConfigured()) {
    try {
      const { db } = getFirebase();
      if (db) {
        await setDoc(doc(db, "liveTaps", "activeTap"), {
          ...payload,
          serverAt: serverTimestamp(),
        });
        cloudSynced = true;
      }
    } catch (e) {
      console.warn("Firestore liveTaps broadcast fallback to local sync:", e);
    }
  }

  return { ok: true, cloudSynced, payload };
}

/**
 * Phone 2: Listens for an incoming tap ping via Firestore onSnapshot + local BroadcastChannel/storage.
 * @param {(ping: { packCode:string, senderName:string, at:number, via:string }) => void} onReceive
 * @returns {() => void}
 */
export function listenForNearbyTap(onReceive) {
  const startedAt = Date.now() - 4000;
  let unsubFirestore = () => {};
  /** @type {BroadcastChannel | null} */
  let channel = null;

  const deliver = (/** @type {any} */ data, /** @type {string} */ via) => {
    if (!data?.packCode) return;
    if (typeof data.at === "number" && data.at < startedAt) return;
    onReceive({
      packCode: String(data.packCode),
      senderName: String(data.senderName ?? "Nearby Phone"),
      at: Number(data.at ?? Date.now()),
      via,
    });
  };

  if (firebaseConfigured()) {
    try {
      const { db } = getFirebase();
      if (db) {
        unsubFirestore = onSnapshot(
          doc(db, "liveTaps", "activeTap"),
          (snap) => {
            if (snap.exists()) deliver(snap.data(), "Firestore liveTaps Sync");
          },
          (err) => {
            console.warn("Firestore liveTaps listener fallback:", err?.message ?? err);
          },
        );
      }
    } catch {
      // Ignore Firestore init errors
    }
  }

  if (typeof window !== "undefined") {
    try {
      if ("BroadcastChannel" in window) {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (ev) => deliver(ev.data, "2-Phone Local Tap Sync");
      }
    } catch {
      // Ignore
    }
  }

  /** @param {StorageEvent} e */
  const onStorage = (e) => {
    if (e.key === PING_KEY && e.newValue) {
      try {
        deliver(JSON.parse(e.newValue), "2-Phone Local Tap Sync");
      } catch {
        // Ignore
      }
    }
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

  return () => {
    unsubFirestore();
    channel?.close();
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}
