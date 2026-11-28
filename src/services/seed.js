// Synthetic seed data shaped as Firestore collections:
// partners, vehicles, batches, nfcScans, alerts. Built at call time so timestamps stay fresh.

export const HUBS = ["Chennai Hub", "Coimbatore Hub", "Madurai Hub", "Trichy Hub"];
export const CATEGORIES = ["Organic Farms", "Bulk Produce", "Cold-Chain", "Dairy & Perishables"];
export const STATUSES = ["Loading", "In Transit", "At Checkpoint", "Delivered"];

/** status -> progress % and index of the last reached stop */
export const STATUS_META = {
  Loading: { progress: 15, stop: 0 },
  "In Transit": { progress: 55, stop: 1 },
  "At Checkpoint": { progress: 75, stop: 2 },
  Delivered: { progress: 100, stop: 3 },
};

const P = [
  [
    "A1 Organic Farms",
    "042",
    "Chennai Hub",
    "Chennai, TN",
    "Organic Farms",
    "Tomatoes, Leafy Greens",
    4.9,
  ],
  [
    "Cauvery Bulk Produce",
    "088",
    "Trichy Hub",
    "Trichy, TN",
    "Bulk Produce",
    "Onions, Bananas",
    4.9,
  ],
  [
    "Kongu Cold Logistics",
    "104",
    "Coimbatore Hub",
    "Erode, TN",
    "Cold-Chain",
    "Reefer storage, Turmeric",
    4.9,
  ],
  [
    "Nilgiri Fresh Exports",
    "119",
    "Coimbatore Hub",
    "Ooty, TN",
    "Organic Farms",
    "Carrots, Cabbage, Tea",
    4.8,
  ],
  [
    "Green Valley Farms",
    "120",
    "Coimbatore Hub",
    "Coimbatore, TN",
    "Organic Farms",
    "Beans, Capsicum",
    4.8,
  ],
  ["Delta Agro Transit", "132", "Trichy Hub", "Kumbakonam, TN", "Cold-Chain", "Paddy, Pulses", 4.7],
  [
    "Vaigai Dairy Co-op",
    "145",
    "Madurai Hub",
    "Madurai, TN",
    "Dairy & Perishables",
    "Milk, Curd, Paneer",
    4.8,
  ],
  [
    "Marina Fresh Foods",
    "151",
    "Chennai Hub",
    "Chennai, TN",
    "Dairy & Perishables",
    "Seafood, Eggs",
    4.6,
  ],
  [
    "Palani Hills Produce",
    "163",
    "Madurai Hub",
    "Palani, TN",
    "Bulk Produce",
    "Guava, Gooseberry",
    4.5,
  ],
  [
    "Tamirabarani Agro",
    "170",
    "Madurai Hub",
    "Tirunelveli, TN",
    "Organic Farms",
    "Bananas, Coconuts",
    4.7,
  ],
  [
    "Kaveri Delta Rice Mills",
    "178",
    "Trichy Hub",
    "Thanjavur, TN",
    "Bulk Produce",
    "Ponni Rice",
    4.6,
  ],
  [
    "Pollachi Coconut Growers",
    "185",
    "Coimbatore Hub",
    "Pollachi, TN",
    "Bulk Produce",
    "Tender Coconut, Copra",
    4.5,
  ],
  [
    "Chola Cold Storage",
    "192",
    "Chennai Hub",
    "Sriperumbudur, TN",
    "Cold-Chain",
    "Frozen Veg, Fruits",
    5.0,
  ],
  [
    "Meenakshi Fresh Mart",
    "201",
    "Madurai Hub",
    "Madurai, TN",
    "Dairy & Perishables",
    "Ghee, Butter",
    4.8,
  ],
  [
    "Anna Nagar Greens",
    "214",
    "Chennai Hub",
    "Chennai, TN",
    "Organic Farms",
    "Microgreens, Herbs",
    4.9,
  ],
  [
    "Salem Mango Traders",
    "226",
    "Coimbatore Hub",
    "Salem, TN",
    "Bulk Produce",
    "Mangoes, Tapioca",
    4.6,
  ],
  ["Hosur Flower & Veg", "233", "Chennai Hub", "Hosur, TN", "Cold-Chain", "Roses, Exotic Veg", 4.7],
  [
    "Thanjavur Farmers Collective",
    "247",
    "Trichy Hub",
    "Thanjavur, TN",
    "Organic Farms",
    "Brinjal, Okra",
    4.8,
  ],
  [
    "Ooty Dairy Fresh",
    "255",
    "Coimbatore Hub",
    "Ooty, TN",
    "Dairy & Perishables",
    "Cheese, Milk",
    4.9,
  ],
  [
    "Ramnad Chilli Exports",
    "268",
    "Madurai Hub",
    "Ramanathapuram, TN",
    "Bulk Produce",
    "Dry Chilli",
    4.5,
  ],
];

