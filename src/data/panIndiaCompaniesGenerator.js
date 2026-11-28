// High-performance deterministic generator for 150 unique Pan-India -> Tamil Nadu companies
// and 4–5 unique trucks per company (~675 trucks total), with zero duplicate names, phones, or RTO numbers.

/** @typedef {{
 *   id: string,
 *   name: string,
 *   initials: string,
 *   city: string,
 *   state: string,
 *   stateCode: string,
 *   address: string,
 *   destination: string,
 *   category: string,
 *   products: string[],
 *   about: string,
 *   operationalNotes: string,
 *   capacity: number,
 *   dailyTonnes: number,
 *   fssaiCertId: string,
 *   certification: string,
 *   hubManagerPhone: string,
 *   dispatchDeskPhone: string,
 *   whatsappNumber: string,
 *   managerPhone: string,
 *   dispatchPhone: string,
 *   cnfCode: string,
 *   logoConfig: { iconIndex: number, paletteIndex: number, frameShape: string, initials: string },
 *   catalog: { name: string, batch: string, grade: string, packaging: string, harvestedAt: number, score: number, safeWindow: string }[],
 *   historyLog: { id: string, packCode: string, date: number, destination: string, weightKg: number, qaScore: number, status: string }[],
 *   fleet: FleetTruck[]
 * }} GeneratedCompany
 */

/** @typedef {{
 *   id: string,
 *   companyId: string,
 *   packCode: string,
 *   rtoNumber: string,
 *   truckType: string,
 *   variantIndex: number,
 *   driverName: string,
 *   driverPhone: string,
 *   weightKg: number,
 *   cabinTempC: number,
 *   humidityPct: number,
 *   status: string,
 *   highway: string,
 *   totalKm: number,
 *   progress: number,
 *   speed: number,
 *   departedAt: number,
 *   eta: number,
 *   originLat: number,
 *   originLng: number,
 *   destLat: number,
 *   destLng: number,
 *   originCity: string,
 *   originAddress: string,
 *   destinationHub: string,
 * }} FleetTruck
 */

