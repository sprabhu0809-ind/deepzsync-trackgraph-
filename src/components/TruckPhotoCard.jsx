import { useState } from "react";
import truckLocalImg from "@/assets/truck.jpg";

// Distinct curated commercial reefer/agro truck photos by vehicle variant + crisp custom SVG fallback.
const TRUCK_VARIANT_STYLES = [
  {
    label: "14-Ton Refrigerated Reefer",
    photoUrl:
      "https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?auto=format&fit=crop&w=720&q=80",
    bodyColor: "#047857",
    stripeColor: "#10B981",
    cabColor: "#FFFFFF",
    boxLen: 118,
  },
  {
    label: "20-Ton Multi-Zone Cold Container",
    photoUrl:
      "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?auto=format&fit=crop&w=720&q=80",
    bodyColor: "#065F46",
    stripeColor: "#34D399",
    cabColor: "#ECFDF5",
    boxLen: 132,
  },
  {
    label: "8-Ton Insulated Express Van",
    photoUrl: truckLocalImg,
    bodyColor: "#0D9488",
    stripeColor: "#5EEAD4",
    cabColor: "#FFFFFF",
    boxLen: 96,
  },
  {
    label: "12-Ton Agro-Chiller Truck",
    photoUrl:
      "https://images.unsplash.com/photo-1519003722824-194d4455a60c?auto=format&fit=crop&w=720&q=80",
    bodyColor: "#15803D",
    stripeColor: "#4ADE80",
    cabColor: "#F0FDF4",
    boxLen: 110,
  },
  {
    label: "18-Ton Cryo-Fresh Carrier",
    photoUrl:
      "https://images.unsplash.com/photo-1578575437130-527eed3abbec?auto=format&fit=crop&w=720&q=80",
    bodyColor: "#0F766E",
    stripeColor: "#2DD4BF",
    cabColor: "#FFFFFF",
    boxLen: 126,
  },
];

/**
 * Displays a distinct commercial truck photo per vehicle variant, with a crisp custom SVG
 * reefer/chiller truck illustration fallback if offline or blocked.
 * @param {{
 *   variantIndex: number,
 *   truckType: string,
 *   rtoNumber: string,
 *   className?: string,
 * }} props
 */
export function TruckPhotoCard({ variantIndex, truckType, rtoNumber, className = "" }) {
  const [failed, setFailed] = useState(false);
  const spec =
    TRUCK_VARIANT_STYLES[variantIndex % TRUCK_VARIANT_STYLES.length] ?? TRUCK_VARIANT_STYLES[0];

  if (failed) {
    return (
      <div
        className={`relative flex h-36 w-full items-center justify-center overflow-hidden rounded-lg border bg-[#F0FDFA] ${className}`}
        role="img"
        aria-label={`${truckType} (${rtoNumber})`}
      >
        <svg viewBox="0 0 240 100" className="h-28 w-full">
          <rect x="0" y="82" width="240" height="4" fill="#CBD5E1" />
          {/* Cargo box */}
          <rect x="22" y="24" width={spec.boxLen} height="48" rx="6" fill={spec.bodyColor} />
          <rect x="28" y="34" width={spec.boxLen - 16} height="8" rx="3" fill={spec.stripeColor} />
          {/* Cab */}
          <path
            d={`M${24 + spec.boxLen} 34h26l12 16v22h-38V34z`}
            fill={spec.cabColor}
            stroke={spec.bodyColor}
            strokeWidth="2.5"
          />
          <rect
            x={30 + spec.boxLen}
            y="40"
            width="16"
            height="12"
            rx="2"
            fill="#ECFDF5"
            stroke={spec.bodyColor}
            strokeWidth="1.5"
          />
          {/* Wheels */}
          <circle cx="54" cy="76" r="10" fill="#0F172A" />
          <circle cx="54" cy="76" r="4" fill="#E2E8F0" />
          <circle cx={spec.boxLen - 2} cy="76" r="10" fill="#0F172A" />
          <circle cx={spec.boxLen - 2} cy="76" r="4" fill="#E2E8F0" />
          <circle cx={46 + spec.boxLen} cy="76" r="10" fill="#0F172A" />
          <circle cx={46 + spec.boxLen} cy="76" r="4" fill="#E2E8F0" />
          <text
            x="32"
            y="60"
            fill="#FFFFFF"
            fontSize="9"
            fontWeight="700"
            fontFamily="Inter, sans-serif"
          >
            {rtoNumber}
          </text>
        </svg>
        <span className="absolute bottom-2 right-2 rounded bg-white/90 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
          {truckType}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`relative h-36 w-full overflow-hidden rounded-lg border bg-[#F0FDFA] ${className}`}
    >
      <img
        src={spec.photoUrl}
        alt={`${truckType} — ${rtoNumber}`}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
      <span className="absolute bottom-2 left-2 rounded bg-[#0F172A]/80 px-2 py-0.5 text-[10px] font-bold text-white">
        {rtoNumber}
      </span>
      <span className="absolute bottom-2 right-2 rounded bg-white/95 px-2 py-0.5 text-[10px] font-bold text-[#047857]">
        {truckType}
      </span>
    </div>
  );
}
