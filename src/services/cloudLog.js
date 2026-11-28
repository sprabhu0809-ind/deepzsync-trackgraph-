// Best-effort Firestore writes for consentLogs and scanHistory; local storage stays the source of truth offline.
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { firebaseConfigured, getFirebase } from "@/firebase";

/** @param {"consentLogs"|"scanHistory"} name @param {Record<string, unknown>} data */
export function cloudLog(name, data) {
  if (!firebaseConfigured() || import.meta.env.MODE === "test") return;
  addDoc(collection(getFirebase().db, name), { ...data, timestamp: serverTimestamp() }).catch((e) =>
    console.warn(`${name} write skipped (check Firestore rules)`, e),
  );
}