/** @type {[string, string, string, string, string, number, number, string][]} */
const ORIGIN_HUBS = [
  ["HYD", "Hyderabad", "Telangana", "Bowenpally Vegetable Market", "TS", 17.464, 78.477, "NH-44"],
  [
    "MUM",
    "Mumbai Vashi",
    "Maharashtra",
    "Vashi APMC Market, Navi Mumbai",
    "MH",
    19.074,
    73.006,
    "NH-48",
  ],
  [
    "KOL",
    "Kolkata Howrah",
    "West Bengal",
    "Koley Market, Howrah Agro Corridor",
    "WB",
    22.579,
    88.345,
    "NH-16",
  ],
  [
    "NSK",
    "Nashik Lasalgaon",
    "Maharashtra",
    "Lasalgaon Onion & Grape Mandi",
    "MH",
    20.143,
    74.238,
    "NH-44",
  ],
  [
    "BLR",
    "Bengaluru Yeshwanthpur",
    "Karnataka",
    "Yeshwanthpur APMC Yard",
    "KA",
    13.023,
    77.55,
    "NH-44",
  ],
  ["PUN", "Pune Gultekdi", "Maharashtra", "Gultekdi Market Yard", "MH", 18.483, 73.868, "NH-48"],
  [
    "NGP",
    "Nagpur Kalamna",
    "Maharashtra",
    "Kalamna Agricultural Market",
    "MH",
    21.17,
    79.145,
    "NH-44",
  ],
  ["VJA", "Vijayawada", "Andhra Pradesh", "Gollapudi Agri Market", "AP", 16.538, 80.576, "NH-16"],
  ["AMD", "Ahmedabad", "Gujarat", "Naroda Fruit & Vegetable Market", "GJ", 23.068, 72.655, "NH-48"],
  ["KOC", "Kochi", "Kerala", "Ernakulam Produce & Spice Market", "KL", 9.981, 76.299, "NH-544"],
  ["DEL", "Delhi Azadpur", "Delhi", "Azadpur Subzi Mandi", "DL", 28.715, 77.174, "NH-44"],
  ["GNT", "Guntur", "Andhra Pradesh", "Guntur Mirchi Yard", "AP", 16.291, 80.417, "NH-16"],
  [
    "IND",
    "Indore",
    "Madhya Pradesh",
    "Choithram Fruit & Vegetable Mandi",
    "MP",
    22.676,
    75.85,
    "NH-44",
  ],
  ["JAI", "Jaipur", "Rajasthan", "Muhana Fruit & Vegetable Mandi", "RJ", 26.807, 75.747, "NH-48"],
  ["MYS", "Mysuru", "Karnataka", "Bandipalya APMC Market", "KA", 12.261, 76.652, "NH-44"],
  ["SUR", "Surat", "Gujarat", "Sardar Market APMC", "GJ", 21.187, 72.877, "NH-48"],
  [
    "VSK",
    "Visakhapatnam",
    "Andhra Pradesh",
    "Gnanapuram Wholesale Market",
    "AP",
    17.725,
    83.294,
    "NH-16",
  ],
  ["HUB", "Hubballi", "Karnataka", "Amargol APMC Yard", "KA", 15.389, 75.093, "NH-48"],
  [
    "NEL",
    "Nellore",
    "Andhra Pradesh",
    "Nellore Agricultural Market",
    "AP",
    14.443,
    79.986,
    "NH-16",
  ],
  ["BEL", "Belagavi", "Karnataka", "Belagavi APMC Market Yard", "KA", 15.886, 74.517, "NH-48"],
  [
    "SHM",
    "Shimla",
    "Himachal Pradesh",
    "Dhalli Apple Terminal Mandi",
    "HP",
    31.105,
    77.213,
    "NH-44",
  ],
  [
    "SOL",
    "Solapur",
    "Maharashtra",
    "Solapur Pomegranate & Onion Yard",
    "MH",
    17.659,
    75.906,
    "NH-44",
  ],
  ["WGL", "Warangal", "Telangana", "Enumamula Agri Market", "TS", 17.978, 79.622, "NH-44"],
  ["RTG", "Ratnagiri", "Maharashtra", "Ratnagiri Alphonso Mango Hub", "MH", 16.99, 73.312, "NH-48"],
  [
    "SGL",
    "Sangli",
    "Maharashtra",
    "Vishrambag Turmeric & Grape Yard",
    "MH",
    16.852,
    74.581,
    "NH-48",
  ],
  ["AND", "Anand", "Gujarat", "Anand Cold-Chain Agro Terminal", "GJ", 22.564, 72.928, "NH-48"],
  ["CTC", "Cuttack", "Odisha", "Chhatra Bazar Wholesale Hub", "OD", 20.462, 85.882, "NH-16"],
  ["PAT", "Patna", "Bihar", "Mussallahpur Haat Produce Hub", "BR", 25.61, 85.158, "NH-16"],
  ["LKO", "Lucknow", "Uttar Pradesh", "Dubagga Mango & Mandi Hub", "UP", 26.871, 80.861, "NH-44"],
  ["BPL", "Bhopal", "Madhya Pradesh", "Karond Krishi Upaj Mandi", "MP", 23.297, 77.412, "NH-44"],
  [
    "TPT",
    "Tirupati",
    "Andhra Pradesh",
    "Tirupati Mango & Citrus Yard",
    "AP",
    13.628,
    79.419,
    "NH-716",
  ],
  [
    "KNL",
    "Kurnool",
    "Andhra Pradesh",
    "Kurnool Onion & Chilli Market",
    "AP",
    15.828,
    78.037,
    "NH-44",
  ],
  [
    "MNG",
    "Mangaluru",
    "Karnataka",
    "Baikampady Spice & Produce Yard",
    "KA",
    12.948,
    74.825,
    "NH-66",
  ],
  ["RPR", "Raipur", "Chhattisgarh", "Dumartarai Agri Wholesale Hub", "CG", 21.213, 81.668, "NH-44"],
  ["VAD", "Vadodara", "Gujarat", "Sayajipura APMC Cold Yard", "GJ", 22.33, 73.241, "NH-48"],
];

/** @type {Record<string, [number, number]>} */
export const TN_DESTINATIONS = {
  "Chennai Koyambedu": [13.069, 80.194],
  Coimbatore: [11.017, 76.956],
  Madurai: [9.925, 78.12],
  Trichy: [10.791, 78.705],
  Salem: [11.664, 78.146],
  Oddanchatram: [10.485, 77.751],
  Erode: [11.341, 77.717],
  Tirunelveli: [8.713, 77.756],
};

