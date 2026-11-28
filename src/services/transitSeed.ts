// Synthetic operators attached to real Indian market locations; never verified business identities.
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
export type Company = {
  id: string;
  name: string;
  initials: string;
  city: string;
  state: string;
  address: string;
  destination: string;
  category: string;
  products: string[];
  about: string;
  capacity: number;
  dailyTonnes: number;
  certification: string;
  managerPhone: string | null;
  dispatchPhone: string | null;
  cnfCode: string;
  catalog: {
    name: string;
    batch: string;
    grade: string;
    packaging: string;
    harvestedAt: number;
    score: number;
  }[];
};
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
  type: string;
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

const ORIGINS: [
  string,
  string,
  string,
  string,
  string,
  number,
  number,
  string[],
  string,
  string,
  string,
  number,
][] = [
  [
    "HYD",
    "Hyderabad",
    "Telangana",
    "Bowenpally Vegetable Market",
    "Chennai Koyambedu",
    17.464,
    78.477,
    ["Fresh Vegetables", "Leafy Greens"],
    "Vegetables",
    "TS-09-UC-4412",
    "8092",
    740,
  ],
  [
    "MUM",
    "Mumbai",
    "Maharashtra",
    "Vashi APMC Market, Navi Mumbai",
    "Coimbatore",
    19.074,
    73.006,
    ["Seasonal Fruits", "Fresh Vegetables"],
    "Fruits",
    "MH-43-BG-8821",
    "4410",
    1320,
  ],
  [
    "KOL",
    "Kolkata",
    "West Bengal",
    "Koley Market, Howrah Agro Corridor",
    "Chennai Koyambedu",
    22.579,
    88.345,
    ["Potatoes", "Seasonal Fruits"],
    "Vegetables",
    "WB-11-D-9023",
    "7735",
    1670,
  ],
  [
    "NSK",
    "Nashik",
    "Maharashtra",
    "Lasalgaon Onion Market",
    "Oddanchatram",
    20.143,
    74.238,
    ["Red Onions", "Grapes"],
    "Onions",
    "MH-15-HG-2094",
    "2094",
    1410,
  ],
  [
    "BLR",
    "Bengaluru",
    "Karnataka",
    "Yeshwanthpur APMC Yard",
    "Salem",
    13.023,
    77.55,
    ["Tomatoes", "Leafy Greens"],
    "Vegetables",
    "KA-02-AB-5108",
    "5108",
    210,
  ],
  [
    "PUN",
    "Pune",
    "Maharashtra",
    "Gultekdi Market Yard",
    "Coimbatore",
    18.483,
    73.868,
    ["Pomegranates", "Fresh Vegetables"],
    "Fruits",
    "MH-12-PQ-6214",
    "6214",
    1180,
  ],
  [
    "NGP",
    "Nagpur",
    "Maharashtra",
    "Kalamna Agricultural Market",
    "Trichy",
    21.17,
    79.145,
    ["Oranges", "Fresh Vegetables"],
    "Fruits",
    "MH-31-DS-3107",
    "3107",
    1420,
  ],
  [
    "VJA",
    "Vijayawada",
    "Andhra Pradesh",
    "Gollapudi Agri Market",
    "Chennai Koyambedu",
    16.538,
    80.576,
    ["Bananas", "Fresh Vegetables"],
    "Vegetables",
    "AP-16-TR-8206",
    "8206",
    450,
  ],
  [
    "AMD",
    "Ahmedabad",
    "Gujarat",
    "Naroda Fruit & Vegetable Market",
    "Madurai",
    23.068,
    72.655,
    ["Seasonal Fruits", "Potatoes"],
    "Fruits",
    "GJ-01-CT-1902",
    "1902",
    2090,
  ],
  [
    "KOC",
    "Kochi",
    "Kerala",
    "Ernakulam Produce & Spice Market",
    "Coimbatore",
    9.981,
    76.299,
    ["Spices", "Coconuts"],
    "Spices",
    "KL-07-AG-6602",
    "6602",
    190,
  ],
  [
    "DEL",
    "Delhi",
    "Delhi",
    "Azadpur Mandi",
    "Salem",
    28.715,
    77.174,
    ["Apples", "Potatoes"],
    "Fruits",
    "DL-01-GC-1712",
    "1712",
    2470,
  ],
  [
    "GNT",
    "Guntur",
    "Andhra Pradesh",
    "Guntur Mirchi Yard",
    "Trichy",
    16.291,
    80.417,
    ["Dry Chillies", "Spices"],
    "Spices",
    "AP-07-CF-2514",
    "2514",
    650,
  ],
  [
    "IND",
    "Indore",
    "Madhya Pradesh",
    "Choithram Fruit & Vegetable Mandi",
    "Madurai",
    22.676,
    75.85,
    ["Onions", "Garlic"],
    "Onions",
    "MP-09-HH-4301",
    "4301",
    1840,
  ],
  [
    "JAI",
    "Jaipur",
    "Rajasthan",
    "Muhana Fruit & Vegetable Mandi",
    "Chennai Koyambedu",
    26.807,
    75.747,
    ["Potatoes", "Fresh Vegetables"],
    "Vegetables",
    "RJ-14-GA-5408",
    "5408",
    2160,
  ],
  [
    "MYS",
    "Mysuru",
    "Karnataka",
    "Bandipalya APMC Market",
    "Oddanchatram",
    12.261,
    76.652,
    ["Leafy Greens", "Beans"],
    "Leafy Greens",
    "KA-09-CT-4701",
    "4701",
    320,
  ],
  [
    "SUR",
    "Surat",
    "Gujarat",
    "Sardar Market APMC",
    "Coimbatore",
    21.187,
    72.877,
    ["Bananas", "Mangoes"],
    "Fruits",
    "GJ-05-BT-6801",
    "6801",
    1610,
  ],
  [
    "VSK",
    "Visakhapatnam",
    "Andhra Pradesh",
    "Gnanapuram Wholesale Market",
    "Chennai Koyambedu",
    17.725,
    83.294,
    ["Fresh Vegetables", "Bananas"],
    "Vegetables",
    "AP-31-TX-7304",
    "7304",
    800,
  ],
  [
    "HUB",
    "Hubballi",
    "Karnataka",
    "Amargol APMC Yard",
    "Salem",
    15.389,
    75.093,
    ["Onions", "Fresh Vegetables"],
    "Onions",
    "KA-25-AR-8902",
    "8902",
    650,
  ],
  [
    "NEL",
    "Nellore",
    "Andhra Pradesh",
    "Nellore Agricultural Market",
    "Trichy",
    14.443,
    79.986,
    ["Rice", "Fresh Vegetables"],
    "Grains",
    "AP-26-TQ-9007",
    "9007",
    480,
  ],
  [
    "BEL",
    "Belagavi",
    "Karnataka",
    "Belagavi APMC Market Yard",
    "Madurai",
    15.886,
    74.517,
    ["Potatoes", "Leafy Greens"],
    "Vegetables",
    "KA-22-DF-3804",
    "3804",
    1010,
  ],
];
const DEST: Record<string, [number, number]> = {
  "Chennai Koyambedu": [13.069, 80.194],
  Coimbatore: [11.017, 76.956],
  Madurai: [9.925, 78.12],
  Trichy: [10.791, 78.705],
  Salem: [11.664, 78.146],
  Oddanchatram: [10.485, 77.751],
};
const southern = [
  "Kurnool Toll Plaza",
  "Anantapur Cold-Chain Check",
  "Krishnagiri Border Checkpost",
  "Salem Transit Hub",
];
const drivers = [
  "Ramesh Kumar",
  "Vijay Patil",
  "Subhas Das",
  "Sanjay More",
  "Karthik S",
  "Ajay Jadhav",
];
const TN_HUB_LIST = [
  "Chennai Koyambedu",
  "Coimbatore",
  "Madurai",
  "Trichy",
  "Salem",
  "Oddanchatram",
];

