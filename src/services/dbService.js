// Data service. Currently localStorage-backed with synthetic seed data.
// Every function maps 1:1 to a Firestore collection call; swap bodies at the FIRESTORE_DB_HOOK markers.
import { cloudLog } from "./cloudLog";
import { MARKET_SOURCES } from "./marketSources";
import { buildTransitSeed } from "./transitSeed";
import { buildSeed, STATUS_META, HUBS, CATEGORIES, STATUSES } from "./seed";

export { HUBS, CATEGORIES, STATUSES, STATUS_META };

/**
 * @typedef {{id:string,name:string,code:string,hub:string,city:string,category:string,specialty:string,rating:number,phone:string,email:string,verified:boolean,fleetCount:number,storageCapacity:string,compliance:number}} Partner
 * @typedef {{id:string,at:number,text:string,by:string}} VehicleEvent
 * @typedef {{id:string,number:string,driver:string,driverPhone:string,partnerId:string,hub:string,type:string,status:string,progress:number,currentStop:number,tempC:number,moisture:number,doorSealed:boolean,route:string[],events:VehicleEvent[]}} Vehicle
 * @typedef {{name:string,eta:number,tempC:number}} Stop
 * @typedef {{id:string,produce:string,weightKg:number,partnerId:string,vehicleId:string,hub:string,origin:string,destination:string,verified:boolean,createdAt:number,tempC:number,moisture:number,stops:Stop[]}} Batch
 * @typedef {{id:string,batchId:string,title:string,location:string,note:string,by:string,type:string,at:number,verified:boolean}} NfcScan
 * @typedef {{id:string,level:"info"|"warning"|"critical",title:string,body:string,batchId?:string,at:number,read:boolean}} Alert
 * @typedef {{partners:Partner[],vehicles:Vehicle[],batches:Batch[],nfcScans:NfcScan[],alerts:Alert[]}} Db
 * @typedef {{essential:true,analytics:boolean,telemetryCache:boolean,decidedAt:number}} Consent
 */

const DB_KEY = "dz_db_v1";
const CONSENT_KEY = "dz_consent";
const PREFS_KEY = "dz_prefs";
const listeners = new Set();

/** @type {Db | null} */
let cache = null;

function emit() {
  listeners.forEach((fn) => fn());
}

/** @param {() => void} fn */
export function subscribe(fn) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** @returns {Db} */
function load() {
  if (cache) return cache;
  // FIRESTORE_DB_HOOK: replace with Firestore listeners (onSnapshot) per collection.
  const raw = localStorage.getItem(DB_KEY);
  cache = raw ? JSON.parse(raw) : buildSeed();
  if (!raw) save();
  return /** @type {Db} */ (cache);
}
function save() {
  // FIRESTORE_DB_HOOK: writes become setDoc/updateDoc calls.
  localStorage.setItem(DB_KEY, JSON.stringify(cache));
  emit();
}

export function init() {
  load();
}
export function resetDemo() {
  cache = buildSeed();
  save();
  resetTransit();
}

// ---- partners ----
/** @returns {Partner[]} */ export const listPartners = () => load().partners;
/** @param {string} id @returns {Partner | undefined} */ export const getPartner = (id) =>
  load().partners.find((p) => p.id === id);

// ---- vehicles ----
/** @returns {Vehicle[]} */ export const listVehicles = () => load().vehicles;
/** @param {string} id @returns {Vehicle | undefined} */ export const getVehicle = (id) =>
  load().vehicles.find((v) => v.id === id);

/** @param {string} id @param {string} status @param {string} by */
export function updateVehicleStatus(id, status, by) {
  const v = getVehicle(id);
  const meta = /** @type {Record<string,{progress:number,stop:number}>} */ (STATUS_META)[status];
  if (!v || !meta) return;
  v.status = status;
  v.progress = meta.progress;
  v.currentStop = meta.stop;
  v.doorSealed = status !== "Loading";
  v.events.unshift({ id: uid("e"), at: Date.now(), text: `Status updated to ${status}`, by });
  const db = load();
  db.batches
    .filter((b) => b.vehicleId === id)
    .forEach((b) => {
      const stop = b.stops[meta.stop];
      db.nfcScans.push({
        id: uid("s"),
        batchId: b.id,
        title: status === "Delivered" ? "Delivered at Destination" : `Status: ${status}`,
        location: stop ? stop.name : b.origin,
        note: `Updated by ${by}`,
        by,
        type: status === "Delivered" ? "delivered" : "checkpoint",
        at: Date.now(),
        verified: true,
      });
    });
  db.alerts.unshift({
    id: uid("a"),
    level: "info",
    title: `${v.number} is now ${status}`,
    body: `Updated by ${by}.`,
    at: Date.now(),
    read: false,
  });
  save();
}

