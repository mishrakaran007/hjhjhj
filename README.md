# Sangharsh Battalion

**Indian Army Recruitment Preparation, Learning & Student Management Platform**

Sangharsh Battalion is a full-stack preparation platform built for Indian Army aspirants across Agniveer GD, Technical, Clerk/SKT, Tradesman, and additional recruitment categories. It combines structured learning modules, timed mock examinations, progress tracking, recruitment advisories, founder mentorship, and role-based administration.

---

## Key Features

- **Recruitment Pathways & Eligibility**: Track-specific overview for Agniveer General Duty (GD), Technical, Clerk/SKT, Tradesman, and configurable recruitment categories.
- **Learning Centre (LMS)**: Structured hierarchy (`Track → Subjects → Chapters → Lessons → Resources`) with PDFs, YouTube lessons, notes, bookmarks, and completion tracking.
- **Timed Mock Examination Centre**: Practice tests with question bank evaluation, automatic scoring, and performance analytics (Chart.js).
- **Student Dashboard**: Personalized onboarding, study/fitness logs, task planner, bookmarks, notifications, and support tickets.
- **Founder Profile & Direct Contact**: Founder profile for **Mishra Karan Vickybhai** showcasing his real Indian Army recruitment journey (Agniveer GD & Tradesman written/physical/medical stages completed; name not included in final merit list), WhatsApp/Call/Email actions, and a database-backed **Ask Karan** inquiry form with unique reference IDs.
- **Premium Call Letter & Form-Filling Assistance**: Subscription-gated admit card / call letter uploads, private document handling, trade preference submissions, and secure file downloads.
- **Admin Command Panel**: Animated military-editorial command console for managing users, Founder DP (persisted in PostgreSQL), founder questions, LMS content, mock exams, call letters, PDFs, videos, history archive, notifications, and audit logs.
- **Consistent Design System**: Unified Lucide SVG icon system (`1.75` stroke), Oswald / Inter / Roboto Mono typography, sharp zero-pill geometry, and smooth compositor-only card/banner animations with `prefers-reduced-motion` compliance.

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons, Chart.js
- **Backend**: Node.js, Express, TypeScript (`tsx server.ts`)
- **Database**: PostgreSQL (Cloud SQL) with Drizzle ORM
- **Authentication**: Firebase Authentication (Google Sign-In) & Firebase Admin SDK
- **Validation & Uploads**: Zod, Multer

---

## User Roles

The platform supports **3 roles**:

| Role | Access |
| --- | --- |
| `student` | Default role for new sign-ups — learning centre, mock exams, progress tracking, support tickets, and optional premium call letter/form assistance. |
| `executive` | Assigned guidance officer role — view and manage assigned student recruitment applications via the Executive Dashboard. |
| `admin` | Full administrator role — complete access to the Admin Panel, users, Founder DP & questions, LMS, exams, call letters, media, and audit logs. |

---

## Project Structure

```text
.
├── index.html                        # HTML entry point
├── server.ts                         # Express + Vite full-stack server
├── package.json                      # Dependencies & npm scripts
├── tsconfig.json                     # TypeScript configuration
├── vite.config.ts                    # Vite build configuration
├── firebase-applet-config.json       # Public Firebase client configuration
├── .env.example                      # Environment variable template (no secrets)
├── src/
│   ├── App.tsx                       # Main SPA router, navigation & auth shell
│   ├── index.css                     # Design tokens, typography & animations
│   ├── types.ts                      # Shared TypeScript interfaces
│   ├── components/                   # Views & Admin/Dashboard/LMS modules
│   ├── routes/                       # Express API routers (founder, LMS, assistance)
│   ├── middleware/                   # Auth & role-checking middleware
│   ├── db/                           # Drizzle PostgreSQL schema, config & seeds
│   └── lib/                          # Firebase client helper & utilities
├── public/assets/                    # Static media assets
└── sangharsh-battalion-php/          # Standalone HTML/CSS/JS/PHP (MySQL PDO) export
```

> **Standalone PHP/MySQL Export**: The `sangharsh-battalion-php/` folder contains a separate HTML, CSS, JS, and PHP 8+ (MySQL PDO) version styled to match the main app, enhanced with Barba.js, Anime.js, and Locomotive Scroll. See `sangharsh-battalion-php/README.md` for XAMPP/cPanel setup.

---

## Local Development (VS Code)

1. **Clone or extract the repository** and open the folder in Visual Studio Code.

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your PostgreSQL and optional integration values:
   ```bash
   cp .env.example .env
   ```

4. **Push the PostgreSQL database schema**:
   ```bash
   npx drizzle-kit push --config=src/db/drizzle.config.ts
   ```

5. **Start the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Starts the Express + Vite development server on port `3000`. |
| `npm run build` | Builds the production frontend bundle into `dist/`. |
| `npm run start` | Runs the server (`tsx server.ts`). |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |

---

## Environment Variables

See `.env.example` for the full list of variables (do **not** commit real secrets):

- `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD` — PostgreSQL database credentials
- `ADMIN_EMAIL` — Verified Firebase email granted initial `admin` access
- `APP_URL` — Public base URL of the running application
- `GEMINI_API_KEY` — Runtime API key (optional, server-side only)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` — Optional payment gateway verification keys

---

## Security Notes

- Never commit `.env`, API secrets, private keys, or uploaded user documents.
- `.gitignore` excludes `node_modules/`, `dist/`, `.env*` (keeping `.env.example`), `uploads/`, `public/downloads/`, and `*.zip`.
- Uploaded Founder DP photographs are validated by MIME type and magic bytes and stored persistently in PostgreSQL (`founder_profile.photo_data` / `photo_mime`).

---

## Direct Contact

- **Founder**: Mishra Karan Vickybhai — SANGHARSH BATTALION
- **Phone**: +91 99749 96684
- **Email**: mishrakaran2006@gmail.com
- **Hours**: Mon - Sat