export function buildTransitSeed(now = Date.now()): TransitDb {
  const companies: Company[] = [];
  const shipments: Shipment[] = [];
  ORIGINS.forEach(
    (
      [
        prefix,
        city,
        state,
        address,
        destination,
        lat,
        lng,
        products,
        category,
        number,
        suffix,
        totalKm,
      ],
      i,
    ) => {
      const id = city.toLowerCase();
      const code = `PKG-QAQC-${suffix}`;
      const legacyCode = `CNF-${prefix}-TN-${suffix}`;
      const departedAt = now - 12 * 3600000;
      const end = DEST[destination] ?? [13.069, 80.194];
      const names =
        city === "Hyderabad"
          ? [address, ...southern, destination]
          : [
              address,
              `${city} Highway Toll Plaza`,
              "Interstate Border Checkpost",
              "Cold-Chain Inspection Bay",
              `${destination} Transit Approach`,
              destination,
            ];
      const stops = names.map((name, k) => {
        const fraction = k / 5;
        const arrival = departedAt + k * 3 * 3600000;
        return {
          id: `${code}-stop-${k}`,
          name,
          lat: lat + (end[0] - lat) * fraction,
          lng: lng + (end[1] - lng) * fraction,
          arrival,
          departure: arrival + (k === 0 ? 60 : k === 5 ? 0 : 42) * 60000,
          duration: k === 0 ? 60 : k === 5 ? 0 : 42,
          tempC: 6 + (k % 3),
          note:
            k === 0
              ? "Grade-A load sealed; tag paired to shipment."
              : k === 5
                ? "Planned receiver verification and unloading."
                : "Seal intact. Cold-check, fuel and cargo inspection recorded.",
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
      const weather = [
        {
          condition: "Clear & dry",
          tempC: 31,
          humidity: 42,
          wind: 12,
          rain: 5,
          insideC: 6,
          impact: "Stable reefer cooling. No freshness penalty.",
        },
        {
          condition: "Light rain",
          tempC: 26,
          humidity: 84,
          wind: 18,
          rain: 78,
          insideC: 7,
          impact: "Humidity spike detected; door seals checked and ventilation adjusted.",
        },
        {
          condition: "High heat advisory",
          tempC: 36,
          humidity: 38,
          wind: 14,
          rain: 2,
          insideC: 8,
          impact: "Reefer cooling auto-boosted. Inside temperature remains within safe range.",
        },
        {
          condition: "Cool evening breeze",
          tempC: 25,
          humidity: 65,
          wind: 9,
          rain: 12,
          insideC: 6,
          impact: "Cooling demand reduced. Cargo freshness stable.",
        },
      ].map((w, k) => ({
        ...w,
        id: `${code}-weather-${k}`,
        stopIndex: k,
        at: departedAt + k * 3 * 3600000 + 1800000,
      }));
      companies.push({
        id,
        name: `${city} Fresh Hub Collective`,
        initials: prefix,
        city,
        state,
        address,
        destination,
        category,
        products,
        about: `A regional ${products.join(" and ").toLowerCase()} consolidation operator on the ${city}–${destination} corridor, serving Tamil Nadu wholesale markets with graded, traceable produce.`,
        capacity: 120 + i * 15,
        dailyTonnes: 24 + i * 2,
        certification: "Cold-chain QA/QC compliance — sample record",
        managerPhone: `+91 98400 10${String(i).padStart(2, "0")}1`,
        dispatchPhone: `+91 98400 20${String(i).padStart(2, "0")}2`,
        cnfCode: code,
        catalog: products.map((name, k) => ({
          name,
          batch: `${prefix}-${402 + i * 7 + k}`,
          grade: "Grade A",
          packaging: k ? "10 kg ventilated crates" : "25 kg food-grade mesh / crates",
          harvestedAt: departedAt - (12 + k * 2) * 3600000,
          score: 96 - (i % 4),
        })),
      });
      const qaScore = 96 - (i % 4);
      const qcScore = 95 - (i % 5);
      const childHub1 = TN_HUB_LIST[(i + 1) % TN_HUB_LIST.length] ?? "Coimbatore";
      const childHub2 = TN_HUB_LIST[(i + 2) % TN_HUB_LIST.length] ?? "Madurai";
      shipments.push({
        code,
        legacyCode,
        companyId: id,
        number,
        driver: drivers[i % drivers.length] ?? "Ramesh Kumar",
        type: "14-Ton Refrigerated Reefer",
        weightKg: 8400 + i * 170,
        highway: ["NH-44", "NH-48", "NH-16"][i % 3] ?? "NH-44",
        totalKm,
        progress: 54 + (i % 4) * 3,
        speed: 54 + (i % 9),
        departedAt,
        eta: now + 6 * 3600000,
        qaScore,
        qaProtocol: "FSSAI & Cold-Chain Hygiene Verified",
        qcScore,
        qcStatus: "QC PASSED — SAFE",
        safeWindowHours: 144 - (i % 3) * 24,
        parentBatchId: `FARM-${prefix}-${1000 + i}`,
        childBatches: [
          {
            code: `${code}-A`,
            hub: destination,
            weightKg: Math.round((8400 + i * 170) * 0.55),
            status: "ACTIVE",
          },
          {
            code: `${code}-B`,
            hub: childHub1,
            weightKg: Math.round((8400 + i * 170) * 0.25),
            status: "ACTIVE",
          },
          {
            code: `${code}-C`,
            hub: childHub2,
            weightKg: Math.round((8400 + i * 170) * 0.2),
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
            location: stops[w.stopIndex]?.name ?? city,
          })),
          {
            id: `${code}-paired`,
            at: departedAt,
            type: "NFC",
            title: "QA/QC Pack Code paired & dispatch verified",
            note: "NFC Pack Code matched to sealed load.",
            location: address,
          },
        ].sort((a, b) => a.at - b.at),
      });
    },
  );
  return { companies, shipments, scans: [], recalls: [] };
}
