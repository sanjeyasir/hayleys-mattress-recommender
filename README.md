# Hayleys Mattresses — AI Biometric Sleep Matcher & Catalogue

A client-side Progressive Web App (PWA) that combines in-browser computer vision posture analysis with a deterministic ergonomic recommendation engine to match sleepers with mattresses from the Hayleys Mattresses portfolio.

**Live Site:** https://mattress-recommender-app.web.app

## Features

- **In-Browser Posture Analysis** — Uses MediaPipe Pose Landmarker (`@mediapipe/tasks-vision`) via the device webcam with an automatic optical fallback and body-preset simulator.
- **100% Private & Client-Side** — All scanning, biomechanical scoring, and PDF generation run locally in the browser with no image uploads or backend storage (aligned with Sri Lanka's PDPA No. 9 of 2022).
- **Deterministic Recommendation Engine** — Calculates optimal firmness, mattress size, and compatibility scores using posture geometry, weight/height ranges, sleeping position, and solo vs. couple motion-isolation needs, complete with step-by-step score derivations.
- **Interactive Catalogue & Comparison** — Browse the Hayleys mattress catalogue (Spring, Rubberized Coir, and Foam) and compare up to 3 models side by side.
- **Downloadable Sleep Prescription** — Generates a personalized PDF sleep prescription report directly in the browser via `jsPDF`.
- **Installable PWA** — Offline-capable caching and mobile installation via `vite-plugin-pwa`.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide React
- **Computer Vision:** `@mediapipe/tasks-vision`
- **Reporting & PWA:** `jsPDF`, `vite-plugin-pwa` (Workbox)
- **Linting:** Oxlint

## Project Structure

```text
├── public/                 # Static assets, fonts, mattress images, and PDF catalogue
├── src/
│   ├── components/         # Modals (assessment results, catalogue, prescription PDF, consent, etc.)
│   ├── cv/                 # MediaPipe posture geometry analysis
│   ├── data/               # Mattress catalogue dataset and asset mappings
│   ├── engine/             # Deterministic mattress recommendation engine
│   ├── hooks/              # Webcam and MediaPipe initialization hooks
│   ├── sections/           # Page sections (Hero, HowItWorks, CameraScanner, Comparison, etc.)
│   └── types/              # TypeScript interfaces
├── firebase.json           # Firebase Hosting configuration
└── vite.config.ts          # Vite & PWA build configuration
```

## Getting Started

### Prerequisites

- Node.js 20+ and npm

### Local Development

```bash
npm install
npm run dev
```

### Build & Preview

```bash
npm run build
npm run preview
```

### Lint

```bash
npm run lint
```

## Deployment

This application builds into a pure static bundle in `dist/` with no backend or database required.

### Firebase Hosting

```bash
npm run build
firebase deploy --only hosting
```

### Self-Hosting / Third-Party Static Server

Upload the contents of `dist/` to any static web server with the following configuration:

- **HTTPS required:** Needed for webcam access (`getUserMedia`) and PWA Service Worker registration.
- **Root hosting (`/`):** Built for deployment at a domain or subdomain root (update `base` and manifest paths in `vite.config.ts` if deploying under a subfolder).
- **SPA fallback:** Redirect unmatched routes to `/index.html`.
- **CSP allowlist (if used):** Allow `cdn.jsdelivr.net`, `storage.googleapis.com`, `fonts.googleapis.com`, and `fonts.gstatic.com` for MediaPipe models and web fonts.
