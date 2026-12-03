# ChantierFlow mobile MVP

Native Expo / React Native application for iOS and Android.

## Current implemented scope
- On-device SQLite persistence for clients, jobs, interventions, photo evidence, documents, grants and meeting recordings.
- Create/list clients and jobs; update job status.
- Capture photos into app-managed storage; include up to 20 photos in generated intervention PDF reports.
- Build quote/invoice preparation PDFs with detailed line items, quantities, unit prices, VAT rates and calculated totals.
- Record a client meeting after the user confirms that participants were informed and consented; audio is copied into app document storage and linked to a worksite.
- Capture quick personal voice notes locally, optionally linked to a worksite, without requiring a meeting-participant consent flow.
- Play back and share saved meeting recordings and quick voice notes.
- Play back saved meeting recordings locally, pause playback, and share saved audio files.

## Meeting AI status
The mobile recorder is implemented as local audio capture only. Speech transcription, AI meeting summaries, task extraction and quote drafting are NOT connected yet. Quick voice notes are stored as audio only; they are not transcribed. The recording screen labels this clearly; no fake AI output is generated. The intended next stage is an authenticated upload/transcription/structured-extraction API with explicit human review before writing changes into client, worksite or quote records.

## Run locally
```bash
cd chantierflow
npm install
npx expo install --check
npx expo start
``

## Internal install builds
- Android APK: `eas build --platform android --profile preview`
- iOS device build: `eas build --platform ios --profile preview`

EAS authentication and Apple signing credentials are required for iOS device builds. A build configuration is not proof that a binary has been produced or tested.

## Not yet implemented
Cloud sync, accounts/tenant isolation, team roles, speech transcription, AI meeting analysis, audio upload, e-signatures, payment processing, Peppol e-invoicing, region-versioned grant eligibility rules, automated official filing, full offline conflict resolution, automated tests and store submission.

## Privacy and security
Meeting recording is user-initiated. The user must inform participants and obtain their agreement before recording. Audio remains local in this MVP. Do not use real customer personal data until security, backup, retention, access control and privacy workflows have been implemented.

## Architecture
The mobile app is distributed with Expo/EAS, not hosted as a website on Vercel. Vercel is reserved for the cloud API and sync service.
