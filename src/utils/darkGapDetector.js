// 4-Layer GPS-Off Fallback, Dark-Gap Contamination Detector & Cross-Contamination Load Guard.

const OFFLINE_QUEUE_KEY = "dz_offline_queue_v1";

/**
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Computes a dead-reckoning estimated location ahead of the last known checkpoint along the highway corridor.
 * @param {{ stops: { lat:number, lng:number, name:string }[], progress: number, speed: number }} shipment
 * @param {number} darkMinutes
 */
export function estimateDeadReckoning(shipment, darkMinutes = 28) {
  const stops = shipment.stops;
  if (!stops.length)
    return { lat: 13.069, lng: 80.194, deviationKm: 0, estimatedProgress: shipment.progress };
  const extraPct = Math.min(14, Math.round(((shipment.speed || 50) * (darkMinutes / 60)) / 12));
  const estPct = Math.min(99, shipment.progress + extraPct);
  const idx = Math.min(stops.length - 2, Math.floor((estPct / 100) * (stops.length - 1)));
  const a = stops[idx] ?? stops[0];
  const b = stops[idx + 1] ?? a;
  const f = (estPct / 100) * (stops.length - 1) - idx;
  // Simulate lateral off-corridor drift when dark gap exceeds 20 minutes
  const driftLat = darkMinutes >= 20 ? 0.038 : 0.008;
  const driftLng = darkMinutes >= 20 ? 0.032 : 0.006;
  const estLat = (a?.lat ?? 0) + ((b?.lat ?? 0) - (a?.lat ?? 0)) * f + driftLat;
  const estLng = (a?.lng ?? 0) + ((b?.lng ?? 0) - (a?.lng ?? 0)) * f + driftLng;
  const onRouteLat = (a?.lat ?? 0) + ((b?.lat ?? 0) - (a?.lat ?? 0)) * f;
  const onRouteLng = (a?.lng ?? 0) + ((b?.lng ?? 0) - (a?.lng ?? 0)) * f;
  const deviationKm = Math.round(haversineKm(onRouteLat, onRouteLng, estLat, estLng) * 10) / 10;
  return {
    lat: estLat,
    lng: estLng,
    deviationKm,
    estimatedProgress: estPct,
  };
}

/** @param {{ code:string, type:string, payload:Record<string, unknown> }} event */
export function queueOfflineEvent(event) {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    const list = raw ? JSON.parse(raw) : [];
    list.unshift({ ...event, queuedAt: Date.now() });
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(list.slice(0, 30)));
    return list;
  } catch {
    return [];
  }
}

export function getOfflineQueue() {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function flushOfflineQueue() {
  if (typeof window === "undefined") return 0;
  try {
    const list = getOfflineQueue();
    localStorage.removeItem(OFFLINE_QUEUE_KEY);
    return list.length;
  } catch {
    return 0;
  }
}

// Cross-Contamination Load Guard
const ETHYLENE_PRODUCERS = ["Bananas", "Tomatoes (Grade A)", "Mangoes"];
const ETHYLENE_SENSITIVE = ["Leafy Greens", "Carrots", "Exotic Vegetables"];
const SOIL_TUBERS = ["Onions", "Potatoes", "Carrots"];
const READY_TO_EAT = ["Fresh Milk", "Paneer", "Leafy Greens", "Exotic Vegetables", "Mangoes"];

/**
 * Checks produce combinations in the same truck compartment for biological/ethylene hazards.
 * @param {string[]} items
 */
export function checkLoadCompatibility(items) {
  const unique = Array.from(new Set(items.filter(Boolean)));
  /** @type {{ level: "warning"|"critical", title:string, detail:string, action:string }[]} */
  const issues = [];
  const hasProducer = unique.find((i) => ETHYLENE_PRODUCERS.includes(i));
  const hasSensitive = unique.find((i) => ETHYLENE_SENSITIVE.includes(i));
  if (hasProducer && hasSensitive) {
    issues.push({
      level: "warning",
      title: "Ethylene Acceleration Hazard",
      detail: `${hasProducer} emits ethylene gas, causing rapid yellowing, wilting, and decay in ${hasSensitive}.`,
      action: "Use sealed partition barrier or split into separate reefer compartments.",
    });
  }
  const hasSoil = unique.find((i) => SOIL_TUBERS.includes(i));
  const hasRte = unique.find((i) => READY_TO_EAT.includes(i));
  if (hasSoil && hasRte && hasSoil !== hasRte) {
    issues.push({
      level: "critical",
      title: "Cross-Contamination & Pathogen Risk",
      detail: `Unwashed root/soil produce (${hasSoil}) co-loaded with sensitive/ready-to-eat items (${hasRte}) risks microbial & dust transfer.`,
      action: "Mandatory physical partition, pallet wrap, or separate lorry dispatch required.",
    });
  }
  const hasDairy = unique.find((i) => i === "Fresh Milk" || i === "Paneer");
  const hasOnions = unique.includes("Onions");
  if (hasDairy && hasOnions) {
    issues.push({
      level: "critical",
      title: "Odor & Moisture Cross-Contamination",
      detail: `Allium volatiles from Onions contaminate dairy (${hasDairy}) even through standard cartons.`,
      action: "Do NOT co-load dairy with Onions; assign dedicated cold bay.",
    });
  }
  return {
    safe: issues.length === 0,
    issues,
  };
}
