// Auth service backed by Firebase Authentication + Firestore users/{uid} profiles.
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
 * @typedef {{ok:true,user:User}|{ok:false,error:string}} AuthResult
 */

export const ROLES = ["Buyer / Distributor", "Logistics Partner", "QA/QC Inspector"];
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

/** @param {{name:string,email:string,phone:string,password:string,role:string}} d @returns {string | null} */
export function validateSignup(d) {
  if (d.name.trim().length < 2) return "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email.trim())) return "Enter a valid email.";
  if (!/^\+?[0-9\s]{10,15}$/.test(d.phone.trim())) return "Enter a valid phone number.";
  if (!ROLES.includes(d.role)) return "Choose a valid role.";
  if (d.password.length < 6) return "Password must be at least 6 characters.";
  return null;
}

/** @param {unknown} e */
export function authErrorMessage(e) {
  const code = /** @type {any} */ (e)?.code ?? "";
  /** @type {Record<string,string>} */
  const map = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/wrong-password": "Incorrect email or password.",
    "auth/user-not-found": "No account found with that email.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/invalid-email": "Enter a valid email.",
    "auth/popup-closed-by-user": "Google sign-in was closed before finishing.",
    "auth/cancelled-popup-request": "Google sign-in was closed before finishing.",
    "auth/popup-blocked": "Your browser blocked the Google pop-up. Allow pop-ups and try again.",
    "auth/unauthorized-domain":
      "This web address isn't authorised in Firebase yet. Add it under Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed":
      "This sign-in method is turned off in Firebase. Enable it under Authentication → Sign-in method.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and try again.",
    "auth/network-request-failed": "Network error. Check your connection.",
  };
  return map[code] ?? "Something went wrong. Please try again.";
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
  const { auth, db } = getFirebase();
  onAuthStateChanged(auth, async (u) => {
    if (!u) {
      current = null;
      emit();
      return;
    }
    current = current?.id === u.uid ? current : toUser(u);
    emit();
    try {
      const snap = await getDoc(doc(db, "users", u.uid));
      if (snap.exists()) current = toUser(u, snap.data());
      emit();
    } catch (e) {
      console.warn("Profile read failed (check Firestore rules)", e);
    }
  });
}

/** @returns {User | null} */
export const getCurrentUser = () => current;

/** @param {string} uid @param {Record<string, unknown>} data */
async function writeProfile(uid, data) {
  try {
    await setDoc(doc(getFirebase().db, "users", uid), data, { merge: true });
  } catch (e) {
    console.warn("Profile write failed (check Firestore rules)", e);
  }
}

/** @param {string} email @param {string} password @returns {Promise<AuthResult>} */
export async function login(email, password) {
  try {
    const { user } = await signInWithEmailAndPassword(getFirebase().auth, email.trim(), password);
    await writeProfile(user.uid, { lastLoginAt: serverTimestamp() });
    current = current?.id === user.uid ? current : toUser(user);
    return { ok: true, user: current };
  } catch (e) {
    return { ok: false, error: authErrorMessage(e) };
  }
}

/** @param {string} role @returns {Promise<AuthResult>} */
export async function loginWithGoogle(role = "Buyer / Distributor") {
  try {
    const { db, auth, googleProvider } = getFirebase();
    const { user } = await signInWithPopup(auth, googleProvider);
    const existing = await getDoc(doc(db, "users", user.uid)).catch(() => null);
    const base = {
      uid: user.uid,
      fullName: user.displayName ?? "",
      email: user.email ?? "",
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
    return { ok: false, error: authErrorMessage(e) };
  }
}

/** @param {{name:string,email:string,phone:string,password:string,role:string,hub:string,cookieConsent?:unknown}} d @returns {Promise<AuthResult>} */
export async function signup(d) {
  const invalid = validateSignup(d);
  if (invalid) return { ok: false, error: invalid };
  try {
    const { auth } = getFirebase();
    const { user } = await createUserWithEmailAndPassword(auth, d.email.trim(), d.password);
    await fbUpdateProfile(user, { displayName: d.name.trim() });
    const profile = {
      uid: user.uid,
      fullName: d.name.trim(),
      email: d.email.trim().toLowerCase(),
      phone: d.phone.trim(),
      photoURL: "",
      authProvider: "password",
      role: d.role,
      defaultHub: d.hub,
      cookieConsent: d.cookieConsent ?? null,
      termsAccepted: true,
      createdAt: serverTimestamp(),
      lastLoginAt: serverTimestamp(),
    };
    await writeProfile(user.uid, profile);
    current = toUser(user, profile);
    emit();
    return { ok: true, user: current };
  } catch (e) {
    return { ok: false, error: authErrorMessage(e) };
  }
}

/** @param {string} email @returns {Promise<{ok:boolean,error?:string}>} */
export async function requestPasswordReset(email) {
  try {
    await sendPasswordResetEmail(getFirebase().auth, email.trim());
    return { ok: true };
  } catch (e) {
    return { ok: false, error: authErrorMessage(e) };
  }
}

export async function logout() {
  await signOut(getFirebase().auth);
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
  if (patch.name !== undefined) data["fullName"] = patch.name;
  if (patch.phone !== undefined) data["phone"] = patch.phone;
  if (patch.hub !== undefined) data["defaultHub"] = patch.hub;
  if (patch.role !== undefined) data["role"] = patch.role;
  await writeProfile(current.id, data);
}

/** @param {User | null} u */
export const can = (u) => ({
  write: !!u,
  updateStatus: !!u && (u.role === "Logistics Partner" || u.role === "QA/QC Inspector"),
});
