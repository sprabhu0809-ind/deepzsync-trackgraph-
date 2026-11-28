## Project rules

- Brand: TrackGraph (Unique ID and NFC food tracking), Pearl White & Botanical Teal-Emerald palette and Plus Jakarta Sans / Inter tokens in src/styles.css.
- Auth is Firebase Auth (email/password + Google) via src/services/authService.js, profiles in Firestore users/{uid}; src/firebase.js inits lazily in the browser from VITE_FIREBASE_* in .env (publishable web config). Pages never import the Firebase SDK.
- Companies/shipments still come from dbService localStorage seed; consentLogs and scanHistory are mirrored to Firestore best-effort (src/services/cloudLog.js) so missing rules never break the UI.
- App shell (src/components/app/AppShell.tsx) renders pages only after client mount, because all state lives in browser storage (avoids hydration mismatch).
- allowJs is on so the .js services are typed via JSDoc inference.

- Pan-India collection models and static seed builders live in browser-safe service modules; dbService is the only persistence boundary so Firebase can replace it without changing pages.
- Public market source references are separate from synthetic operators, fleet, weather and dispatch contacts; no market-office contact implies a shipment affiliation.
- Tracking map is Leaflet + OSM tiles with OSRM road geometry (straight-line fallback), lazy-loaded behind ClientOnly; weather is OpenWeather when VITE_WEATHER_API_KEY is set, else keyless Open-Meteo; Web NFC supports NDEF reading/writing and 2-phone tap sync falls back cleanly when hardware NFC is unavailable.
- AppShell gates company/fleet operations after client mount; public browsing never creates a session. This is a demo UI gate, not production authorization.
