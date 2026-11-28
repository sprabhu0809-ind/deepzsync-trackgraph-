// Firebase client. Initialized lazily in the browser only (never during SSR).
import { getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from "firebase/firestore";

const env = import.meta.env;
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY?.trim() ?? "",
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN?.trim() ?? "",
  projectId: env.VITE_FIREBASE_PROJECT_ID?.trim() ?? "",
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET?.trim() ?? "",
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID?.trim() ?? "",
  appId: env.VITE_FIREBASE_APP_ID?.trim() ?? "",
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID?.trim() ?? "",
};

export const firebaseConfigured = () =>
  Boolean(firebaseConfig.apiKey && firebaseConfig.projectId) && typeof window !== "undefined";

/** @type {{app:import('firebase/app').FirebaseApp,auth:import('firebase/auth').Auth|null,db:import('firebase/firestore').Firestore|null,googleProvider:GoogleAuthProvider} | null} */
let fb = null;

export function getFirebase() {
  if (fb) return fb;
  if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
    const err = new Error(
      "Firebase API configuration is missing. Check VITE_FIREBASE_* environment variables.",
    );
    /** @type {any} */ (err).code = "auth/invalid-api-key";
    throw err;
  }
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });

  let auth = null;
  try {
    auth = getAuth(app);
  } catch (e) {
    console.warn("Firebase Auth init warning:", e);
  }

  let db = null;
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    try {
      db = getFirestore(app);
    } catch (e) {
      console.warn("Firestore init warning:", e);
    }
  }

  fb = { app, auth, db, googleProvider };
  return fb;
}
