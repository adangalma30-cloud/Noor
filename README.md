# NOOR — Your Daily Prayer Companion

> **0.0.5** — smart features, personalization & monetization foundation: **editable prayer
> times** (per-prayer manual adjustment with ±1/±5 nudges, reset, calculated-vs-adjusted badges,
> preserve-on-move), **Ramadan** (offline countdown, Ramadan mode with suhoor/iftar reminders,
> fasting tracker, Laylat al-Qadr in the last ten nights), **daily features** (Verse of the Day,
> Dua of the Day, adhkar progress, Jummah reminder, Quran goal + streaks), **smart
> notifications** (prayer alerts, daily reminders, Ramadan milestones — scheduled on-device,
> restored after restart), a **customisable home dashboard**, **home-screen widgets**
> (next prayer, today's times, Ramadan, Tasbeeh counter), and a **NOOR Premium foundation**
> (no fake purchases; everything essential stays free) with a voluntary **Support NOOR** page.
> 0.0.4: per-architecture APKs + release builds + automated emulator install test; Smart Tasbeeh.

A complete, **offline-first** Islamic prayer app for Android (iOS-ready), built with React Native + Expo.
No accounts, no subscriptions, no internet required — everything works in airplane mode.

## Features

**Prayer times & notifications**
- The five daily prayers calculated on-device (`adhan` library) — never from an API
- 12 calculation methods (Muslim World League, Egyptian, Umm al-Qura, ISNA, Karachi, Diyanet…)
- Shafi'i (standard) and Hanafi Asr
- Manual city selection from a bundled database of 34,000+ cities, or GPS
- **Editable prayer times (0.0.5)**: edit any prayer with a native time picker or ±1/±5-minute
  nudges; the edited time drives the notification *and* the Adhan alarm; other prayers are never
  touched; "Reset to calculated time" per prayer or globally; calculated-vs-adjusted badges;
  adjustments survive restarts, and moving location or changing the calculation method offers to
  keep or reset them
- Live countdown to the next prayer, sunrise display, 12/24-hour clock
- Notifications at prayer time **and** a configurable reminder before (5–30 min)
- The adhan plays as the notification sound at prayer time — **with the app closed and the phone locked**
- Per-prayer adhan assignment and per-prayer on/off toggles
- Exact alarms (AlarmManager) with a boot receiver — alarms survive device restarts

**Smart notifications (0.0.5)**
- Prayer-time alerts and early warnings, morning/evening adhkar, daily Quran reminder,
  Jummah (Fridays, optional Surah Al-Kahf note), Ramadan milestones (30/14/7/1 days),
  suhoor (configurable lead before Fajr), iftar (Maghrib) and Laylat al-Qadr in the last ten nights
- Every reminder has its own enable switch and schedule; sound and vibration options
- Scheduled on-device — they fire with the app closed and are re-registered after device restart;
  device notification settings always win

**Ramadan (0.0.5)**
- Fully offline countdown (days + hours + minutes) with expected first day (Hijri-derived),
  preparation message and Eid al-Fitr countdown; auto-rolls to the next Ramadan after the season
- Manual ±1-day moon-sighting adjustment for the expected first day
- Ramadan mode (auto during Ramadan or manual): suhoor/iftar reminders, fasting tracker,
  Laylat al-Qadr reminders in the final ten nights, quick access to Quran, adhkar and daily dhikr

**Daily features (0.0.5)**
- Verse of the Day (Arabic, transliteration, translation, surah:ayah reference, bookmark, share) —
  text always read from the verified local Quran database, never generated
- Dua of the Day from the bundled authentic duas collection (bookmarkable)
- Daily adhkar progress (morning / evening / before sleeping / after prayer)
- Jummah reminder (customisable time) and a daily Quran goal with streaks

**Adhan library**
- 10 bundled, properly licensed recordings: a complete five-per-prayer set from Doha
  (the Fajr recording includes the additional Fajr phrase), Makkah Haram, Makkah Fajr,
  Al-Aqsa, Cairo (Abdul Baset) and a Fajr adhan by Fouad Adan — different muezzin voices
- Preview every recording; set a different adhan for each prayer; favourite default
- Import your own adhan audio — stored locally, never uploaded

**Quran library**
- Complete Arabic text of all 114 surahs (Uthmani script) — fully offline
- Three-layer verse display (v0.0.2): Arabic, **transliteration** (verified quran.com
  romanization dataset) and translation, in any combination of the six display modes
- Translations: The Clear Quran English (Talal Itani) and **Kiswahili/Swahili**
  (Ali Muhsin Al-Barwani) — selectable, fully attributed
- All layers stored in a local **SQLite database** (`assets/data/quran.db`) — no
  network, works in airplane mode; per-verse play, bookmark and share
- Three bundled reciters (H. Muammar ZA, Saad Al-Ghamdi, Atcovi-CC0 samples) with
  different voices; unlimited imported reciters
- Full-surah playback with play/pause, next/previous surah, repeat surah, adjustable speed
- Verse repeat and "play from verse" with per-ayah recitation sets (import naming below)
- Background playback with the screen off; bookmarks; last-read position; daily reading goal

**Islamic tools**
- Digital Tasbeeh counter (presets, targets, saved totals, haptics) — with (v0.0.4) the **Smart
  Tasbeeh**: customisable Dhikr sequences with automatic advancement at the target (vibrate →
  mark complete → advance → reset), targets 10/33/34/99/custom, add/reorder/remove phrases,
  daily statistics, and progress that survives app restarts
- Qibla compass (device magnetometer + computed bearing)
- Hijri calendar with Islamic events (Umm al-Qura style conversion, **±1 day adjustment (0.0.5)**;
  Mawlid al-Nabi shown only if enabled in Settings)
- Morning & evening Adhkar and post-prayer Adhkar with counters
- Daily Duas and 99 Names of Allah — with (v0.0.3) an interactive **Asma ul Husna** screen:
  all 99 names with Arabic (RTL), transliteration, English meaning, a short explanation of
  each name, search, favourites and **per-name authentic pronunciation audio** (99 individual
  recordings bundled offline — play, replay and stop; no streaming, no TTS, no downloads)
- Prayer tracker with streaks and a monthly view

**Home dashboard & widgets (0.0.5)**
- Customisable home dashboard: choose which cards appear — next-prayer countdown, today's
  schedule, Ramadan countdown, daily verse & reminder, dhikr shortcuts, Quran progress,
  Hijri date, Qibla shortcut
- Four home-screen widgets (Android): next prayer + countdown, today's prayer times,
  Ramadan countdown, and a Tasbeeh quick counter (tap to count)
- Widgets are battery-conscious: refresh on state changes, on screen-on, and on an inexact
  minute tick; they hold their state in SharedPreferences and need no internet

**NOOR Premium foundation (0.0.5)**
- Everything essential — prayer times, notifications, the Quran (Arabic, translation,
  transliteration), basic audio, the 99 Names, Tasbeeh, Qibla, Ramadan countdown and
  offline essentials — is **free forever**, never gated
- Premium (optional, later): themes, advanced personalization, expanded recitation libraries,
  extra audio collections, advanced listening controls, multiple Dhikr routines, detailed stats,
  extra widget designs
- **No fake payment screens.** Purchases will run through Google Play Billing when Premium
  launches; until then the app says so honestly. Restore purchases is wired to the same
  entitlement interface
- **Support NOOR** is a voluntary page — no pressure, no interruptions during worship, no
  misleading claims, no mandatory payments

**Design**
- Premium dark-green / emerald / gold / white interface, light & dark themes
- Mosque-themed gradient home screen with countdown ring, dates (Gregorian + Hijri), city,
  current prayer and quick access to Quran, Adhan, Tasbeeh and Qibla

## Requirements

- **Node.js 22.13+, 24.3+ or 26+** (Expo SDK 58 requirement)
- npm 10+
- For APK builds: an [Expo](https://expo.dev) account (free) with EAS, or Android Studio for local builds

## Run in development

```bash
npm install
npx expo start
```

Scan the QR code with **Expo Go** on Android. (Custom notification sounds and imported-audio
features require a development/production build — see below.)

## Build the installable APK

### Option A — EAS Build (recommended, no Android Studio needed)

```bash
npm install -g eas-cli
eas login
eas build:configure
eas build -p android --profile preview     # produces an installable .apk
```

The `preview` profile builds a shareable APK (not an app bundle). Download the APK from the
EAS dashboard and install it on any Android device.

### Option B — local build

```bash
npx expo prebuild -p android
cd android && ./gradlew assembleRelease
# APK lands in android/app/build/outputs/apk/release/
```

You need the Android SDK + JDK 17 for Option B.

### Updating the app

Bump `version` (and `android.versionCode`) in `app.json`, commit, push, then run
`eas build -p android --profile preview` again and distribute the new APK.

## Offline guarantees

- Prayer times: computed on-device from your saved coordinates — no API calls, ever
- Quran text and translation: bundled inside the app package
- Adhan audio and city database: bundled; user-imported audio is stored in app-private storage
- Settings, bookmarks, tasbeeh counts and prayer history: local storage only
- There is no login, no analytics, no network permission used for any essential feature

## Startup reliability

- Launch shows the Islamic splash (v0.0.3: Bismillah calligraphy in the bundled Amiri font with
  transliteration and meaning, a golden mosque scene, and the NOOR wordmark with tagline —
  staggered fade-ins, timer-driven, ~2.5 s, then a smooth fade to the dashboard), then the home
  dashboard — saved settings load with a **3-second timeout**, and the splash is force-hidden
  within **4 seconds** no matter what
- The Amiri Arabic fonts are embedded natively at build time (never fetched, never a startup gate)
- Audio mode, imported-recitation library and notification scheduling start *after* the dashboard is on screen; none of them can block it
- If startup genuinely fails (e.g. device storage error), the app shows a clear message with a **Retry** button — never an endless loading screen
- The splash animation is cosmetic only (fade choreography) and hands over to the dashboard automatically — it can never prevent the app from opening
- Debug APKs embed the full JS bundle (`plugins/withStandaloneJsBundle.js`), so the sideloaded app runs standalone — it never needs a dev server
- `scripts/run-startup-smoke.sh` runs the startup-sequence tests (timeout, corrupt data, storage failure) against the real modules

## Loading the full recitation library

The bundled recitations are a curated sample (both reciters' complete sets are gigabytes).
To load every surah:

```bash
python3 scripts/fetch-recitations.py --reciter muammar --out ./quran-audio   # CC0, 114 surahs
```

Then in the app: **Adhan → Import recitation files**, and select the downloaded files
(`036.mp3` = surah 36 whole; `036005.mp3` = surah 36 ayah 5, enables verse repeat).
Files are copied into app storage — nothing is uploaded.

## Android background behaviour & battery

- Notifications use Android exact alarms and expo-notifications' boot receiver re-registers
  them after restarts; Noor also reschedules on every app launch
- On aggressive devices (Xiaomi, Huawei, Samsung, Oppo…): set Noor's battery usage to
  **Unrestricted** and allow **Alarms & reminders** (Settings → Apps → Noor → Battery).
  The in-app guide is under Settings → About
- Adhan sound respects Do Not Disturb and the system notification volume, by design

## Note on adhan & recitation audio

All bundled recordings are public-domain / CC0 (see `LICENSES.md` for provenance of each
track). Noor does **not** bundle copyrighted recitations or AI-generated Quran audio. If you
import recordings you must have the rights to use them.

## Project structure

```
app.json                  Expo config (permissions, notification sounds, icons)
src/app/                  Screens (expo-router): tabs + tools + surah reader
src/lib/                  prayer.ts (adhan), schedule.ts (alarms), hijri.ts, qibla.ts,
                          store.ts (local persistence), library.ts (audio registry), audio.ts,
                          prayerOverrides.ts, ramadan.ts, daily.ts, reminderSpecs.ts,
                          reminders.ts, premium.ts, widgets.ts (0.0.5)
src/data/                 Quran text (114 surahs), English translation, cities, adhkar,
                          duas, 99 names, bundled audio registry
modules/noor-widget/      Android home-screen widgets (Kotlin AppWidgetProviders + RemoteViews)
assets/audio/             Bundled adhan + recitation recordings
assets/images/            Icons and splash (generated artwork)
scripts/fetch-recitations.py  Downloads the full CC0 recitation sets for import
```

## Verification checklist (what we tested)

- [x] TypeScript compiles clean (`npx tsc --noEmit`)
- [x] Android bundle builds (`npx expo export --platform android`)
- [x] Prayer times validated against published Nairobi references (MWL 18°/17°, Shafi'i Asr)
- [x] Hijri conversion validated against Umm al-Qura (11 Nov 2026 = 1 Jumada al-Akhirah 1448)
- [x] Quran text integrity: exactly 6,236 ayahs across 114 surahs
- [x] 0.0.5 logic tests: 25/25 (`scripts/run-005-tests.sh`) — override math, Ramadan countdown
      & milestones, verse-of-day determinism, streaks, reminder schedules, premium entitlement
- [x] Startup smoke tests: 7/7 (`scripts/run-startup-smoke.sh`) — timeout, corrupt data,
      storage failure paths
- [x] Smart Tasbeeh tests: 11/11 (`scripts/run-tasbeeh-tests.sh`)
- [ ] On-device: adhan with the app closed / phone locked (uses Android notification sound)
- [ ] On-device: alarms after device restart (boot receiver + reschedule-on-launch)
- [ ] On-device: full airplane-mode pass (all core features)
- [ ] On-device: widget rendering on the home screen + tap-to-count Tasbeeh widget
      (receivers, layouts and state sync are built and merged; home-screen behaviour and
      battery impact need a physical device — not verified here)
- [ ] On-device: Samsung-specific battery/behaviour checks

Items marked `[ ]` need a physical Android device — walk through them after installing the APK.

## License

App code: MIT. Bundled content: see `LICENSES.md`.