// ---- batches ----
/** @returns {Batch[]} */ export const listBatches = () => load().batches;
/** @param {string} id @returns {Batch | undefined} */ export const getBatch = (id) =>
  load().batches.find((b) => b.id.toLowerCase() === id.trim().toLowerCase());

/**
 * @param {{partnerId:string,produce:string,weightKg:number,vehicleId:string,origin:string,via1:string,via2:string,destination:string,by:string}} input
 * @returns {Batch}
 */
export function createBatch(input) {
  const db = load();
  let id = "";
  do {
    id = `PKG-QAQC-${Math.floor(1000 + Math.random() * 9000)}`;
  } while (db.batches.some((b) => b.id === id));
  const v = getVehicle(input.vehicleId);
  const now = Date.now();
  const names = [
    input.origin,
    input.via1 || "Toll Gate",
    input.via2 || "Transit Hub",
    input.destination,
  ];
  /** @type {Batch} */
  const batch = {
    id,
    produce: input.produce,
    weightKg: input.weightKg,
    partnerId: input.partnerId,
    vehicleId: input.vehicleId,
    hub: v ? v.hub : HUBS[0],
    origin: input.origin,
    destination: input.destination,
    verified: true,
    createdAt: now,
    tempC: v ? v.tempC : 8,
    moisture: v ? v.moisture : 88,
    stops: names.map((name, k) => ({
      name,
      eta: now + k * 2.5 * 3600_000,
      tempC: v ? v.tempC : 8,
    })),
  };
  db.batches.unshift(batch);
  if (v && v.status === "Delivered") {
    v.status = "Loading";
    v.progress = 15;
    v.currentStop = 0;
    v.doorSealed = false;
    v.route = names;
  }
  if (v)
    v.events.unshift({
      id: uid("e"),
      at: now,
      text: `Assigned ${id} (${input.produce})`,
      by: input.by,
    });
  db.nfcScans.push({
    id: uid("s"),
    batchId: id,
    title: "QA/QC ID generated & dispatched",
    location: input.origin,
    note: `${input.weightKg} kg ${input.produce}`,
    by: input.by,
    type: "pickup",
    at: now,
    verified: true,
  });
  db.alerts.unshift({
    id: uid("a"),
    level: "info",
    title: `New dispatch ${id}`,
    body: `${input.produce} from ${input.origin} to ${input.destination}.`,
    batchId: id,
    at: now,
    read: false,
  });
  save();
  return batch;
}

// ---- NFC scans ----
/** @returns {NfcScan[]} */ export const listScans = () =>
  [...load().nfcScans].sort((a, b) => b.at - a.at);
/** @param {string} batchId */ export const scansForBatch = (batchId) =>
  load()
    .nfcScans.filter((s) => s.batchId === batchId)
    .sort((a, b) => a.at - b.at);

/** @param {{batchId:string,location:string,note:string,by:string}} input */
export function logScan(input) {
  load().nfcScans.push({
    id: uid("s"),
    batchId: input.batchId,
    title: `Checkpoint scan · ${input.location}`,
    location: input.location,
    note: input.note,
    by: input.by,
    type: "manual",
    at: Date.now(),
    verified: true,
  });
  save();
}

// ---- alerts ----
/** @returns {Alert[]} */ export const listAlerts = () =>
  [...load().alerts].sort((a, b) => b.at - a.at);
/** @param {Omit<Alert,"id"|"at"|"read">} a */
export function addAlert(a) {
  load().alerts.unshift({ ...a, id: uid("a"), at: Date.now(), read: false });
  save();
}
export function markAllAlertsRead() {
  load().alerts.forEach((a) => {
    a.read = true;
  });
  save();
}
/** @param {string} id */
export function markAlertRead(id) {
  const a = load().alerts.find((x) => x.id === id);
  if (a && !a.read) {
    a.read = true;
    save();
  }
}

// ---- consent & preferences ----
/** @returns {Consent | null} */
export function getConsent() {
  const r = localStorage.getItem(CONSENT_KEY);
  return r ? JSON.parse(r) : null;
}
/** @param {{analytics:boolean,telemetryCache:boolean}} c */
export function saveConsent(c) {
  localStorage.setItem(
    CONSENT_KEY,
    JSON.stringify({ essential: true, ...c, decidedAt: Date.now() }),
  );
  cloudLog("consentLogs", { essential: true, ...c, userAgent: navigator.userAgent });
  emit();
}

