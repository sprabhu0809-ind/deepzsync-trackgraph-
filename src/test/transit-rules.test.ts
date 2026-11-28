import { beforeEach, describe, expect, it } from "vitest";
import * as auth from "@/services/authService";
import * as db from "@/services/dbService";
import { isWeatherShift } from "@/services/weatherService";
import { buildTransitSeed } from "@/services/transitSeed";
import { buildMasterQcPrompt } from "@/services/geminiVisionService";
import { checkLoadCompatibility } from "@/utils/darkGapDetector";
import { buildHashChain, verifyHashChain } from "@/utils/hashChain";
import { evaluateThermalDigitalTwin } from "@/utils/thermalDigitalTwin";

const profile = {
  name: "Anika Buyer",
  email: "anika@example.in",
  phone: "9000000001",
  password: "test12345",
  role: "Buyer / Distributor",
  hub: "Chennai Hub",
};
beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  db.resetTransit();
});
describe("Public access and profile rules", () => {
  it("public browsing creates no account or active session", () => {
    expect(db.listCompanies()).toHaveLength(20);
    expect(auth.getCurrentUser()).toBeNull();
    expect(auth.can(null).write).toBe(false);
  });
  it("registration requires a valid email, phone and one of the three roles", () => {
    expect(auth.validateSignup(profile)).toBeNull();
    expect(auth.validateSignup({ ...profile, email: "bad" })).not.toBeNull();
    expect(auth.validateSignup({ ...profile, phone: "12" })).not.toBeNull();
    expect(auth.validateSignup({ ...profile, password: "123" })).not.toBeNull();
    expect(auth.ROLES).toEqual(["Buyer / Distributor", "Logistics Partner", "QA/QC Inspector"]);
    expect(auth.validateSignup({ ...profile, role: "Invalid role" })).not.toBeNull();
  });
  it("weather shift is logged on >=3°C, >=15% humidity, or rain starting", () => {
    const base = { tempC: 30, humidity: 60, condition: "Clear" };
    expect(isWeatherShift(base, { ...base, tempC: 27 })).toBe(true);
    expect(isWeatherShift(base, { ...base, tempC: 28 })).toBe(false);
    expect(isWeatherShift(base, { ...base, humidity: 75 })).toBe(true);
    expect(isWeatherShift(base, { ...base, humidity: 74 })).toBe(false);
    expect(isWeatherShift(base, { ...base, condition: "Rain" })).toBe(true);
  });
  it("rejecting optional consent keeps essential storage on", () => {
    db.saveConsent({ analytics: false, telemetryCache: false });
    expect(db.getConsent()).toMatchObject({
      essential: true,
      analytics: false,
      telemetryCache: false,
    });
  });
  it("accepting consent persists the chosen optional switches", () => {
    db.saveConsent({ analytics: true, telemetryCache: false });
    expect(db.getConsent()).toMatchObject({
      essential: true,
      analytics: true,
      telemetryCache: false,
    });
  });
});
describe("Pan-India QA/QC Pack Code records", () => {
  it("covers all 20 requested origins", () => {
    expect(buildTransitSeed(100000000).companies.map((c) => c.city)).toEqual([
      "Hyderabad",
      "Mumbai",
      "Kolkata",
      "Nashik",
      "Bengaluru",
      "Pune",
      "Nagpur",
      "Vijayawada",
      "Ahmedabad",
      "Kochi",
      "Delhi",
      "Guntur",
      "Indore",
      "Jaipur",
      "Mysuru",
      "Surat",
      "Visakhapatnam",
      "Hubballi",
      "Nellore",
      "Belagavi",
    ]);
  });
  it("every company has a linked shipment ending at its Tamil Nadu destination", () => {
    const seed = buildTransitSeed(100000000);
    for (const c of seed.companies) {
      const s = seed.shipments.find((x) => x.code === c.cnfCode);
      expect(s?.companyId).toBe(c.id);
      expect(s?.stops.at(-1)?.name).toBe(c.destination);
    }
  });
  it("sample QA/QC Pack Codes and legacy CNF aliases resolve to shipments", () => {
    for (const code of ["PKG-QAQC-8092", "PKG-QAQC-4410", "PKG-QAQC-7735", "PKG-QAQC-2094"])
      expect(db.getShipment(code)?.code).toBe(code);
    expect(db.getShipment("CNF-HYD-TN-8092")?.code).toBe("PKG-QAQC-8092");
  });
  it("scanning saves an account-specific history row to storage", () => {
    expect(db.recordCnfScan("pkg-qaqc-8092", "2-Phone Tap Simulation", "user-1")).toBe(true);
    expect(db.savedCnfScans("user-1")[0]).toMatchObject({
      code: "PKG-QAQC-8092",
      method: "2-Phone Tap Simulation",
    });
    expect(db.savedCnfScans("user-2")).toHaveLength(0);
    const stored = JSON.parse(localStorage.getItem("dz_transit_v2") ?? "{}");
    expect(stored.scans[0].code).toBe("PKG-QAQC-8092");
  });
  it("invalid scans do not add history", () => {
    expect(db.recordCnfScan("PKG-QAQC-0000", "Manual lookup", null)).toBe(false);
    expect(db.savedCnfScans(null)).toHaveLength(0);
  });
  it("movement advances and stops at delivery", () => {
    const s = db.getShipment("PKG-QAQC-8092");
    expect(s?.progress).toBe(54);
    db.advanceShipment("PKG-QAQC-8092");
    expect(s?.progress).toBe(56);
    for (let i = 0; i < 50; i++) db.advanceShipment("PKG-QAQC-8092");
    expect(s?.progress).toBe(100);
    expect(s?.speed).toBe(0);
  });
});
describe("Software-only contamination prevention engines", () => {
  it("thermal digital twin recommends TN cold-hub reroute when risk exceeds 60%", () => {
    const res = evaluateThermalDigitalTwin({
      ambientTempC: 39,
      humidity: 82,
      truckType: "Open",
      transitHours: 24,
      category: "Leafy Greens",
      lat: 11.66,
      lng: 78.14,
    });
    expect(res.riskScore).toBeGreaterThan(60);
    expect(res.rerouteHub).not.toBeNull();
    expect(res.verdict).toBe("CONTAMINATED — REJECT");
  });
  it("cross-contamination load guard flags ethylene and soil conflicts", () => {
    expect(checkLoadCompatibility(["Bananas", "Leafy Greens"]).safe).toBe(false);
    expect(checkLoadCompatibility(["Onions", "Fresh Milk"]).safe).toBe(false);
    expect(checkLoadCompatibility(["Rice", "Dry Chillies"]).safe).toBe(true);
  });
  it("SHA-256 hash chain detects tampering at Stop #2", async () => {
    const records = [
      { id: "s1", label: "Stop 1", at: 1000, tempC: 6, location: "Origin" },
      { id: "s2", label: "Stop 2", at: 2000, tempC: 7, location: "Toll" },
    ];
    const chain = await buildHashChain(records);
    expect((await verifyHashChain(chain, records)).valid).toBe(true);
    const tampered = [records[0]!, { ...records[1]!, tempC: 21 }];
    const check = await verifyHashChain(chain, tampered);
    expect(check.valid).toBe(false);
    expect(check.brokenAtStop).toBe(2);
  });
  it("1-click recall quarantines batch and downstream Tamil Nadu child batches", () => {
    const rec = db.triggerBatchRecall("PKG-QAQC-8092", "QA Inspector");
    expect(rec).not.toBeNull();
    const s = db.getShipment("PKG-QAQC-8092");
    expect(s?.quarantined).toBe(true);
    expect(s?.qcStatus).toBe("QUARANTINED");
    expect(s?.childBatches.every((b) => b.status === "QUARANTINED")).toBe(true);
  });
  it("master prompt builder formats vision and corridor QA/QC prompts", () => {
    const p1 = buildMasterQcPrompt({ mode: "vision", produceName: "Tomatoes (Grade A)" });
    expect(p1).toContain("TrackGraph Master QA/QC");
    expect(p1).toContain("Tomatoes (Grade A)");
    const p2 = buildMasterQcPrompt({
      mode: "corridor",
      produceName: "Leafy Greens",
      originCity: "Hyderabad",
      destinationHub: "Chennai Koyambedu",
      gpsOff: true,
    });
    expect(p2).toContain("Hyderabad -> Chennai Koyambedu");
    expect(p2).toContain("Dark-Gap");
  });
});
