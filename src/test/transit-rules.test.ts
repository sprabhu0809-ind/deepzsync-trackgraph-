import { beforeEach, describe, expect, it } from "vitest";
import * as auth from "@/services/authService";
import * as db from "@/services/dbService";
import { isWeatherShift } from "@/services/weatherService";
import { buildTransitSeed } from "@/services/transitSeed";
import { analyzeProduceWithGemini, buildMasterQcPrompt } from "@/services/geminiVisionService";
import { checkLoadCompatibility } from "@/utils/darkGapDetector";
import { buildHashChain, verifyHashChain } from "@/utils/hashChain";
import { buildRouteTrack, sampleTrackAtProgress } from "@/utils/routeInterpolation";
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
    expect(db.listCompanies()).toHaveLength(150);
    expect(auth.getCurrentUser()).toBeNull();
    expect(auth.can(null).write).toBe(false);
  });
  it("registration requires a valid email, phone, matching passwords and one of the three roles", () => {
    expect(auth.validateSignup(profile)).toBeNull();
    expect(auth.validateSignup({ ...profile, email: "bad" })).not.toBeNull();
    expect(auth.validateSignup({ ...profile, phone: "12" })).not.toBeNull();
    expect(auth.validateSignup({ ...profile, password: "123" })).not.toBeNull();
    expect(auth.validateSignup({ ...profile, confirm: "mismatch999" })).toBe(
      "Passwords don't match.",
    );
    expect(auth.ROLES).toEqual(["Buyer / Distributor", "Logistics Partner", "QA/QC Inspector"]);
    expect(auth.validateSignup({ ...profile, role: "Invalid role" })).not.toBeNull();
  });
  it("exposes specific Firebase auth error codes and falls back to code/message instead of generic text", () => {
    expect(auth.authErrorMessage({ code: "auth/email-already-in-use" })).toContain(
      "already registered",
    );
    expect(auth.authErrorMessage({ code: "auth/operation-not-allowed" })).toContain(
      "Email/Password sign-up is not enabled",
    );
    expect(auth.authErrorMessage({ code: "auth/configuration-not-found" })).toContain(
      "Firebase API configuration is missing or invalid",
    );
    expect(auth.authErrorMessage({ code: "auth/custom-error", message: "Custom" })).toBe(
      "auth/custom-error",
    );
    expect(auth.authErrorMessage(new Error("Offline failure"))).toBe("Offline failure");
  });
  it("saves and reads localStorage profile fallback cleanly", () => {
    auth.saveLocalProfileFallback("uid-123", { fullName: "Anika Buyer", role: "QA/QC Inspector" });
    expect(auth.readLocalProfileFallback("uid-123")).toMatchObject({
      fullName: "Anika Buyer",
      role: "QA/QC Inspector",
    });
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
describe("150-Company Pan-India & ~675-Truck Fleet Generator", () => {
  it("generates 150 unique companies with unique names, phones, and 4-5 unique trucks each", () => {
    const seed = buildTransitSeed(100000000);
    expect(seed.companies).toHaveLength(150);
    const names = new Set(seed.companies.map((c) => c.name));
    const phones = new Set(seed.companies.map((c) => c.hubManagerPhone));
    const whatsapp = new Set(seed.companies.map((c) => c.whatsappNumber));
    expect(names.size).toBe(150);
    expect(phones.size).toBe(150);
    expect(whatsapp.size).toBe(150);

    const allFleet = seed.companies.flatMap((c) => c.fleet);
    expect(allFleet.length).toBeGreaterThanOrEqual(600);
    expect(allFleet.length).toBeLessThanOrEqual(750);
    expect(new Set(allFleet.map((t) => t.rtoNumber)).size).toBe(allFleet.length);
    expect(new Set(allFleet.map((t) => t.packCode)).size).toBe(allFleet.length);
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
    const stored = JSON.parse(localStorage.getItem("dz_transit_v3") ?? "{}");
    expect(stored.scans[0].code).toBe("PKG-QAQC-8092");
  });

  it("invalid scans do not add history", () => {
    expect(db.recordCnfScan("PKG-QAQC-0000", "Manual lookup", null)).toBe(false);
    expect(db.savedCnfScans(null)).toHaveLength(0);
  });

  it("smooth route interpolation computes distance and bearing along road curves", () => {
    const track = buildRouteTrack([
      [17.464, 78.477],
      [15.828, 78.037],
      [13.069, 80.194],
    ]);
    expect(track.totalKm).toBeGreaterThan(500);
    const mid = sampleTrackAtProgress(track, 50);
    expect(mid.coveredKm).toBeGreaterThan(200);
    expect(mid.bearingDeg).toBeGreaterThanOrEqual(0);
    expect(mid.bearingDeg).toBeLessThan(360);
  });
});
describe("Software-only contamination prevention & real Gemini validation", () => {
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

  it("gemini vision service does not fabricate results when API key is empty", async () => {
    const orig = import.meta.env["VITE_GEMINI_API_KEY"];
    import.meta.env["VITE_GEMINI_API_KEY"] = "";
    const res = await analyzeProduceWithGemini("data:image/jpeg;base64,/9j/4AAQ");
    import.meta.env["VITE_GEMINI_API_KEY"] = orig;
    expect(res.ok).toBe(false);
  });
});
