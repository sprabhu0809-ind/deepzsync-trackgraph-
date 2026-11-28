// Virtual Thermal Digital Twin: zero-hardware cargo temperature & contamination risk engine.

/** @type {Record<string, {minC:number,maxC:number,label:string,maxHours:number}>} */
const PRODUCE_THRESHOLDS = {
  "Leafy Greens": { minC: 1, maxC: 5, label: "1–5 °C", maxHours: 48 },
  Vegetables: { minC: 4, maxC: 12, label: "4–12 °C", maxHours: 120 },
  Fruits: { minC: 5, maxC: 14, label: "5–14 °C", maxHours: 144 },
  Onions: { minC: 10, maxC: 22, label: "10–22 °C", maxHours: 240 },
  Spices: { minC: 12, maxC: 26, label: "12–26 °C", maxHours: 360 },
  Grains: { minC: 12, maxC: 28, label: "12–28 °C", maxHours: 480 },
};

const TN_COLD_HUBS = [
  { name: "Chennai Koyambedu Cold Bay", lat: 13.069, lng: 80.194 },
  { name: "Salem Agri-Cold Hub", lat: 11.664, lng: 78.146 },
  { name: "Coimbatore Reefer Terminal", lat: 11.017, lng: 76.956 },
  { name: "Trichy Transit Cold Yard", lat: 10.791, lng: 78.705 },
  { name: "Madurai Cold Storage Complex", lat: 9.925, lng: 78.12 },
];

/**
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 */
function distKm(lat1, lng1, lat2, lng2) {
  const toRad = (/** @type {number} */ d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * @param {{
 *   ambientTempC: number,
 *   humidity: number,
 *   truckType?: string,
 *   transitHours?: number,
 *   category?: string,
 *   lat?: number,
 *   lng?: number,
 * }} input
 */
export function evaluateThermalDigitalTwin(input) {
  const ambient = Number.isFinite(input.ambientTempC) ? input.ambientTempC : 30;
  const humidity = Number.isFinite(input.humidity) ? input.humidity : 65;
  const transitHours = Math.max(
    1,
    Number.isFinite(input.transitHours) ? /** @type {number} */ (input.transitHours) : 10,
  );
  const truckRaw = (input.truckType ?? "Reefer").toLowerCase();
  const mode = truckRaw.includes("open")
    ? "Open"
    : truckRaw.includes("insulated")
      ? "Insulated"
      : "Reefer";

  const profile =
    PRODUCE_THRESHOLDS[input.category ?? "Vegetables"] ?? PRODUCE_THRESHOLDS.Vegetables;

  // Estimate cargo core temperature from ambient heat penetration by truck insulation class
  let estimatedCargoTempC = 6;
  if (mode === "Reefer") {
    estimatedCargoTempC =
      Math.round((profile.minC + 2 + Math.max(0, ambient - 28) * 0.22) * 10) / 10;
  } else if (mode === "Insulated") {
    estimatedCargoTempC =
      Math.round((profile.maxC * 0.65 + ambient * 0.35 + Math.min(4, transitHours * 0.15)) * 10) /
      10;
  } else {
    estimatedCargoTempC = Math.round((ambient * 0.92 + Math.min(5, transitHours * 0.25)) * 10) / 10;
  }

  const heatExcess = Math.max(0, estimatedCargoTempC - profile.maxC);
  const coldExcess = Math.max(0, profile.minC - estimatedCargoTempC);
  const humidityPenalty =
    humidity > 88 ? (humidity - 88) * 1.4 : humidity < 45 ? (45 - humidity) * 0.4 : 0;
  const durationFactor = Math.min(1.6, 0.7 + transitHours / 36);

  const rawRisk = (heatExcess * 7.5 + coldExcess * 6 + humidityPenalty) * durationFactor;
  const riskScore = Math.round(Math.min(100, Math.max(4, rawRisk)));

  /** @type {"QC PASSED — SAFE" | "WASH & INSPECT" | "CONTAMINATED — REJECT"} */
  let verdict = "QC PASSED — SAFE";
  if (riskScore >= 65) verdict = "CONTAMINATED — REJECT";
  else if (riskScore >= 32) verdict = "WASH & INSPECT";

  const remainingHours = Math.max(4, Math.round(profile.maxHours * (1 - riskScore / 108)));
  const safeWindowLabel =
    remainingHours >= 48
      ? `${Math.round(remainingHours / 24)} Days Remaining`
      : `${remainingHours} Hours Remaining`;

  let rerouteHub = null;
  if (riskScore > 60) {
    const lat = input.lat ?? 11.664;
    const lng = input.lng ?? 78.146;
    const sorted = TN_COLD_HUBS.map((h) => ({
      ...h,
      distanceKm: Math.round(distKm(lat, lng, h.lat, h.lng)),
    })).sort((a, b) => a.distanceKm - b.distanceKm);
    rerouteHub = sorted[0] ?? null;
  }

  return {
    mode,
    estimatedCargoTempC,
    safeRangeLabel: profile.label,
    riskScore,
    verdict,
    remainingHours,
    safeWindowLabel,
    rerouteHub,
  };
}