const V = [
  [
    "AP-03-X-1234",
    "Shankar",
    "042",
    "Chennai Hub",
    "Reefer Truck · 10T",
    "In Transit",
    ["Chennai Warehouse", "Vandalur Toll Gate", "Trichy Transit Hub", "Madurai Market"],
    24,
    85,
  ],
  [
    "TN-38-CL-4092",
    "Karthik",
    "104",
    "Coimbatore Hub",
    "Reefer Truck · 12T",
    "Loading",
    ["Erode Cold Store", "Perundurai Toll Gate", "Karur Transit Hub", "Trichy Market"],
    6,
    90,
  ],
  [
    "TN-01-Y-5678",
    "Kumar",
    "088",
    "Trichy Hub",
    "Reefer Van · 6T",
    "Loading",
    ["Trichy Warehouse", "Thuvarankurichi Toll", "Melur Transit Hub", "Madurai Market"],
    12,
    88,
  ],
  [
    "TN-59-AZ-2210",
    "Murugan",
    "145",
    "Madurai Hub",
    "Dairy Tanker · 8KL",
    "In Transit",
    ["Madurai Dairy Plant", "Kappalur Toll Gate", "Dindigul Transit Hub", "Coimbatore DC"],
    4,
    92,
  ],
  [
    "TN-09-BQ-7781",
    "Ravi",
    "151",
    "Chennai Hub",
    "Reefer Truck · 8T",
    "At Checkpoint",
    ["Chennai Port CFS", "Sriperumbudur Toll", "Vellore Transit Hub", "Bengaluru DC"],
    8,
    87,
  ],
  [
    "TN-45-CK-3304",
    "Selvam",
    "132",
    "Trichy Hub",
    "Reefer Truck · 10T",
    "Delivered",
    ["Kumbakonam Yard", "Samayapuram Toll", "Villupuram Hub", "Chennai Koyambedu"],
    10,
    86,
  ],
  [
    "TN-37-DM-9012",
    "Arjun",
    "119",
    "Coimbatore Hub",
    "Reefer Van · 4T",
    "In Transit",
    ["Ooty Collection Point", "Mettupalayam Toll", "Coimbatore Hub", "Kochi Export Yard"],
    9,
    91,
  ],
  [
    "TN-58-EP-4410",
    "Bala",
    "163",
    "Madurai Hub",
    "Open Body · 9T",
    "Loading",
    ["Palani Yard", "Oddanchatram Toll", "Dindigul Hub", "Madurai Market"],
    22,
    80,
  ],
  [
    "TN-22-FR-6650",
    "Dinesh",
    "192",
    "Chennai Hub",
    "Reefer Truck · 14T",
    "In Transit",
    ["Chola Cold Storage", "Paranur Toll Gate", "Tindivanam Hub", "Puducherry DC"],
    3,
    90,
  ],
  [
    "TN-48-GT-1178",
    "Ganesh",
    "178",
    "Trichy Hub",
    "Grain Carrier · 16T",
    "Delivered",
    ["Thanjavur Mills", "Vallam Toll", "Trichy Hub", "Madurai Wholesale"],
    20,
    82,
  ],
  [
    "TN-41-HV-5523",
    "Prakash",
    "185",
    "Coimbatore Hub",
    "Open Body · 10T",
    "At Checkpoint",
    ["Pollachi Yard", "Kinathukadavu Toll", "Coimbatore Hub", "Tiruppur Market"],
    23,
    81,
  ],
  [
    "TN-64-JW-8890",
    "Vignesh",
    "201",
    "Madurai Hub",
    "Dairy Van · 3KL",
    "Delivered",
    ["Meenakshi Fresh DC", "Thirumangalam Toll", "Virudhunagar Hub", "Tirunelveli Market"],
    5,
    90,
  ],
  [
    "TN-05-KX-2047",
    "Suresh",
    "214",
    "Chennai Hub",
    "Reefer Van · 5T",
    "Loading",
    ["Anna Nagar Greens", "Maduravoyal Toll", "Koyambedu Hub", "Tambaram Retail"],
    11,
    89,
  ],
  [
    "TN-30-LY-3361",
    "Manoj",
    "226",
    "Coimbatore Hub",
    "Reefer Truck · 10T",
    "In Transit",
    ["Salem Mango Yard", "Omalur Toll Gate", "Dharmapuri Hub", "Chennai Koyambedu"],
    31,
    72,
  ],
  [
    "TN-49-MZ-7702",
    "Hari",
    "247",
    "Trichy Hub",
    "Reefer Van · 6T",
    "In Transit",
    ["Thanjavur Collective", "Sengipatti Toll", "Trichy Hub", "Chennai Koyambedu"],
    13,
    88,
  ],
  [
    "TN-43-NA-6619",
    "Lokesh",
    "255",
    "Coimbatore Hub",
    "Dairy Tanker · 10KL",
    "Loading",
    ["Ooty Dairy Plant", "Kallar Toll", "Mettupalayam Hub", "Coimbatore DC"],
    4,
    93,
  ],
];