const TN_HUB_NAMES = Object.keys(TN_DESTINATIONS);

const NAME_PREFIXES = [
  "Deccan",
  "Sahyadri",
  "Kaveri",
  "Godavari",
  "Narmada",
  "Vindhya",
  "Satpura",
  "Malwa",
  "Konkan",
  "Saurashtra",
  "Ganges",
  "Coromandel",
  "Himalayan",
  "Dakshin",
  "Navaratna",
  "Prakriti",
  "Krishi",
  "Harit",
  "Swarna",
  "Annapurna",
  "Bhoomi",
  "Vanaspati",
  "Surya",
  "Chandra",
  "Nirmal",
  "Sattvic",
  "Vasundhara",
  "Aravalli",
  "Tungabhadra",
  "Krishna",
];

const NAME_MIDDLES = [
  "Fresh",
  "Agro",
  "Cold-Chain",
  "Harvest",
  "Greenline",
  "Orchard",
  "FarmLink",
  "PureYield",
  "BioTransit",
  "MandiFlow",
];

const NAME_SUFFIXES = ["Collective", "Logistics", "Corridor", "Produce Co.", "Exports"];

const CATEGORIES_SPEC = [
  {
    category: "Vegetables",
    products: ["Tomatoes (Grade A)", "Fresh Vegetables"],
    pkg: "20 kg ventilated crates",
  },
  {
    category: "Fruits",
    products: ["Seasonal Fruits", "Pomegranates"],
    pkg: "10 kg cushioned fruit cartons",
  },
  { category: "Onions", products: ["Red Onions", "Garlic"], pkg: "25 kg breathable mesh bags" },
  {
    category: "Leafy Greens",
    products: ["Leafy Greens", "Exotic Vegetables"],
    pkg: "8 kg hydro-cooled crates",
  },
  {
    category: "Spices",
    products: ["Dry Chillies", "Turmeric & Spices"],
    pkg: "15 kg moisture-lock sacks",
  },
  {
    category: "Grains",
    products: ["Ponni Rice", "Pulses & Grains"],
    pkg: "25 kg food-grade woven bags",
  },
];

const TRUCK_VARIANTS = [
  { type: "14-Ton Refrigerated Reefer", tempBase: 4, capKg: 11200 },
  { type: "20-Ton Multi-Zone Cold Container", tempBase: 3, capKg: 16400 },
  { type: "8-Ton Insulated Express Van", tempBase: 6, capKg: 6800 },
  { type: "12-Ton Agro-Chiller Truck", tempBase: 5, capKg: 9600 },
  { type: "18-Ton Cryo-Fresh Carrier", tempBase: 2, capKg: 14500 },
];

const DRIVER_FIRST = [
  "Ramesh",
  "Vijay",
  "Subhas",
  "Sanjay",
  "Karthik",
  "Ajay",
  "Prakash",
  "Suresh",
  "Manoj",
  "Deepak",
  "Arjun",
  "Mahesh",
  "Raghav",
  "Nitin",
  "Ganesh",
  "Senthil",
  "Murugan",
  "Venkat",
  "Harish",
  "Bala",
];

const DRIVER_LAST = [
  "Kumar",
  "Patil",
  "Das",
  "More",
  "Subramanian",
  "Jadhav",
  "Reddy",
  "Nair",
  "Sharma",
  "Yadav",
  "Deshmukh",
  "Gowda",
  "Verma",
  "Rao",
  "Kulkarni",
];

const FRAME_SHAPES = ["shield", "rounded", "hex", "circle", "diamond"];

const LEGACY_PRIMARY_CODES = ["8092", "4410", "7735", "2094"];

const RTO_SERIES = ["UC", "BG", "AG", "TR", "CL", "HT", "PQ", "DS", "GA", "DF"];

/**
 * Generates 150 unique companies and 600–750 unique trucks deterministically.
 * @param {number} [now]
 */
