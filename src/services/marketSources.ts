// Public market-office references are not shipping-company or driver contacts.
export type MarketSource = {
  name: string;
  url: string;
  officePhone: string | null;
  checkedOn: string;
  note: string;
};
export const MARKET_SOURCES: Record<string, MarketSource> = {
  mumbai: {
    name: "Mumbai Agricultural Produce Market Committee",
    url: "https://www.mumbaiapmc.org/en/market-en/grain-market-en",
    officePhone: "+912227888414",
    checkedOn: "2026-11-27",
    note: "Official Vashi administrative office. This is not the simulated operator’s dispatch desk.",
  },
  nashik: {
    name: "Agricultural Produce Market Committee, Lasalgaon",
    url: "https://apmclasalgaon.com/eng/index.php",
    officePhone: "+912550266013",
    checkedOn: "2026-11-27",
    note: "Official Lasalgaon market office. No fleet or shipping affiliation is implied.",
  },
  delhi: {
    name: "APMC Azadpur",
    url: "https://delagrimarket.nic.in/contactus.htm",
    officePhone: "+911127691807",
    checkedOn: "2026-11-27",
    note: "Market office listed by Delhi Agricultural Marketing Board, not a lorry dispatch contact.",
  },
  pune: {
    name: "Agricultural Produce Market Committee Pune",
    url: "https://apmcpune.in/en/contact-en/contact-details-en",
    officePhone: "+912024262349",
    checkedOn: "2026-11-27",
    note: "Official Gultekdi market office; operational shipments below are demonstration records.",
  },
  jaipur: {
    name: "Jaipur (F&V) Muhana Market",
    url: "https://enam.gov.in/assest/download/eNAM_Directory_20210720.pdf",
    officePhone: null,
    checkedOn: "2026-11-27",
    note: "e-NAM government directory, page 114. Historic listing; current contact details not verified.",
  },
  kochi: {
    name: "Maradu Agricultural Urban Wholesale Market, Ernakulam",
    url: "https://enam.gov.in/assest/download/eNAM_Directory_20210720.pdf",
    officePhone: null,
    checkedOn: "2026-11-27",
    note: "e-NAM government directory, page 60. Historic listing; current contact details not verified.",
  },
  bengaluru: {
    name: "Bengaluru regulated agricultural market",
    url: "https://krama.karnataka.gov.in/Markets/MrktCommodities",
    officePhone: null,
    checkedOn: "2026-11-27",
    note: "Karnataka government commodity-specific market directory. Operator identities and shipments are not verified.",
  },
  hubballi: {
    name: "Hubballi regulated agricultural market",
    url: "https://krama.karnataka.gov.in/Markets/MrktCommodities",
    officePhone: null,
    checkedOn: "2026-11-27",
    note: "Karnataka government commodity-specific market directory. Operator identities and shipments are not verified.",
  },
};
