# ChantierFlow mobile MVP
Native cross-platform app built with Expo / React Native. This app is designed for iOS and Android.

## Current working scope
- Local SQLite persistence for clients, jobs, evidence, business documents and grant dossier checklists.
- Create/list clients and jobs; update job status.
- Capture a camera photo, copy it into app-managed document storage and attach it to a selected job.
- Create simple quote/invoice records and indicative grant dossier checklists.
- Core CRUD works without internet because it uses on-device SQLite.

## Run locally
cd chantierflow && npm install && npx expo install --fix && npx expo start
Use Expo Go for compatible screens; a development build is required for native production testing.

## Not yet implemented
Cloud sync, accounts/tenant isolation, team roles, audio notes, PDF quote/invoice generation, electronic signatures, payment processing, region-versioned grant eligibility rules, automated official filing, full offline conflict resolution, automated tests and store submission. Do not use for real customer personal data until security, backup and privacy controls are implemented.

## Architecture
The mobile app is distributed with Expo/EAS, not hosted as a website on Vercel. Vercel is reserved for the cloud API and sync service in a separate backend deployment.
