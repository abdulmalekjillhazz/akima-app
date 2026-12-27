# AeroDesk — Aviation & Travel Services Portal (Website + Android APK)

A complete full-stack **Website + Native Android App** learning project built from scratch with **Next.js (Static Export)**, **Capacitor (Android)**, and **Express + MongoDB Atlas**.

## Architecture

- `web/` — Next.js App Router + Tailwind CSS frontend (`output: 'export'` -> `out/`) wrapped by Capacitor (`android/`).
  - Runs as a **Website** (`npm.cmd run dev` -> `http://localhost:3000`)
  - Packages into an **Android APK** (`web/android/app/build/outputs/apk/debug/app-debug.apk`)
- `api/` — Express + TypeScript + Mongoose REST API connecting both Website and Android APK to **MongoDB Atlas**.

## Completed Phases

- **Phase 1 — Foundation:** Next.js static export (`out/`), Capacitor Android setup, Express `/api/health`, platform detection (`web` vs `android`), light/dark theme switcher.
- **Phase 2 — MongoDB Auth & Admin-Provisioned Accounts:** `User` & `OtpChallenge` (with MongoDB 5-minute TTL index), `bcryptjs` password hashing, SHA-256 OTP hashing, JWT Bearer auth (`requireAuth`), and MongoDB-synced `biometricEnabled` setting. Admins can create accounts with only a User ID and password; name defaults to the ID. Email remains optional: email-backed accounts use OTP, while accounts without email sign in directly with their ID and password.
- **Phase 3 — Digital Pass QR & Service CRUD:** `ServiceRequest` Mongoose CRUD (`GET/POST/PATCH/DELETE /api/services` with IDOR user scoping), offline QR generation (`qrcode`), `/pass`, and public `/verify?code=...` gate check.
- **Phase 4 — Native Android Features & APK Build:**
  - `@capgo/capacitor-native-biometric` (`BiometricLockGate` on launch/resume + Web preview fallback)
  - `@capacitor/preferences` persistent native storage + `localStorage` sync
  - `@capacitor/app` Android hardware back-button navigation & Exit App confirmation modal
  - `@capacitor/status-bar` theme sync
  - `MainActivity.java` release-only `FLAG_SECURE` screen-capture protection + `allowBackup="false"`
- **Phase 5 — Bilingual EN/AR (RTL/LTR), Emerald Card UI & QR Scanner:**
  - Full **English / Arabic (`EN` ↔ `العربية`)** toggle with automatic `<html dir="rtl" | "ltr">` mirroring (`LanguageContext.tsx` + `i18n.ts`)
  - Clean emerald & dark card-based mobile design language (`Preferred Services` 2x2 interactive cards, subtle geometric emerald header pattern, custom AeroDesk adaptive launcher icon)
  - QR code image/camera decoder (`jsqr` + `@capacitor/camera`) on `/verify`
- **Phase 6 — Native Security Bridge, AES-GCM Vault & Mobile Activity Flows:**
  - Custom native Android plugin [`AeroSecurityPlugin.java`](web/android/app/src/main/java/com/aerodesk/portal/AeroSecurityPlugin.java) registered in [`MainActivity.java`](web/android/app/src/main/java/com/aerodesk/portal/MainActivity.java) checking APK signing certificate SHA-256, root binaries, emulator flags, `debuggable` state, USB debugging, and dynamic `FLAG_SECURE` toggle
  - Post-OTP Biometric Onboarding (`/enable-biometrics`), MongoDB-backed Airport Service Desks directory (`/locations` + `GET /api/locations`), and Device Security Center (`/security` + `GET/POST /api/security/*`)
  - Web Crypto `AES-GCM` encrypted offline Digital Pass vault (`web/src/lib/secureCache.ts`) with offline fallback banner on `/pass`
  - Mobile-parity emerald `#0B6E4F` header + `#242827` dark cards + `#7DD3AC` mint icon tokens across all pages

## Running Locally

1. **Start Backend API (`api/`):**
   ```powershell
   cd api
   npm.cmd run dev
   ```
   *(Ensure `api/.env` has `MONGODB_URI` and `JWT_SECRET` set.)*

2. **Start Website (`web/`):**
   ```powershell
   cd web
   npm.cmd run dev
   ```
   Open `http://localhost:3000`.

3. **Rebuild & Sync Android APK (`web/`):**
   ```powershell
   cd web
   npm.cmd run build
   npx.cmd cap sync android
   cd android
   .\gradlew.bat assembleDebug --no-daemon
   ```
   Output APK: `web/android/app/build/outputs/apk/debug/app-debug.apk`

4. **Testing APK Against Local PC API:**
   - **Android Emulator:** Automatically uses `http://10.0.2.2:4000`.
   - **Physical Android Phone (same Wi-Fi):** Enter `http://<YOUR_PC_LAN_IP>:4000` in the **API Endpoint Override** box on the Home screen and tap **Save & Test**.
