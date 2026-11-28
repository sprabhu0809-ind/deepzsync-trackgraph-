<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Brand: Deepzsync Agro-Transit, green palette and Plus Jakarta Sans / Inter tokens in src/styles.css.
- Auth is Firebase Auth (email/password + Google) via src/services/authService.js, profiles in Firestore users/{uid}; src/firebase.js inits lazily in the browser from VITE_FIREBASE_* in .env (publishable web config). Pages never import the Firebase SDK.
- Companies/shipments still come from dbService localStorage seed; consentLogs and scanHistory are mirrored to Firestore best-effort (src/services/cloudLog.js) so missing rules never break the UI.
- App shell (src/components/app/AppShell.tsx) renders pages only after client mount, because all state lives in browser storage (avoids hydration mismatch).
- allowJs is on so the .js services are typed via JSDoc inference.

- Pan-India collection models and static seed builders live in browser-safe service modules; dbService is the only persistence boundary so Firebase can replace it without changing pages.
- Public market source references are separate from synthetic operators, fleet, weather and dispatch contacts; no market-office contact implies a shipment affiliation.
- Tracking map is Leaflet + OSM tiles with OSRM road geometry (straight-line fallback), lazy-loaded behind ClientOnly; weather is OpenWeather when VITE_WEATHER_API_KEY is set, else keyless Open-Meteo; Web NFC supports NDEF reading only and phone handoffs are explicitly simulations.
- AppShell gates company/fleet operations after client mount; public browsing never creates a session. This is a demo UI gate, not production authorization.
