// Dense OSRM polyline interpolation with cumulative distance & directional bearing.

import { haversineKm } from "./darkGapDetector";

/**
 * Computes initial compass bearing (0–360 deg, 0 = North, 90 = East) from point A to B.
 * @param {number} lat1
 * @param {number} lng1
 * @param {number} lat2
 * @param {number} lng2
 */
export function computeBearingDeg(lat1, lng1, lat2, lng2) {
  const rad = (/** @type {number} */ d) => (d * Math.PI) / 180;
  const deg = (/** @type {number} */ r) => (r * 180) / Math.PI;
  const dLng = rad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(rad(lat2));
  const x =
    Math.cos(rad(lat1)) * Math.sin(rad(lat2)) -
    Math.sin(rad(lat1)) * Math.cos(rad(lat2)) * Math.cos(dLng);
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/**
 * @typedef {{
 *   points: [number, number][],
 *   cumKm: number[],
 *   bearings: number[],
 *   totalKm: number
 * }} RouteTrack
 */

/**
 * Precomputes cumulative Haversine distances and per-segment bearings along a road polyline.
 * @param {[number, number][]} points
 * @returns {RouteTrack}
 */
export function buildRouteTrack(points) {
  if (!points.length) return { points: [], cumKm: [0], bearings: [0], totalKm: 0 };
  const cumKm = [0];
  const bearings = [];
  let acc = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    acc += haversineKm(a[0], a[1], b[0], b[1]);
    cumKm.push(acc);
    bearings.push(computeBearingDeg(a[0], a[1], b[0], b[1]));
  }
  bearings.push(bearings[bearings.length - 1] ?? 0);
  return { points, cumKm, bearings, totalKm: acc };
}

/**
 * Samples a smooth interpolated position and bearing at a percentage (0–100) along the track.
 * @param {RouteTrack} track
 * @param {number} progressPct
 */
export function sampleTrackAtProgress(track, progressPct) {
  const { points, cumKm, bearings, totalKm } = track;
  if (!points.length) {
    return { lat: 0, lng: 0, bearingDeg: 0, coveredKm: 0, remainingKm: 0 };
  }
  const clamped = Math.max(0, Math.min(100, progressPct));
  const targetKm = (clamped / 100) * totalKm;
  if (totalKm <= 0 || points.length === 1) {
    const p = points[0] ?? [0, 0];
    return { lat: p[0], lng: p[1], bearingDeg: 0, coveredKm: 0, remainingKm: 0 };
  }

  let lo = 0;
  let hi = cumKm.length - 2;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if ((cumKm[mid] ?? 0) <= targetKm) lo = mid;
    else hi = mid - 1;
  }

  const startKm = cumKm[lo] ?? 0;
  const endKm = cumKm[lo + 1] ?? startKm;
  const segLen = Math.max(1e-6, endKm - startKm);
  const t = Math.max(0, Math.min(1, (targetKm - startKm) / segLen));
  const a = points[lo] ?? [0, 0];
  const b = points[lo + 1] ?? a;
  const lat = a[0] + (b[0] - a[0]) * t;
  const lng = a[1] + (b[1] - a[1]) * t;
  const bearingDeg = bearings[lo] ?? 0;

  return {
    lat,
    lng,
    bearingDeg,
    coveredKm: Math.round(targetKm),
    remainingKm: Math.max(0, Math.round(totalKm - targetKm)),
  };
}
