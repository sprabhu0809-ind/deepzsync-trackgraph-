# TrackGraph

**Unique ID and NFC Food Tracking — Pan-India Food Safety & QA/QC Supply Chain Traceability PWA**

TrackGraph is a 100% software-only Progressive Web App (PWA — installable directly on mobile devices and compatible with PWABuilder Android APK packaging) designed to prevent food supply-chain contamination and verify end-to-end QA/QC traceability from **20 Pan-India agricultural origin hubs** into **Tamil Nadu** wholesale markets without requiring dedicated IoT hardware or QR codes.

---

## Core Features

- **20 Pan-India → Tamil Nadu Produce Hubs**: Live directory of 20 origin markets (Hyderabad, Mumbai, Kolkata, Nashik, Bengaluru, Pune, Nagpur, Vijayawada, Ahmedabad, Kochi, Delhi, Guntur, Indore, Jaipur, Mysuru, Surat, Visakhapatnam, Hubballi, Nellore, Belagavi) feeding Tamil Nadu hubs (Chennai Koyambedu, Coimbatore, Madurai, Trichy, Salem, Oddanchatram), complete with search, city/category filters, and authenticated operational details (`/company/:id`).
- **Pure NFC + 2-Phone Live Tap Sync (`/scan`)**: Supports Android Web NFC tag reading (`NDEFReader.scan()`) and writing (`ndef.write()`), real-time 2-Phone Digital Tap Sync (`Broadcast Tap` / `Receive Nearby Tap` via Firestore `liveTaps/activeTap` with local fallback), manual lookup, and clickable visual pack cards (`PKG-QAQC-XXXX`).
- **QA/QC Pack Code Traceability (`/track/:packCode`)**:
  - **OpenStreetMap + OSRM Live Routing**: Road-snapped highway corridors via Leaflet with custom SVG markers, animated lorry tracking, clickable stoppage pins, and weather-shift pins.
  - **Live Weather & Route Weather Shifts**: Real-time weather at the lorry's coordinates and destination forecast via OpenWeatherMap (or keyless Open-Meteo fallback), plus a timeline of mid-route temperature, humidity, and rain shifts.
- **Live In-App Camera Capture & Gemini AI QC Analysis**: Embedded `getUserMedia` camera viewfinder with emerald scanning reticle, anti-fraud watermarked canvas capture (strictly zero manual file/gallery uploads), and automated Gemini Flash Vision + Master Prompt QC scoring (with a deterministic client-side pixel/blemish fallback).
- **5 Software-Only Contamination Prevention Engines**:
  1. **4-Layer GPS-Off Fallback & Dark-Gap Detector**: Tracks telemetry heartbeats, queues offline events in `localStorage`, switches the map to a dashed dead-reckoning pin during GPS loss, flags off-route detours (`> 3 km`), and supports NFC checkpoint anchoring.
  2. **Virtual Thermal Digital Twin**: Estimates cargo core temperature, bacterial/spoilage risk (`0–100%`), and remaining safe consumption window from ambient weather, truck insulation class, transit duration, and produce thresholds — recommending the nearest Tamil Nadu Cold Hub when risk exceeds 60%.
  3. **5-Second 1-Click Contamination Recall & Lineage Tree**: Links upstream origin lots (`parentBatchId`) and downstream Tamil Nadu child batches (`childBatches`) to quarantine affected batches in real time.
  4. **SHA-256 Tamper-Proof Audit Hash Chain**: Uses `window.crypto.subtle` to chain checkpoint telemetry and detect data tampering at any stop.
  5. **Cross-Contamination Load Guard**: Flags ethylene acceleration and pathogen/odor conflicts when incompatible produce items are co-loaded during dispatch (`/dispatch`).

---

## Tech Stack

- **Frontend & Routing**: React 19, TypeScript, Vite 8, TanStack Start & Router, Tailwind CSS v4, Lucide Icons
- **Auth & Cloud Sync**: Firebase Authentication (Google + Email/Password) & Cloud Firestore (with multi-tab offline persistence)
- **Maps & Weather**: Leaflet, OpenStreetMap, OSRM Routing API, OpenWeatherMap / Open-Meteo API
- **AI & Hardware APIs**: Google Gemini Vision API (`gemini-flash-latest`), Web NFC (`NDEFReader`), `MediaDevices.getUserMedia`, Web Crypto API (`SHA-256`), Service Worker + W3C Web App Manifest

---

## Local Setup & Installation

```bash
# 1. Clone the repository
git clone https://github.com/sprabhu0809-ind/deepzsync-trackgraph-.git
cd deepzsync-trackgraph-

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env.local
```

Populate `.env.local` (all keys are optional for local demo/simulation mode — the app gracefully falls back to local storage, Open-Meteo, and client-side visual analysis when keys are omitted):

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_FIREBASE_MEASUREMENT_ID=
VITE_WEATHER_API_KEY=
VITE_GEMINI_API_KEY=
```

Run locally or build for production:

```bash
# Start development server
npm run dev

# Run unit tests & lint
npm test
npm run lint

# Build production bundle
npm run build
```

---

## Firestore Security & Deployment Notes

- **Firebase Authorized Domains**: Add your deployment domain (https://deepzsync-trackgraph-three.vercel.app/home) under **Firebase Console → Authentication → Settings → Authorized domains** for Google Sign-In popups.
- **Firestore Collections**: `users`, `companies`, `shipments`, `scanHistory`, `liveTaps`, `consentLogs`, and `recalls`. Publish scoped Firestore security rules before moving from demo persistence to shared multi-user production data.
- **SPA Routing**: Included `vercel.json` rewrites all routes to `/index.html` to prevent 404 errors on direct deep links such as `/track/PKG-QAQC-8092`.
