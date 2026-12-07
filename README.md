# Annam Alavu

Offline-first nutrition, sugar, macro, and portion-tracking app tailored for Indian meals (`katori`, `roti`, `piece`, oil/ghee adjustments) alongside everyday cafe, wrap, and fast-food items, packaged for web and Android via Capacitor.

## Project Structure

```text
AnnamAlavu/
├── Annamalavu-UI-main/        # React 19 + TypeScript + Vite + Tailwind CSS v4 + Capacitor Android app
│   ├── android/               # Native Android Gradle project
│   ├── public/                # PWA manifest, favicons, and web icons
│   ├── resources/             # Master Capacitor icon & splash assets
│   └── src/                   # UI components, hooks, types, offline storage, insights & food dataset
├── assets/
│   └── icons/
│       ├── raw/               # Original app icon artwork
│       └── processed/         # Transparent emblem, adaptive foreground/background, 1024px master icons
├── data/
│   ├── raw/                   # ICMR-NIN IFCT 2017 PDF & Anuvaad INDB 2024.11 XLSX sources
│   └── processed/             # Normalized JSON datasets (IFCT 2017, curated Indian & cafe foods)
└── scripts/
    ├── extract_food_data.py   # Extracts & unifies IFCT 2017 PDF + Anuvaad INDB XLSX + curated foods
    └── process_icons.py       # Cleans raw icons and generates web/PWA/Android master assets
```

## Key Features

- **1,626-item Food Dataset:** Combines ICMR-NIN IFCT 2017 raw foods, Anuvaad INDB 2024.11 Indian dishes, curated Indian portion profiles, and everyday cafe/wrap/fast-food items (`French Fries`, `Paneer Wrap`, burgers, bowls, salads, sodas, pastries, dips).
- **Portion, Oil & Sugar Tracking:** Smart `flat` (`Small`/`Medium`/`Large`/`Grams`), `bowl_liquid` (`Katori`/`Large Bowl`/`Tbsp`/`Grams`), and `countable` (`Piece`/`Wrap`/`Can`/`Grams`) selectors with `Dry`/`Low Oil`/`Standard`/`Extra Ghee` fat adjustments and per-meal/daily **Sugar (`g`)** tracking.
- **Reliable Offline Persistence:** Saves meal logs, daily nutrition totals, targets, body metrics, and theme/settings to `localStorage` with asynchronous IndexedDB mirroring (`annam_alavu_db`), JSON export/restore, and a **Reset All Data** control.
- **Modular Day Meal Insights:** `generateDayMealInsights` evaluates calorie pacing, protein adequacy, sugar intake, carb/fiber balance, sodium/micronutrients, and meal/workout distribution, with extensible rule hooks and an async provider interface for future mini-AI upgrades.

## Development & Android Build

```bash
cd Annamalavu-UI-main
npm install
npm run dev          # Start Vite dev server
npm run lint         # TypeScript check (tsc --noEmit)
npm run build        # Production web build -> dist/
npm run cap:sync     # Build web bundle & sync into android/
npm run cap:open     # Open android/ in Android Studio to run or sign .apk/.aab
```