// [qa number, produce, kg, vehicle index]
const B = [
  ["8092", "Tomatoes (Grade A)", 1200, 0],
  ["8093", "Leafy Greens Mix", 450, 0],
  ["8101", "Turmeric Fingers", 2400, 1],
  ["8104", "Bananas (Nendran)", 1800, 2],
  ["8110", "Fresh Milk", 6000, 3],
  ["8112", "Frozen Prawns", 900, 4],
  ["8115", "Paddy Seed Lots", 3000, 5],
  ["8117", "Alphonso Mangoes", 2000, 13],
  ["8120", "Carrots (Ooty)", 1500, 6],
  ["8122", "Guava", 1100, 7],
  ["8125", "Frozen Peas", 2600, 8],
  ["8128", "Ponni Rice", 8000, 9],
  ["8131", "Tender Coconut", 3200, 10],
  ["8134", "Ghee Tins", 700, 11],
  ["8137", "Microgreens", 120, 12],
  ["8140", "Brinjal & Okra", 1400, 14],
  ["8143", "Cheese Blocks", 500, 15],
  ["8146", "Exotic Capsicum", 650, 8],
];

const H = 3600_000;
const slug = (s) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export function buildSeed(now = Date.now()) {
  const partners = P.map(([name, code, hub, city, category, specialty, rating], i) => {
    const n = Number(code);
    return {
      id: `p${code}`,
      name,
      code: `#${code}`,
      hub,
      city,
      category,
      specialty,
      rating,
      phone: `+91 98765 ${String(10000 + n * 317).slice(-5)}`,
      email: `contact@${slug(name)}.in`,
      verified: i % 7 !== 6,
      fleetCount: (n % 6) + 2,
      storageCapacity: `${((n % 9) + 3) * 20} MT`,
      compliance: 88 + (n % 12),
    };
  });

  const vehicles = V.map(
    ([number, driver, pcode, hub, type, status, route, tempC, moisture], i) => {
      const meta = STATUS_META[status];
      return {
        id: slug(number),
        number,
        driver,
        driverPhone: `+91 90031 ${String(20000 + i * 1371).slice(-5)}`,
        partnerId: `p${pcode}`,
        hub,
        type,
        status,
        progress: meta.progress,
        currentStop: meta.stop,
        tempC,
        moisture,
        doorSealed: status !== "Loading",
        route,
        events: [
          {
            id: `e${i}`,
            at: now - ((i % 4) + 1) * H,
            text: `Status set to ${status}`,
            by: "System",
          },
        ],
      };
    },
  );

  const batches = B.map(([num, produce, weightKg, vi], i) => {
    const v = vehicles[vi];
    const createdAt = now - ((i % 5) + 2) * H - (v.status === "Delivered" ? 24 * H : 0);
    return {
      id: `PKG-QAQC-${num}`,
      produce,
      weightKg,
      partnerId: v.partnerId,
      vehicleId: v.id,
      hub: v.hub,
      origin: v.route[0],
      destination: v.route[3],
      verified: true,
      createdAt,
      tempC: v.tempC,
      moisture: v.moisture,
      stops: v.route.map((name, k) => ({
        name,
        eta: createdAt + k * 2.5 * H,
        tempC: v.tempC + ((k * 3 + i) % 3) - 1,
      })),
    };
  });

  const nfcScans = [];
  batches.forEach((b) => {
    const v = vehicles.find((x) => x.id === b.vehicleId);
    const steps = [
      [
        "Package picked up from Warehouse",
        b.stops[0].name,
        `Driver: ${v.driver}`,
        v.driver,
        "pickup",
        0,
      ],
      [
        "Package ID Validation",
        b.stops[0].name,
        "Tag matched QA/QC record",
        "QA Inspector",
        "validation",
        0.25,
      ],
      ["Toll Gate Checkpoint", b.stops[1].name, "Seal intact", v.driver, "checkpoint", 1],
      [
        "Transit Hub Check-in",
        b.stops[2].name,
        "Cold-chain verified",
        "Hub Supervisor",
        "checkpoint",
        2,
      ],
      ["Delivered at Destination", b.stops[3].name, "Receiver signed", v.driver, "delivered", 3],
    ];
    steps
      .filter((s) => Math.ceil(s[5]) <= v.currentStop)
      .forEach(([title, location, note, by, type, t], k) => {
        nfcScans.push({
          id: `${b.id}-s${k}`,
          batchId: b.id,
          title,
          location,
          note,
          by,
          type,
          at: b.createdAt + t * 2.5 * H,
          verified: true,
        });
      });
  });

  const alerts = [
    {
      id: "a1",
      level: "critical",
      title: "Spoilage risk: PKG-QAQC-8117",
      body: "Cabin at 31°C on TN-30-LY-3361 — mangoes above safe range.",
      batchId: "PKG-QAQC-8117",
      at: now - 0.5 * H,
      read: false,
    },
    {
      id: "a2",
      level: "warning",
      title: "Low moisture on TN-41-HV-5523",
      body: "Tender coconut load at 81% moisture. Monitor at Coimbatore Hub.",
      batchId: "PKG-QAQC-8131",
      at: now - 2 * H,
      read: false,
    },
    {
      id: "a3",
      level: "info",
      title: "PKG-QAQC-8092 reached Vandalur Toll",
      body: "Tomatoes on schedule, ETA Madurai 2h 15m.",
      batchId: "PKG-QAQC-8092",
      at: now - 3 * H,
      read: false,
    },
    {
      id: "a4",
      level: "info",
      title: "PKG-QAQC-8128 delivered",
      body: "Ponni Rice delivered to Madurai Wholesale.",
      batchId: "PKG-QAQC-8128",
      at: now - 20 * H,
      read: true,
    },
  ];

  return { partners, vehicles, batches, nfcScans, alerts };
}
