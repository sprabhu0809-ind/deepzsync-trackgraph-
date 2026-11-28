// Renders a unique custom SVG emblem per company using 15 agro/logistics icon paths,
// 12 botanical/teal/emerald/forest/sage palettes, 5 geometric frames, and 2-letter monogram.

const PALETTES = [
  { bg: "#ECFDF5", fg: "#047857", accent: "#10B981", ring: "#A7F3D0" },
  { bg: "#F0FDFA", fg: "#0F766E", accent: "#14B8A6", ring: "#99F6E4" },
  { bg: "#F0FDF4", fg: "#15803D", accent: "#22C55E", ring: "#BBF7D0" },
  { bg: "#ECFDF5", fg: "#065F46", accent: "#34D399", ring: "#6EE7B7" },
  { bg: "#F8FAFC", fg: "#047857", accent: "#059669", ring: "#CBD5E1" },
  { bg: "#CCFBF1", fg: "#115E59", accent: "#0D9488", ring: "#5EEAD4" },
  { bg: "#DCFCE7", fg: "#166534", accent: "#10B981", ring: "#86EFAC" },
  { bg: "#E6FFFA", fg: "#047857", accent: "#0EA5E9", ring: "#99F6E4" },
  { bg: "#F1F5F9", fg: "#064E3B", accent: "#10B981", ring: "#CBD5E1" },
  { bg: "#ECFDF5", fg: "#0D9488", accent: "#047857", ring: "#A7F3D0" },
  { bg: "#F0FDF4", fg: "#14532D", accent: "#16A34A", ring: "#BBF7D0" },
  { bg: "#F0FDFA", fg: "#047857", accent: "#2DD4BF", ring: "#99F6E4" },
];

const ICON_PATHS = [
  // 0: Botanical Leaf
  "M22 36c0-10 8-18 20-20-2 12-10 20-20 20zm0 0l12-12",
  // 1: Safety Shield
  "M32 12l14 6v10c0 9-6 15-14 18-8-3-14-9-14-18V18l14-6z",
  // 2: Sprout
  "M32 38V24m0 4c-7 0-11-4-11-9 6 0 11 4 11 9zm0-3c7 0 11-4 11-9-6 0-11 4-11 9z",
  // 3: Produce Crate
  "M18 22h28v16H18zM18 28h28M26 22v16M38 22v16",
  // 4: Fresh Droplet
  "M32 14c-6 8-10 13-10 18a10 10 0 0 0 20 0c0-5-4-10-10-18z",
  // 5: Sun-Field
  "M20 34h24M24 28a8 8 0 0 1 16 0M32 14v4M21 19l3 3M43 19l-3 3",
  // 6: Harvest Ring
  "M32 16a14 14 0 1 0 14 14M32 16l4 4m-4-4l-4 4",
  // 7: Mountain-Fresh
  "M16 38l11-16 7 9 5-6 9 13H16z",
  // 8: River-Agro
  "M18 24c4-3 8 3 12 0s8 3 12 0M18 32c4-3 8 3 12 0s8 3 12 0",
  // 9: Hexagon-Seal
  "M32 14l13 7.5v15L32 44l-13-7.5v-15L32 14z",
  // 10: Highway Route Pulse
  "M18 36l8-10 7 6 11-14M40 18h4v4",
  // 11: Grain Ear
  "M32 40V16m0 6c-4 0-6-3-6-6m6 11c4 0 6-3 6-6m-6 11c-4 0-6-3-6-6m6 11c4 0 6-3 6-6",
  // 12: Cold-Chain Crystal
  "M32 14v28M19 21l26 14M45 21L19 35",
  // 13: Orchard Canopy
  "M32 39V28m0 0a9 9 0 1 1 8-13 8 8 0 1 1-8 13z",
  // 14: Orbit Node
  "M20 30a12 12 0 1 0 24 0 12 12 0 1 0-24 0M32 14v6M32 40v6",
];

/**
 * @param {{
 *   company: {
 *     name: string,
 *     initials: string,
 *     logoConfig?: { iconIndex: number, paletteIndex: number, frameShape: string, initials: string }
 *   },
 *   size?: "sm" | "md" | "lg"
 * }} props
 */
export function CompanyLogo({ company, size = "md" }) {
  const cfg = company.logoConfig ?? {
    iconIndex: company.name.length % 15,
    paletteIndex: company.name.charCodeAt(0) % 12,
    frameShape: "shield",
    initials: company.initials,
  };
  const pal = PALETTES[cfg.paletteIndex % PALETTES.length] ?? PALETTES[0];
  const iconPath = ICON_PATHS[cfg.iconIndex % ICON_PATHS.length] ?? ICON_PATHS[0];
  const dim = size === "sm" ? "size-11" : size === "lg" ? "size-16" : "size-14";

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${dim} shrink-0`}
      role="img"
      aria-label={`${company.name} emblem`}
    >
      {cfg.frameShape === "circle" ? (
        <circle cx="32" cy="32" r="30" fill={pal.bg} stroke={pal.ring} strokeWidth="2" />
      ) : cfg.frameShape === "hex" ? (
        <polygon
          points="32,3 57,17.5 57,46.5 32,61 7,46.5 7,17.5"
          fill={pal.bg}
          stroke={pal.ring}
          strokeWidth="2"
        />
      ) : cfg.frameShape === "shield" ? (
        <path
          d="M32 4L56 13v16c0 15-10 25-24 31C18 54 8 44 8 29V13L32 4z"
          fill={pal.bg}
          stroke={pal.ring}
          strokeWidth="2"
        />
      ) : cfg.frameShape === "diamond" ? (
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          rx="10"
          transform="rotate(45 32 32)"
          fill={pal.bg}
          stroke={pal.ring}
          strokeWidth="2"
        />
      ) : (
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="14"
          fill={pal.bg}
          stroke={pal.ring}
          strokeWidth="2"
        />
      )}

      <g transform="translate(0,-5)">
        <path
          d={iconPath}
          fill="none"
          stroke={pal.fg}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="44" cy="20" r="3" fill={pal.accent} />
      </g>

      <text
        x="32"
        y="53"
        textAnchor="middle"
        fill={pal.fg}
        fontSize="12"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, Inter, sans-serif"
      >
        {cfg.initials}
      </text>
    </svg>
  );
}