export function generatePanIndiaCompanies(now = Date.now()) {
  /** @type {GeneratedCompany[]} */
  const companies = [];
  /** @type {FleetTruck[]} */
  const allTrucks = [];
  const usedNames = new Set();
  const usedCodes = new Set();
  const usedRto = new Set();
  let truckCounter = 0;

  for (let i = 0; i < 150; i++) {
    const hub = ORIGIN_HUBS[i % ORIGIN_HUBS.length];
    if (!hub) continue;
    const [prefix, city, state, address, stateCode, originLat, originLng, highway] = hub;
    const destName =
      TN_HUB_NAMES[(i + Math.floor(i / ORIGIN_HUBS.length) * 3) % TN_HUB_NAMES.length] ??
      "Chennai Koyambedu";
    const destCoords = TN_DESTINATIONS[destName] ?? [13.069, 80.194];
    const catSpec = CATEGORIES_SPEC[i % CATEGORIES_SPEC.length] ?? CATEGORIES_SPEC[0];

    // Guaranteed unique company name
    let compName = `${NAME_PREFIXES[i % NAME_PREFIXES.length]} ${NAME_MIDDLES[Math.floor(i / 30) % NAME_MIDDLES.length]} ${NAME_SUFFIXES[(i + Math.floor(i / 10)) % NAME_SUFFIXES.length]}`;
    if (usedNames.has(compName)) {
      compName = `${city.split(" ")[0]} ${compName}`;
    }
    if (usedNames.has(compName)) {
      compName = `${compName} Hub ${i + 1}`;
    }
    usedNames.add(compName);

    const initials =
      `${compName.split(" ")[0]?.[0] ?? prefix[0]}${compName.split(" ")[1]?.[0] ?? prefix[1]}`.toUpperCase();
    const companyId = `${city.toLowerCase().replace(/\s+/g, "-")}-${String(i + 1).padStart(3, "0")}`;

    // Unique contact numbers per company (guaranteed zero collisions)
    const block = String(100000 + i * 37).padStart(6, "0");
    const hubManagerPhone = `+91 981${block.slice(0, 2)} ${block.slice(2)}`;
    const dispatchDeskPhone = `+91 982${block.slice(0, 2)} ${block.slice(2)}`;
    const whatsappNumber = `+91 983${block.slice(0, 2)} ${block.slice(2)}`;

    const fleetSize = 4 + (i % 2); // 4 or 5 trucks per company -> 675 total
    /** @type {FleetTruck[]} */
    const fleet = [];
    const departedBase = now - (8 + (i % 10)) * 3600_000;

    // Straight-line corridor estimate * road factor (1.22)
    const dLat = (destCoords[0] - originLat) * 111;
    const dLng = (destCoords[1] - originLng) * 104;
    const totalKm = Math.max(180, Math.round(Math.hypot(dLat, dLng) * 1.22));

    for (let t = 0; t < fleetSize; t++) {
      const globalIdx = truckCounter++;
      const variantIndex = (i + t) % TRUCK_VARIANTS.length;
      const variant = TRUCK_VARIANTS[variantIndex] ?? TRUCK_VARIANTS[0];

      // Preserve the 4 showcase codes on the first 4 companies' primary trucks
      let suffixNum = "";
      if (i < 4 && t === 0 && LEGACY_PRIMARY_CODES[i]) {
        suffixNum = LEGACY_PRIMARY_CODES[i];
      } else {
        let candidate = 1011 + globalIdx * 13;
        while (
          candidate <= 9999 &&
          (LEGACY_PRIMARY_CODES.includes(String(candidate)) ||
            usedCodes.has(`PKG-QAQC-${candidate}`))
        ) {
          candidate++;
        }
        if (candidate > 9999) candidate = 10000 + globalIdx;
        suffixNum = String(candidate).padStart(4, "0");
      }
      const packCode = `PKG-QAQC-${suffixNum}`;
      usedCodes.add(packCode);

      // Unique state-accurate RTO registration number
      const rtoDistrict = String(1 + ((i * 3 + t * 7) % 48)).padStart(2, "0");
      const rtoSeries = RTO_SERIES[(i + t) % RTO_SERIES.length] ?? "AG";
      let rtoTail = String(1001 + ((globalIdx * 17) % 8900)).padStart(4, "0");
      let rtoNumber = `${stateCode}-${rtoDistrict}-${rtoSeries}-${rtoTail}`;
      while (usedRto.has(rtoNumber)) {
        rtoTail = String(Number(rtoTail) + 1).padStart(4, "0");
        rtoNumber = `${stateCode}-${rtoDistrict}-${rtoSeries}-${rtoTail}`;
      }
      usedRto.add(rtoNumber);

      const driverName = `${DRIVER_FIRST[(i + t * 3) % DRIVER_FIRST.length]} ${DRIVER_LAST[(i * 2 + t) % DRIVER_LAST.length]}`;
      const dBlock = String(200000 + globalIdx * 19).padStart(6, "0");
      const driverPhone = `+91 974${dBlock.slice(0, 2)} ${dBlock.slice(2)}`;
      const progress = 25 + ((i * 7 + t * 13) % 65);
      const speed = 49 + ((i + t * 3) % 13);

      /** @type {FleetTruck} */
      const truck = {
        id: `${companyId}-trk-${t + 1}`,
        companyId,
        packCode,
        rtoNumber,
        truckType: variant.type,
        variantIndex,
        driverName,
        driverPhone,
        weightKg: variant.capKg - (t % 3) * 450,
        cabinTempC: variant.tempBase + (t % 3),
        humidityPct: 84 + (t % 6),
        status: progress >= 85 ? "At Checkpoint" : "In Transit",
        highway,
        totalKm,
        progress,
        speed,
        departedAt: departedBase + t * 1800_000,
        eta: now + Math.max(2, Math.round(((100 - progress) / 100) * (totalKm / 52))) * 3600_000,
        originLat,
        originLng,
        destLat: destCoords[0],
        destLng: destCoords[1],
        originCity: city,
        originAddress: address,
        destinationHub: destName,
      };
      fleet.push(truck);
      allTrucks.push(truck);
    }

    const primaryTruck = fleet[0];
    const qaScore = 93 + (i % 7);

    companies.push({
      id: companyId,
      name: compName,
      initials,
      city,
      state,
      stateCode,
      address,
      destination: destName,
      category: catSpec.category,
      products: catSpec.products,
      about: `${compName} operates a cold-chain consolidation bay at ${address} (${city}, ${state}), dispatching graded ${catSpec.products.join(" & ").toLowerCase()} along ${highway} into ${destName}, Tamil Nadu.`,
      operationalNotes: `Pre-cooled dock loading, FSSAI crate sealing, automated thermal twin monitoring, and NFC Pack Code pairing across a ${fleetSize}-vehicle active fleet.`,
      capacity: 110 + (i % 15) * 20,
      dailyTonnes: 22 + (i % 12) * 3,
      fssaiCertId: `FSSAI-QA-${10042000 + i * 17}`,
      certification: `FSSAI & ISO-22000 Cold-Chain Verified · ${10042000 + i * 17}`,
      hubManagerPhone,
      dispatchDeskPhone,
      whatsappNumber,
      managerPhone: hubManagerPhone,
      dispatchPhone: dispatchDeskPhone,
      cnfCode: primaryTruck?.packCode ?? `PKG-QAQC-${8092 + i}`,
      logoConfig: {
        iconIndex: i % 15,
        paletteIndex: (i * 5) % 12,
        frameShape: FRAME_SHAPES[i % FRAME_SHAPES.length] ?? "shield",
        initials,
      },
      catalog: catSpec.products.map((pName, k) => ({
        name: pName,
        batch: `${prefix}-${500 + i * 3 + k}`,
        grade: "Grade A",
        packaging: catSpec.pkg,
        harvestedAt: departedBase - (10 + k * 3) * 3600_000,
        score: qaScore - k,
        safeWindow: catSpec.category === "Leafy Greens" ? "2–4 Days Safe" : "6–9 Days Safe",
      })),
      historyLog: [0, 1, 2].map((hIdx) => ({
        id: `${companyId}-hist-${hIdx}`,
        packCode: `PKG-QAQC-${6100 + ((i * 3 + hIdx) % 3800)}`,
        date: now - (hIdx + 1) * 48 * 3600_000,
        destination: TN_HUB_NAMES[(i + hIdx) % TN_HUB_NAMES.length] ?? destName,
        weightKg: 8200 + hIdx * 1100,
        qaScore: 94 + ((i + hIdx) % 5),
        status: "Delivered — QC Verified",
      })),
      fleet,
    });
  }

  return { companies, allTrucks };
}
