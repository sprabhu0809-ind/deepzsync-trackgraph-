import {
  generatePanIndiaCompanies,
  type FleetTruck,
  type GeneratedCompany,
} from "@/data/panIndiaCompaniesGenerator";

export type TransitStop = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  arrival: number;
  departure: number;
  duration: number;
  tempC: number;
  note: string;
  by: string;
  kind: string;
};
export type WeatherShift = {
  id: string;
  stopIndex: number;
  at: number;
  condition: string;
  tempC: number;
  humidity: number;
  wind: number;
  rain: number;
  insideC: number;
  impact: string;
};
export type TransitEvent = {
  id: string;
  at: number;
  type: string;
  title: string;
  note: string;
  location: string;
};
export type Company = GeneratedCompany;
export type ChildBatch = {
  code: string;
  hub: string;
  weightKg: number;
  status: "ACTIVE" | "QUARANTINED";
};
export type VisionEvidence = {
  id: string;
  at: number;
  by: string;
  qcScore: number;
  condition: string;
  moldRisk: string;
  defects?: string;
  moisturePercent?: number;
  safeWindow?: string;
  summary: string;
  recommendation: string;
  source: string;
  previewUrl?: string;
};
export type Shipment = {
  code: string;
  legacyCode: string;
  companyId: string;
  number: string;
  driver: string;
  driverPhone: string;
  type: string;
  variantIndex: number;
  weightKg: number;
  highway: string;
  totalKm: number;
  progress: number;
  speed: number;
  departedAt: number;
  eta: number;
  qaScore: number;
  qaProtocol: string;
  qcScore: number;
  qcStatus: "QC PASSED — SAFE" | "WASH & INSPECT" | "CONTAMINATED — REJECT" | "QUARANTINED";
  safeWindowHours: number;
  parentBatchId: string;
  childBatches: ChildBatch[];
  quarantined: boolean;
  visionChecks: VisionEvidence[];
  stops: TransitStop[];
  weather: WeatherShift[];
  events: TransitEvent[];
};
export type ScanRecord = {
  id: string;
  code: string;
  at: number;
  method: string;
  userId: string | null;
};
export type RecallRecord = {
  id: string;
  packCode: string;
  parentBatchId: string;
  affectedHubs: string[];
  by: string;
  reason: string;
  at: number;
};
export type TransitDb = {
  companies: Company[];
  shipments: Shipment[];
  scans: ScanRecord[];
  recalls: RecallRecord[];
};

const TN_HUB_LIST = [
  "Chennai Koyambedu",
  "Coimbatore",
  "Madurai",
  "Trichy",
  "Salem",
  "Oddanchatram",
  "Erode",
  "Tirunelveli",
];

const SOUTHERN_STOPS = [
  "Kurnool Toll Plaza",
  "Anantapur Cold-Chain Check",
  "Krishnagiri Border Checkpost",
  "Salem Transit Hub",
];

const LEGACY_PREFIXES: Record<string, string> = {
  "PKG-QAQC-8092": "CNF-HYD-TN-8092",
  "PKG-QAQC-4410": "CNF-MUM-TN-4410",
  "PKG-QAQC-7735": "CNF-KOL-TN-7735",
  "PKG-QAQC-2094": "CNF-NSK-TN-2094",
};

