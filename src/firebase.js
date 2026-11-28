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
  apiKey: env.VITE_FIREBASE_API_KEY,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: env.VITE_FIREBASE_APP_ID,
  measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
};
export const firebaseConfigured = () => !!firebaseConfig.apiKey && typeof window !== "undefined";

/** @type {{app:import('firebase/app').FirebaseApp,auth:import('firebase/auth').Auth,db:import('firebase/firestore').Firestore,googleProvider:GoogleAuthProvider} | null} */
let fb = null;
export function getFirebase() {
  if (fb) return fb;
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: "select_account" });
  let db;
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  } catch {
    db = getFirestore(app);
  }
  fb = { app, auth: getAuth(app), db, googleProvider };
  return fb;
}
