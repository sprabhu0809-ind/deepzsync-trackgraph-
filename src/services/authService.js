// Auth service backed by Firebase Authentication + Firestore users/{uid} profiles (with localStorage fallback).
// Pages call these functions only; the Firebase SDK never leaks into components.
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile as fbUpdateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseConfigured, getFirebase } from "@/firebase";

/**
 * @typedef {{id:string,name:string,email:string,phone:string,role:string,hub:string,photoURL:string,authProvider:string}} User
 * @typedef {{ok:true,user:User}|{ok:false,error:string,code?:string}} AuthResult
 */

export const ROLES = ["Buyer / Distributor", "Logistics Partner", "QA/QC Inspector"];
const LOCAL_PROFILE_PREFIX = "tg_user_profile_";
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn());
/** @type {User | null} */
let current = null;
let started = false;

/** @param {() => void} fn */
export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** @param {{name:string,email:string,phone:string,password:string,confirm?:string,role:string}} d @returns {string | null} */
export function validateSignup(d) {
  if (d.name.trim().length < 2) return "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return "Enter a valid email.";
  if (!/^\+?[0-9\s]{10,15}$/.test(d.phone.trim())) return "Enter a valid phone number.";
  if (!ROLES.includes(d.role)) return "Choose a valid role.";
  if (d.password.length < 6) return "Password must be at least 6 characters.";
  if (d.confirm !== undefined && d.password !== d.confirm) return "Passwords don't match.";
  return null;
}

/** @param {unknown} e */
export function authErrorMessage(e) {
  const errObj = /** @type {{ code?: string; message?: string } | null} */ (e);
  const code = errObj?.code ?? "";
  const message = errObj?.message ?? (e instanceof Error ? e.message : String(e ?? ""));

  /** @type {Record<string,string>} */
  const map = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "No account found with that email.",
    "auth/email-already-in-use":
      "This email is already registered. Please switch to the Login tab.",
    "auth/operation-not-allowed": "Email/Password sign-up is not enabled in Firebase Console.",
    "auth/invalid-api-key":
      "Firebase API configuration is missing or invalid. Check your .env / Vercel environment variables.",
    "auth/configuration-not-found":
      "Firebase API configuration is missing or invalid. Check your .env / Vercel environment variables.",
    "auth/unauthorized-domain":
      "This domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-email": "Enter a valid email.",
    "auth/popup-closed-by-user": "Google sign-in was closed before finishing.",
    "auth/cancelled-popup-request": "Google sign-in was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the Google pop-up. Allow pop-ups and try again.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and try again.",
    "auth/network-request-failed": "Network error. Check your internet connection.",
  };

  if (code && map[code]) return map[code];
  return code || message || "Authentication error";
}