function buildShipmentFromTruck(t: FleetTruck, comp: Company, index: number): Shipment {
  const names =
    t.originCity === "Hyderabad"
      ? [t.originAddress, ...SOUTHERN_STOPS, t.destinationHub]
      : [
          t.originAddress,
          `${t.originCity} Highway Toll Plaza`,
          "Interstate Border Checkpost",
          "Cold-Chain Inspection Bay",
          `${t.destinationHub} Transit Approach`,
          t.destinationHub,
        ];

  const stops: TransitStop[] = names.map((name, k) => {
    const fraction = k / 5;
    const arrival = t.departedAt + k * 3 * 3600_000;
    return {
      id: `${t.packCode}-stop-${k}`,
      name,
      lat: t.originLat + (t.destLat - t.originLat) * fraction,
      lng: t.originLng + (t.destLng - t.originLng) * fraction,
      arrival,
      departure: arrival + (k === 0 ? 60 : k === 5 ? 0 : 42) * 60_000,
      duration: k === 0 ? 60 : k === 5 ? 0 : 42,
      tempC: t.cabinTempC + (k % 2),
      note:
        k === 0
          ? "Grade-A load sealed; NFC Pack Code paired to vehicle."
          : k === 5
            ? "Planned receiver QA/QC verification and cold-bay unloading."
            : "Seal intact. Cold-check, fuel and cargo hygiene verified.",
      by: k % 2 ? "Driver verification" : "QA/QC Inspector",
      kind:
        k === 0
          ? "Origin loading"
          : k === 5
            ? "Destination"
            : k === 3
              ? "Cold-chain inspection"
              : "Checkpoint",
    };
  });

  const weather: WeatherShift[] = [
    {
      condition: "Clear & dry",
      tempC: 31,
      humidity: 44,
      wind: 12,
      rain: 5,
      insideC: t.cabinTempC,
      impact: "Stable reefer cooling. No freshness penalty.",
    },
    {
      condition: "Humid monsoon gust",
      tempC: 26,
      humidity: 84,
      wind: 18,
      rain: 76,
      insideC: t.cabinTempC + 1,
      impact: "Humidity spike detected; door seals checked and ventilation adjusted.",
    },
    {
      condition: "High heat advisory",
      tempC: 37,
      humidity: 38,
      wind: 14,
      rain: 2,
      insideC: t.cabinTempC + 2,
      impact: "Reefer cooling auto-boosted. Inside cargo remains within safe limits.",
    },
    {
      condition: "Cool coastal breeze",
      tempC: 25,
      humidity: 66,
      wind: 9,
      rain: 12,
      insideC: t.cabinTempC,
      impact: "Cooling demand reduced. Cargo freshness stable.",
    },
  ].map((w, k) => ({
    ...w,
    id: `${t.packCode}-weather-${k}`,
    stopIndex: k,
    at: t.departedAt + k * 3 * 3600_000 + 1800_000,
  }));

  const qaScore = comp.catalog[0]?.score ?? 95;
  const qcScore = 94 - (index % 5);
  const childHub1 = TN_HUB_LIST[(index + 1) % TN_HUB_LIST.length] ?? "Coimbatore";
  const childHub2 = TN_HUB_LIST[(index + 2) % TN_HUB_LIST.length] ?? "Madurai";

  return {
    code: t.packCode,
    legacyCode: LEGACY_PREFIXES[t.packCode] ?? t.packCode,
    companyId: comp.id,
    number: t.rtoNumber,
    driver: t.driverName,
    driverPhone: t.driverPhone,
    type: t.truckType,
    variantIndex: t.variantIndex,
    weightKg: t.weightKg,
    highway: t.highway,
    totalKm: t.totalKm,
    progress: t.progress,
    speed: t.speed,
    departedAt: t.departedAt,
    eta: t.eta,
    qaScore,
    qaProtocol: comp.fssaiCertId,
    qcScore,
    qcStatus: "QC PASSED — SAFE",
    safeWindowHours: 144 - (index % 3) * 24,
    parentBatchId: `FARM-${comp.stateCode}-${1000 + index}`,
    childBatches: [
      {
        code: `${t.packCode}-A`,
        hub: t.destinationHub,
        weightKg: Math.round(t.weightKg * 0.55),
        status: "ACTIVE",
      },
      {
        code: `${t.packCode}-B`,
        hub: childHub1,
        weightKg: Math.round(t.weightKg * 0.25),
        status: "ACTIVE",
      },
      {
        code: `${t.packCode}-C`,
        hub: childHub2,
        weightKg: Math.round(t.weightKg * 0.2),
        status: "ACTIVE",
      },
    ],
    quarantined: false,
    visionChecks: [],
    stops,
    weather,
    events: [
      ...stops.slice(0, 3).map((s) => ({
        id: `${s.id}-log`,
        at: s.arrival,
        type: "Stop",
        title: s.kind,
        note: s.note,
        location: s.name,
      })),
      ...weather.slice(0, 3).map((w) => ({
        id: `${w.id}-log`,
        at: w.at,
        type: "Weather",
        title: w.condition,
        note: w.impact,
        location: stops[w.stopIndex]?.name ?? t.originCity,
      })),
      {
        id: `${t.packCode}-paired`,
        at: t.departedAt,
        type: "NFC",
        title: "QA/QC Pack Code paired & dispatch verified",
        note: `NFC Pack Code paired to ${t.rtoNumber} (${t.truckType}).`,
        location: t.originAddress,
      },
    ].sort((a, b) => a.at - b.at),
  };
}

export function buildTransitSeed(now = Date.now()): TransitDb {
  const { companies, allTrucks } = generatePanIndiaCompanies(now);
  const compMap = new Map(companies.map((c) => [c.id, c]));
  const shipments: Shipment[] = [];
  allTrucks.forEach((t, idx) => {
    const comp = compMap.get(t.companyId);
    if (comp) shipments.push(buildShipmentFromTruck(t, comp, idx));
  });
  return { companies, shipments, scans: [], recalls: [] };
}
