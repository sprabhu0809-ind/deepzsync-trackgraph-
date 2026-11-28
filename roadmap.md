# Pan-India directory & tracking

- [x] Two-step consent and dismissible login/register; remove anonymous accounts.
- [x] Public directory: 20 origin cities, search/category filters, guarded company detail.
- [x] NFC/CNF scanner, simulated corridors, stop/weather archive and persisted scan history.
- [x] Public navigation/account, legacy paths, metadata and Firebase-ready service boundaries.
- [x] Validate registration/login, consent choices, tracking, persistence and phone layout.
- [x] Add original public market references and office contacts where verified; keep operators and shipments marked as samples.
- [ ] Replace all 20 sample operators with verified shipping businesses and dispatch contacts — blocked on authoritative company/affiliation data; market directories do not establish Tamil Nadu shipment affiliations.
- [x] Firebase Auth (email/password, Google, password reset) with Firestore user profiles.
- [x] Leaflet/OSM live route map with OSRM road routes; live weather at lorry and destination.
- [ ] Move companies/shipments to Firestore with auto-seeder and live listeners — waits on Firestore security rules being published by the user.
- [ ] Google sign-in on preview/published URLs — waits on the user adding those domains in Firebase Authorized domains.
- [ ] Real GPS from lorries — needs a device/telematics feed; hardware NFC needs a supported phone.
