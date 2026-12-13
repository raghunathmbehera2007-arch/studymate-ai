# STUDYMATE AI

**Your Personal AI-Powered Learning Companion.**

A modern, futuristic, full-stack educational web application built with **React + Vite + TypeScript**, **Tailwind CSS**, **Framer Motion**, **Recharts**, **Firebase (Auth + Firestore)**, and **Google Gemini API (`@google/genai` with `gemini-4-hydrogen`)** via a secure Node/Express backend proxy.

## Key Features & Modules

1. **Landing Page** — Animated futuristic dark navy & purple glassmorphism UI, features overview, workflow walkthrough, testimonials, and instant Student Demo launch.
2. **Authentication** — Student signup, login, password reset, Google Sign-In (when Firebase is configured), and instant Demo Student / Demo Admin preview mode.
3. **Student Dashboard** — Personalized greeting, total study hours, completed chapters, upcoming tasks, recent activities, Recharts analytics, and quick module access.
4. **AI Doubt Solver** — Step-by-step AI tutor chat with subject & explanation-depth selectors and persistent conversation history.
5. **Smart Notes** — Real client-side PDF text extraction (`pdfjs-dist`), AI-structured summaries, important points, key definitions, study tips, saved library, and Markdown/Print download.
6. **AI Quiz Generator** — Timed MCQs generated from uploaded PDFs, saved Smart Notes, or custom topics across Easy/Medium/Hard difficulty with score calculation and explanations.
7. **Study Planner** — Subjects & chapters tracker, daily scheduled time slots, deadlines, priority levels, and completion logging.
8. **Question Bank** — Filter by subject, unit, and marks (2M / 5M / 10M), bookmark important questions, view model answers, and request AI exam breakdowns.
9. **Student Profile** — Editable profile, learning statistics, dynamic achievement badges, settings, password reset, and JSON data export.
10. **Admin Dashboard** — Platform KPIs & charts, student management, study resource publishing, and question bank management.

## Security Architecture

- `GEMINI_API_KEY` is read **strictly on the Node/Express backend** (`server/index.js`) and is **never** prefixed with `VITE_` or bundled into frontend JavaScript.
- Client-side Firebase configuration uses `VITE_FIREBASE_*` public web identifiers alongside production `firestore.rules`.

## Local Setup

1. Copy `.env.example` to `.env` and fill in your credentials:
   - `GEMINI_API_KEY` (server-side Gemini API key; without it, AI endpoints run in transparent offline preview mode)
   - `VITE_FIREBASE_*` (optional; without them, data persists cleanly in `localStorage` for immediate local exploration)
2. Install dependencies and start both the Express API (`:3001`) and Vite frontend (`:5173`):

```bash
npm install
npm run dev
```

3. Production build & start:

```bash
npm run build
npm start
```