/** @returns {{hub:string,sidebarCollapsed:boolean}} */
export function getPrefs() {
  const r = localStorage.getItem(PREFS_KEY);
  return { hub: "All Hubs", sidebarCollapsed: false, ...(r ? JSON.parse(r) : {}) };
}
/** @param {Partial<{hub:string,sidebarCollapsed:boolean}>} p */
export function savePrefs(p) {
  // FIRESTORE_DB_HOOK: users/{uid}/preferences
  localStorage.setItem(PREFS_KEY, JSON.stringify({ ...getPrefs(), ...p }));
  emit();
}

/** @param {string} prefix */
function uid(prefix) {
  return `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * AI spoilage predictor (rule-based). Ideal: 4–24 °C and 80–95 % moisture.
 * @param {number} tempC @param {number} moisture
 */
export function predictShelfLife(tempC, moisture) {
  const tempPenalty = Math.max(0, tempC - 24) * 6 + Math.max(0, 4 - tempC) * 5;
  const moistPenalty = Math.max(0, 80 - moisture) * 2.5 + Math.max(0, moisture - 95) * 3;
  const freshness = Math.round(Math.min(100, Math.max(0, 98 - tempPenalty - moistPenalty)));
  let shelfLife = "Spoilage Likely — Reject";
  if (freshness >= 90) shelfLife = "1 to 2 Weeks — Verified Fresh";
  else if (freshness >= 75) shelfLife = "5 to 7 Days — Good";
  else if (freshness >= 55) shelfLife = "2 to 4 Days — Use Soon";
  else if (freshness >= 35) shelfLife = "Under 48 Hours — At Risk";
  const tempOk = tempC >= 4 && tempC <= 24;
  const moistOk = moisture >= 80 && moisture <= 95;
  return {
    freshness,
    shelfLife,
    atRisk: freshness < 55,
    tempLabel: tempOk ? "Verified Fresh" : tempC > 24 ? "Too Warm" : "Too Cold",
    moistLabel: moistOk ? "Optimal Moisture" : moisture < 80 ? "Too Dry" : "Too Humid",
    tempOk,
    moistOk,
  };
}

// ---- Pan-India Firestore-style companies, shipments, stop/weather events & saved scans ----
const TRANSIT_KEY = "dz_transit_v2";
/** @type {import('./transitSeed').TransitDb | null} */
let transitCache = null;
function transit() {
  // FIRESTORE_DB_HOOK: companies, shipments, stopLogs, weatherEvents and scanHistory onSnapshot.
  if (transitCache) return transitCache;
  const raw = localStorage.getItem(TRANSIT_KEY);
  transitCache = raw ? JSON.parse(raw) : buildTransitSeed();
  if (transitCache && !Array.isArray(transitCache.recalls)) transitCache.recalls = [];
  if (!raw) localStorage.setItem(TRANSIT_KEY, JSON.stringify(transitCache));
  return /** @type {import('./transitSeed').TransitDb} */ (transitCache);
}
function saveTransit() {
  localStorage.setItem(TRANSIT_KEY, JSON.stringify(transitCache));
  emit();
}
export const listCompanies = () => transit().companies;
/** @param {string} id */
export const getCompany = (id) => listCompanies().find((c) => c.id === id);
export const listShipments = () => transit().shipments;
/** @param {string} code */
export const getShipment = (code) => {
  const norm = code.trim().toUpperCase();
  return listShipments().find((s) => s.code === norm || s.legacyCode === norm);
};
/** @param {string} code @param {string} method @param {string | null} userId */
export function recordCnfScan(code, method, userId) {
  const s = getShipment(code);
  if (!s) return false;
  const at = Date.now();
  transit().scans.unshift({ id: uid("nfc"), code: s.code, at, method, userId });
  cloudLog("scanHistory", {
    packCode: s.code,
    cnfCode: s.code,
    qaScore: s.qaScore,
    qcStatus: s.qcStatus,
    scannedByUid: userId ?? "anonymous-visitor",
    scanMode: method,
    locationName: s.stops[Math.min(4, Math.floor(s.progress / 20))]?.name ?? "Transit corridor",
  });
  s.events.push({
    id: uid("tap"),
    at,
    type: "NFC",
    title: method,
    note: `QA/QC Pack Code ${s.code} matched to shipment record.`,
    location: s.stops[Math.min(4, Math.floor(s.progress / 20))]?.name ?? "Transit corridor",
  });
  saveTransit();
  return true;
}
/** @param {string | null} userId */
export const savedCnfScans = (userId) => transit().scans.filter((s) => s.userId === userId);
/** @param {string} code */
export function advanceShipment(code) {
  const s = getShipment(code);
  if (!s || s.progress >= 100 || s.quarantined) return;
  s.progress = Math.min(100, s.progress + 2);
  if (s.progress === 100) {
    s.speed = 0;
    s.eta = Date.now();
  }
  s.events.push({
    id: uid("gps"),
    at: Date.now(),
    type: "GPS",
    title: s.progress === 100 ? "Delivered at destination" : "Simulated GPS update",
    note: `${s.progress}% complete · ${Math.round((s.totalKm * s.progress) / 100)} km covered`,
    location: s.stops[Math.min(5, Math.floor(s.progress / 20))]?.name ?? s.highway,
  });
  saveTransit();
}

/** @param {string} code @param {string} by @param {string} [reason] */
export function triggerBatchRecall(code, by, reason = "Emergency contamination recall triggered") {
  const s = getShipment(code);
  if (!s) return null;
  const at = Date.now();
  s.quarantined = true;
  s.qcStatus = "QUARANTINED";
  s.speed = 0;
  s.childBatches = s.childBatches.map((cb) => ({ ...cb, status: "QUARANTINED" }));
  s.events.push({
    id: uid("rcl"),
    at,
    type: "Stop",
    title: "EMERGENCY RECALL — QUARANTINED",
    note: `${reason}. Linked hubs notified: ${s.childBatches.map((b) => b.hub).join(", ")}.`,
    location: s.stops[Math.min(4, Math.floor(s.progress / 20))]?.name ?? s.highway,
  });
  const recall = {
    id: uid("rec"),
    packCode: s.code,
    parentBatchId: s.parentBatchId,
    affectedHubs: s.childBatches.map((b) => b.hub),
    by,
    reason,
    at,
  };
  transit().recalls.unshift(recall);
  cloudLog("recalls", recall);
  addAlert({
    level: "critical",
    title: `QUARANTINED: ${s.code}`,
    body: `${reason} · Hubs: ${recall.affectedHubs.join(", ")}`,
    batchId: s.code,
  });
  saveTransit();
  return recall;
}

/** @param {string} code */
export function restoreBatchRecall(code) {
  const s = getShipment(code);
  if (!s) return;
  s.quarantined = false;
  s.qcStatus = "QC PASSED — SAFE";
  s.speed = 56;
  s.childBatches = s.childBatches.map((cb) => ({ ...cb, status: "ACTIVE" }));
  saveTransit();
}

export const listRecalls = () => transit().recalls;

/**
 * @param {string} code
 * @param {{ qcScore:number, condition:string, moldRisk:string, summary:string, recommendation:string, source:string, analyzedAt:number }} result
 * @param {string} previewUrl
 * @param {string} by
 */
export function recordVisionCheck(code, result, previewUrl, by) {
  const s = getShipment(code);
  if (!s) return;
  s.qcScore = result.qcScore;
  if (!s.quarantined) {
    s.qcStatus =
      result.qcScore < 65
        ? "CONTAMINATED — REJECT"
        : result.qcScore < 85
          ? "WASH & INSPECT"
          : "QC PASSED — SAFE";
  }
  s.visionChecks.unshift({
    id: uid("vis"),
    at: result.analyzedAt,
    by,
    qcScore: result.qcScore,
    condition: result.condition,
    moldRisk: result.moldRisk,
    summary: result.summary,
    recommendation: result.recommendation,
    source: result.source,
    previewUrl,
  });
  s.events.push({
    id: uid("vis"),
    at: result.analyzedAt,
    type: "NFC",
    title: `AI Camera QC · ${result.condition} (${result.qcScore}/100)`,
    note: `${result.summary} ${result.recommendation}`,
    location: s.stops[Math.min(4, Math.floor(s.progress / 20))]?.name ?? s.highway,
  });
  cloudLog("scanHistory", {
    packCode: s.code,
    scanMode: `AI Camera QC (${result.source})`,
    qcScore: result.qcScore,
    condition: result.condition,
    scannedBy: by,
  });
  saveTransit();
}

/** @param {string} code @param {string} by */
export function recordNfcAnchor(code, by) {
  const s = getShipment(code);
  if (!s) return;
  const loc = s.stops[Math.min(4, Math.floor(s.progress / 20))]?.name ?? s.highway;
  s.events.push({
    id: uid("anc"),
    at: Date.now(),
    type: "NFC",
    title: "NFC Checkpoint Anchor Re-Verified",
    note: `Dark-gap closed without GPS by ${by}. Seal & corridor verified.`,
    location: loc,
  });
  saveTransit();
}

export function resetTransit() {
  transitCache = buildTransitSeed();
  saveTransit();
}

/** @param {string} companyId */
export const getMarketSource = (companyId) => MARKET_SOURCES[companyId];