/** @param {string} uid @param {Record<string, unknown>} data */
export function saveLocalProfileFallback(uid, data) {
  if (typeof window === "undefined") return;
  try {
    const existing = readLocalProfileFallback(uid) ?? {};
    localStorage.setItem(
      `${LOCAL_PROFILE_PREFIX}${uid}`,
      JSON.stringify({ ...existing, ...data, updatedAt: Date.now() }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

/** @param {string} uid @returns {Record<string, any> | null} */
export function readLocalProfileFallback(uid) {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${LOCAL_PROFILE_PREFIX}${uid}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

/** @param {import('firebase/auth').User} u @param {any} [p] @returns {User} */
const toUser = (u, p = {}) => ({
  id: u.uid,
  name: p.fullName || u.displayName || (u.email ?? "").split("@")[0] || "Member",
  email: u.email ?? "",
  phone: p.phone || u.phoneNumber || "",
  role: p.role || "Buyer / Distributor",
  hub: p.defaultHub || "Chennai Hub",
  photoURL: p.photoURL || u.photoURL || "",
  authProvider: p.authProvider || "password",
});

/** Starts the onAuthStateChanged listener once (browser only). */
export function initAuth() {
  if (started || !firebaseConfigured()) return;
  started = true;
  try {
    const { auth, db } = getFirebase();
    if (!auth) return;
    onAuthStateChanged(auth, async (u) => {
      if (!u) {
        current = null;
        emit();
        return;
      }
      const localFallback = readLocalProfileFallback(u.uid) ?? {};
      current = current?.id === u.uid ? current : toUser(u, localFallback);
      emit();
      if (!db) return;
      try {
        const snap = await getDoc(doc(db, "users", u.uid));
        if (snap.exists()) {
          current = toUser(u, { ...localFallback, ...snap.data() });
          saveLocalProfileFallback(u.uid, snap.data());
        }
        emit();
      } catch (e) {
        console.warn("Firestore profile read failed, using localStorage fallback:", e);
      }
    });
  } catch (e) {
    console.warn("Firebase Auth listener skipped:", e);
  }
}

/** @returns {User | null} */
export const getCurrentUser = () => current;

/** @param {string} uid @param {Record<string, unknown>} data */
async function writeProfile(uid, data) {
  saveLocalProfileFallback(uid, data);
  try {
    const { db } = getFirebase();
    if (!db) {
      console.warn("Firestore unavailable; profile saved to localStorage fallback.");
      return false;
    }
    await setDoc(doc(db, "users", uid), data, { merge: true });
    return true;
  } catch (e) {
    console.warn("Firestore profile write failed; saved to localStorage fallback:", e);
    return false;
  }
}

/** @param {string} email @param {string} password @returns {Promise<AuthResult>} */
export async function login(email, password) {
  try {
    const { auth } = getFirebase();
    if (!auth)
      throw Object.assign(new Error("Firebase Auth not initialized"), {
        code: "auth/configuration-not-found",
      });
    const { user } = await signInWithEmailAndPassword(auth, email.trim(), password);
    await writeProfile(user.uid, { lastLoginAt: serverTimestamp() });
    const local = readLocalProfileFallback(user.uid) ?? {};
    current = current?.id === user.uid ? current : toUser(user, local);
    emit();
    return { ok: true, user: current };
  } catch (e) {
    const err = /** @type {any} */ (e);
    console.error("Firebase Auth Error:", err?.code, err?.message);
    return { ok: false, error: authErrorMessage(e), code: err?.code };
  }
}

/** @param {string} role @returns {Promise<AuthResult>} */
export async function loginWithGoogle(role = "Buyer / Distributor") {
  try {
    const { db, auth, googleProvider } = getFirebase();
    if (!auth)
      throw Object.assign(new Error("Firebase Auth not initialized"), {
        code: "auth/configuration-not-found",
      });
    const { user } = await signInWithPopup(auth, googleProvider);
    const existing = db ? await getDoc(doc(db, "users", user.uid)).catch(() => null) : null;
    const base = {
      uid: user.uid,
      fullName: (user.displayName ?? "").trim(),
      email: (user.email ?? "").trim(),
      photoURL: user.photoURL ?? "",
      authProvider: "google",
      termsAccepted: true,
      lastLoginAt: serverTimestamp(),
    };
    await writeProfile(
      user.uid,
      existing?.exists()
        ? base
        : { ...base, phone: "", role, defaultHub: "Chennai Hub", createdAt: serverTimestamp() },
    );
    current = toUser(
      user,
      existing?.exists() ? { ...existing.data(), ...base } : { ...base, role },
    );
    emit();
    return { ok: true, user: current };
  } catch (e) {
    const err = /** @type {any} */ (e);
    console.error("Firebase Auth Error:", err?.code, err?.message);
    return { ok: false, error: authErrorMessage(e), code: err?.code };
  }
}

/** @param {{name:string,email:string,phone:string,password:string,confirm?:string,role:string,hub:string,cookieConsent?:unknown}} d @returns {Promise<AuthResult>} */
export async function signup(d) {
  const cleanName = d.name.trim();
  const cleanEmail = d.email.trim();
  const cleanPhone = d.phone.trim();
  const invalid = validateSignup({
    ...d,
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
  });
  if (invalid) return { ok: false, error: invalid };

  try {
    const { auth, db } = getFirebase();
    if (!auth) {
      throw Object.assign(new Error("Firebase Auth not initialized"), {
        code: "auth/configuration-not-found",
      });
    }
    const { user } = await createUserWithEmailAndPassword(auth, cleanEmail, d.password);

    // Best-effort displayName update (must not break account creation if it fails)
    try {
      await fbUpdateProfile(user, { displayName: cleanName });
    } catch (profileErr) {
      console.warn("Firebase displayName update failed (continuing signup):", profileErr);
    }

    const localProfile = {
      uid: user.uid,
      fullName: cleanName,
      email: cleanEmail.toLowerCase(),
      phone: cleanPhone,
      photoURL: "",
      authProvider: "password",
      role: d.role,
      defaultHub: d.hub,
      cookieConsent: d.cookieConsent ?? null,
      termsAccepted: true,
    };

    // Separate try/catch for Firestore profile write so offline/rules errors fall back to localStorage cleanly
    try {
      if (!db) throw new Error("Firestore unavailable");
      await setDoc(
        doc(db, "users", user.uid),
        {
          ...localProfile,
          createdAt: serverTimestamp(),
          lastLoginAt: serverTimestamp(),
        },
        { merge: true },
      );
      saveLocalProfileFallback(user.uid, localProfile);
    } catch (fsErr) {
      console.warn(
        "Firestore profile write failed after signup; saving profile to localStorage fallback:",
        fsErr,
      );
      saveLocalProfileFallback(user.uid, localProfile);
    }

    current = toUser(user, localProfile);
    emit();
    return { ok: true, user: current };
  } catch (e) {
    const err = /** @type {any} */ (e);
    console.error("Firebase Auth Error:", err?.code, err?.message);
    return { ok: false, error: authErrorMessage(e), code: err?.code };
  }
}

/** @param {string} email @returns {Promise<{ok:boolean,error?:string}>} */
export async function requestPasswordReset(email) {
  try {
    const { auth } = getFirebase();
    if (!auth)
      throw Object.assign(new Error("Firebase Auth not initialized"), {
        code: "auth/configuration-not-found",
      });
    await sendPasswordResetEmail(auth, email.trim());
    return { ok: true };
  } catch (e) {
    const err = /** @type {any} */ (e);
    console.error("Firebase Auth Error:", err?.code, err?.message);
    return { ok: false, error: authErrorMessage(e) };
  }
}

export async function logout() {
  try {
    const { auth } = getFirebase();
    if (auth) await signOut(auth);
  } catch (e) {
    console.warn("Firebase signOut warning:", e);
  }
  current = null;
  emit();
}

/** @param {Partial<{name:string,phone:string,hub:string,role:string}>} patch */
export async function updateProfile(patch) {
  if (!current) return;
  current = { ...current, ...patch };
  emit();
  /** @type {Record<string, unknown>} */
  const data = {};
  if (patch.name !== undefined) data["fullName"] = patch.name.trim();
  if (patch.phone !== undefined) data["phone"] = patch.phone.trim();
  if (patch.hub !== undefined) data["defaultHub"] = patch.hub;
  if (patch.role !== undefined) data["role"] = patch.role;
  await writeProfile(current.id, data);
}

/** @param {User | null} u */
export const can = (u) => ({
  write: !!u,
  updateStatus: !!u && (u.role === "Logistics Partner" || u.role === "QA/QC Inspector"),
});
