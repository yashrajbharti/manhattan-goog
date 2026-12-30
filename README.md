# Manhattan Goog

A local-first **Google NYC & Remote** interview preparation and job-search workspace — combining a tactile daily interview warmup studio, a 108-question public Google HR & PM Q&A bank, LinkedIn networking tracker, streak calendar with freeze protection, curated Google roles with interactive campus map, tailored resumes/cover letters, and a rolling **3-per-30-day** Google application quota tracker.

## Features

- **Daily Interview Warmup & 108 Q&A Bank**
  - Balanced **5-Question Warmup** sessions across `Background`, `Behavioral (STAR)`, `HR & People Ops`, `Project & Program Mgmt`, `Situational`, and `Googleyness & Leadership`, prioritizing unpracticed prompts.
  - Speak or type answers with instant local **Warmup Insights** (word count, estimated speaking pace, STAR structure signals, quantified metrics, filler-word count, and role key terms), plus collapsible **What Google looks for** guides and model answers.
  - Browse, search, filter by track/category, and mark items completed in the **All 108 Q&A** library.
  - Optional server-backed Gemini endpoints (`/api/interview/judge`, `/api/interview/transcribe`, `/api/interview/tts`) for AI rubric scoring, audio transcription, and natural question read-aloud when `GEMINI_API_KEY` is configured.
- **Google Connections & Networking**
  - Track outreach statuses (`Not started` → `Requested` → `Connected` → `Chatted`) with editable, copy-ready intro messages and LinkedIn discovery presets for Google NYC HR, People Ops, and Program Management peers/recruiters.
- **Practice Streak & 3-Day Freeze Calendar**
  - Tracks daily interview practice and networking streaks across a 7-day strip and full monthly calendar, automatically bridging up to 3-day rest gaps with streak freeze protection.
- **Google NYC & Remote Roles + Interactive Campus Map**
  - Curated **HR & People Ops** and **Project Manager** roles across Google NYC campuses (Chelsea `111 8th Ave`, `Pier 57`, `St. John's Terminal`, `85 10th Ave`) and US Remote, plus custom posting paste/import.
  - Switch between **List**, **Split**, and **Leaflet Map** views and open per-role workspaces with tailored resumes, cover letters, form-fill snippets, common Q&A, and tailored questions to ask interviewers.
- **Two-Track Resume Studio & Rolling 3-per-30-Day Tracker**
  - Manage reusable **HR & People Ops** and **Project Manager** base resumes with live preview, inline editing, PDF export (**jsPDF**), cover letter templates, and form-fill profiles.
  - Full application tracker with inline status/track/date controls, CSV export, and automatic calculation of Google's **3 applications per rolling 30-day window** (including next slot unlock date).
- **Private Local AI, Bilingual UI & PWA**
  - Optional in-browser [`HuggingFaceTB/SmolLM2-360M-Instruct`](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct) Web Worker via `@huggingface/transformers` for local tailoring.
  - Full **English (`EN`)** and **Ukrainian (`UA`)** interface, system-aware light/dark themes with per-tab color accents, and installable PWA support via `vite-plugin-pwa`.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Base UI / shadcn (`@base-ui/react`), Lucide icons
- **Maps, Dates & Export:** Leaflet, `react-day-picker`, `date-fns`, jsPDF
- **AI & Voice:** `@google/genai` (optional server routes in `server.ts`), `@huggingface/transformers` (Web Worker), Web Speech API
- **Server & PWA:** Express + Vite middleware (`server.ts`), `vite-plugin-pwa` (Workbox)

## Getting Started

### Prerequisites

- **Node.js** 22+ (or Bun)

### Run Locally

1. Clone the repository:
   ```bash
   git clone https://github.com/yashrajbharti/manhattan-goog.git
   cd manhattan-goog
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. *(Optional)* Enable server-side AI coaching, transcription, and TTS by copying `.env.example` to `.env` and adding a Gemini API key:
   ```bash
   cp .env.example .env
   ```
4. Start the local dev server:
   ```bash
   npm run dev
   ```
5. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite dev server on port `3000` |
| `npm run build` | Builds the production static bundle into `dist/` |
| `npm run preview` | Serves the production build locally via Vite preview |
| `npm run start` | Runs `server.ts` directly with Node |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`) |
| `npx tsx --test src/utils/logic.test.ts` | Runs the unit test suite |
| `npm run clean` | Removes build output (`dist/`, `server.js`) |

## Project Structure

```text
├── .github/workflows/deploy-pages.yml   # GitHub Pages static build & deploy workflow
├── components/ui/                       # Reusable Base UI / shadcn primitives
├── public/                              # Icons & PWA manifest assets
├── server.ts                            # Express + Vite server & optional Gemini interview routes
├── src/
│   ├── components/                      # Interview Warmup, Connections, Streak, Roles, Resumes, Tracker UI
│   ├── data/                            # 108 Q&A bank, Google roles, network contacts, base resumes
│   ├── hooks/                           # PWA install hook
│   ├── utils/                           # Interview coach, streak math, 30-day quota, tailoring, PDF, i18n
│   ├── workers/localAiWorker.ts         # In-browser Transformers.js Web Worker
│   ├── App.tsx                          # Main shell & localStorage persistence
│   └── types.ts                         # Domain TypeScript types
└── vite.config.ts                       # Vite + Tailwind v4 + PWA configuration
```

## Privacy & Data Storage

All practice attempts, streak history, networking notes, resumes, cover letter templates, custom listings, and application tracker rows are stored locally in your browser's `localStorage`. Local personal PDF assets under `public/assets/aistudio/` and `.env` files are excluded from Git via `.gitignore`.

## Deployment

This project builds to a static site (`base: './'` in `vite.config.ts`) for **GitHub Pages** (note that static hosting runs all client-side features — including local Warmup Insights, 108 Q&A bank, Streaks, Connections, Roles, Resumes, Tracker, and in-browser AI — while the optional `/api/interview/*` endpoints require running `server.ts` with `GEMINI_API_KEY`).

## License

This project is licensed under the [MIT License](LICENSE).
