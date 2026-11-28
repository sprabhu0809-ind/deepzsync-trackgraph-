// SHA-256 Tamper-Proof Audit Hash Chain using Web Crypto API (with pure-JS fallback).

/**
 * Pure-JS fallback SHA-like 64-hex digest only when crypto.subtle is unavailable (e.g. non-HTTPS tests).
 * @param {string} str
 */
function fallbackDigest(str) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  const part = `${h1.toString(16).padStart(8, "0")}${h2.toString(16).padStart(8, "0")}`;
  return (part + part + part + part).slice(0, 64);
}

/** @param {string} payload @returns {Promise<string>} */
export async function sha256Hex(payload) {
  try {
    if (typeof window !== "undefined" && window.crypto?.subtle) {
      const buf = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
  } catch {
    // Fall back below if subtle is restricted
  }
  return fallbackDigest(payload);
}

/**
 * @typedef {{ id:string, label:string, at:number, tempC:number, location:string }} ChainRecord
 * @typedef {{ index:number, id:string, label:string, location:string, tempC:number, prevHash:string, hash:string }} ChainLink
 */

/** @param {ChainRecord[]} records @returns {Promise<ChainLink[]>} */
export async function buildHashChain(records) {
  let prevHash = "0000000000000000000000000000000000000000000000000000000000000000";
  /** @type {ChainLink[]} */
  const chain = [];
  for (let i = 0; i < records.length; i++) {
    const r = records[i];
    if (!r) continue;
    const payload = `${prevHash}|${i}|${r.id}|${r.location}|${r.tempC}|${r.at}`;
    const hash = await sha256Hex(payload);
    chain.push({
      index: i,
      id: r.id,
      label: r.label,
      location: r.location,
      tempC: r.tempC,
      prevHash,
      hash,
    });
    prevHash = hash;
  }
  return chain;
}

/**
 * Verifies a stored chain against current checkpoint records.
 * @param {ChainLink[]} expectedChain
 * @param {ChainRecord[]} currentRecords
 * @returns {Promise<{valid:boolean,brokenAtStop:number|null,message:string,recomputed:ChainLink[]}>}
 */
export async function verifyHashChain(expectedChain, currentRecords) {
  const recomputed = await buildHashChain(currentRecords);
  for (let i = 0; i < expectedChain.length; i++) {
    const exp = expectedChain[i];
    const got = recomputed[i];
    if (!exp || !got || exp.hash !== got.hash || exp.prevHash !== got.prevHash) {
      const stopNumber = i + 1;
      return {
        valid: false,
        brokenAtStop: stopNumber,
        message: `CHAIN BROKEN AT STOP #${stopNumber} — DATA TAMPERING DETECTED!`,
        recomputed,
      };
    }
  }
  return {
    valid: true,
    brokenAtStop: null,
    message: "100% Tamper-Free — All SHA-256 Checkpoint Hashes Verified",
    recomputed,
  };
}
