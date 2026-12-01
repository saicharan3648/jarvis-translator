# JARVIS 

**Break Language Barriers with AI** — A modern, Pure Light AI translation web application powered by React, TypeScript, Tailwind CSS, Framer Motion, Node.js/Express, Google Cloud Translation API, Web Speech API, and Speech Synthesis API.

## Architecture

- **`frontend/`**: React + TypeScript + Vite + Tailwind CSS + Framer Motion + Lucide React
  - Pure Light default theme (`#FFFFFF` canvas, soft lavender gradients, subtle glassmorphism, violet accents) + optional Dark mode toggle
  - Searchable language dropdown with `Auto Detect Language` and pinned favorite languages
  - Live Voice Recognition (Web Speech API) with animated listening indicator
  - Speech Synthesis output with target-language voice matching, voice selector, and adjustable speed (`0.5x`–`2.0x`)
  - Local Storage persistence for translation history, favorite languages, and theme preference
- **`backend/`**: Node.js + Express.js API proxy
  - Integrates `@google-cloud/translate` v2 securely using server-side environment variables
  - Exposes `/api/health`, `/api/languages`, `/api/detect`, and `/api/translate`

## Setup

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Configure Google Cloud Translation API
Copy the backend environment template:
```bash
cp backend/.env.example backend/.env
```
Then add **either**:
- `GOOGLE_TRANSLATE_API_KEY=your_api_key_here`
- **or** `GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json`

### 3. Run in development
```bash
npm run dev
```
- Frontend runs at `http://localhost:5173`
- Backend API runs at `http://localhost:5000` (proxied via `/api`)

## Scripts
- `npm run dev` — Run backend and frontend concurrently
- `npm run build` — Type-check and build the frontend production bundle
- `npm test` — Run backend and frontend test suites
