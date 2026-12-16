<div align="center">

# 🏥 ApnaDoc

### Hospital Management System

**A bilingual (English / हिंदी) healthcare platform for patients and hospital administrators — appointments, bed bookings, an AI health assistant, and emergency services in one place.**

[![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A520-339933?logo=nodejs&logoColor=white)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8%2B-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Modules-F7DF1E?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![CSS](https://img.shields.io/badge/CSS-Hand--written-1572B6?logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![Tests](https://img.shields.io/badge/tests-32%20unit%2FAPI%20%2B%207%20E2E-brightgreen)](#-testing)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)

[Features](#-features) · [Tech Stack](#-tech-stack) · [Architecture](#-architecture) · [Getting Started](#-getting-started) · [API](#-api-reference) · [Testing](#-testing) · [Deploying to Vercel](#️-deploying-to-vercel)

[**🚀 Live Demo: apna-doc.vercel.app**](https://apna-doc.vercel.app)

</div>

---

## 📖 Overview

**ApnaDoc** is a full-stack hospital management web application built with **server-rendered HTML, hand-written CSS, vanilla JavaScript ES modules, Node.js, Express, and MySQL**. It was designed as a production-style rebuild of a healthcare booking platform — no frontend framework, no CSS framework, no CDN dependencies.

Patients can register and sign in, book doctor appointments, reserve hospital beds, chat with an AI health assistant, find nearby emergency services, and contact the hospital. Administrators get dedicated management screens to move appointments and bed bookings through their workflows and browse patient records.

Every screen — including dynamic cards, filters, validation messages, widgets, dates, and AI chat replies — switches instantly between **English** and **हिंदी** without a page reload.

---

## ✨ Features

### 🌐 Bilingual by design
- One-click **English / हिंदी** toggle in the navigation, persisted in `localStorage` (`apnadoc.language`) and applied instantly across the current page.
- Static content, dynamically rendered cards, dropdowns, custom date picker, validation errors, status badges, and toast messages all follow the selected language.
- AI assistant replies are generated in the selected language only, and the chat resets on language change so mixed-language replies never linger.
- User-entered data (names, addresses, reasons, emails, phone numbers) is preserved exactly as stored.

### 🧑‍⚕️ Public
- **Homepage** with hero, services, statistics, testimonials, and FAQ sections.
- **Authentication** in a single tabbed screen: patient login, patient registration, and admin passcode login.
- **Emergency finder** using browser geolocation, Haversine distance calculation, nearest-first sorting, call links, and Google Maps directions.
- **Contact page** with client-side validation and a success confirmation state.

### 🩺 Patient portal
- **Dashboard** with quick actions, upcoming appointments, recent activity, and health tips.
- **My appointments** with status badges, doctor and department details, date, time, and reason.
- **Book appointment** with cascading Department → Doctor → Time Slot selection, an accessible custom date picker, validation, success screen, and SMS confirmation.
- **Book bed** with bed type, ward, admission/discharge dates, emergency contact, reason, medical history, validation, success screen, and SMS confirmation.
- **AI health assistant** with quick questions, typing indicator, Enter-to-send, auto-scroll, and server-side OpenAI integration with safe demo fallbacks.

### 🛠️ Admin portal
- **Dashboard** with links to all management screens.
- **Appointment management** with search, status filtering, live statistics, empty states, and guarded status transitions:
  - `pending → confirmed | cancelled`
  - `confirmed → completed | cancelled`
- **Bed management** with search, status filtering, live statistics, empty states, and guarded status transitions:
  - `pending → confirmed | cancelled`
  - `confirmed → occupied | cancelled`
  - `occupied → discharged`
  - Confirming a bed assigns a ward bed number (`ICU-`, `P-`, `G-`) only if one is not already set.
- **Patient directory** with search, status filtering, contact details, medical history, and last-visit information.

---

## 🧰 Tech Stack

| Layer | Technology | Notes |
| --- | --- | --- |
| **Frontend** | HTML5, hand-written CSS3, vanilla JavaScript (ES modules) | Server-rendered views hydrated with per-page controllers; no framework, no CDN |
| **Backend** | Node.js (≥20) + Express 4 | REST API + server-side page routing |
| **Database** | MySQL 8+ via `mysql2/promise` | `utf8mb4` throughout, pooled connections, `DATE` stored as strings |
| **Sessions** | `express-session` + `express-mysql-session` | Session IDs regenerated on login, stored in MySQL |
| **Auth** | `bcrypt` password hashing, admin passcode | Role guards for patient and admin routes |
| **Validation** | `zod` (server) + matching client-side rules | Identical field messages on both sides |
| **AI assistant** | OpenAI Chat Completions (`openai` SDK) | Default model `gpt-6-luna`, language-specific prompts and fallbacks |
| **SMS** | Twilio | Bilingual confirmation templates; logs demo SMS when credentials are absent |
| **Security** | `helmet`, `express-rate-limit`, parameterized SQL | Same-origin API checks, CSP, secure cookies in production |
| **Icons & fonts** | `lucide-static` SVGs inlined at runtime, self-hosted Inter (Latin subset) | Zero external asset requests |
| **Testing** | Node built-in test runner, `supertest`, Playwright | 32 unit/API tests + 7 browser E2E tests |

---

## 🏗️ Architecture

```mermaid
flowchart LR
  B["Browser<br/>HTML + CSS + Vanilla JS ES modules"] -->|"HTTP + session cookie"| E["Express app<br/>src/app.js"]
  E --> P["Page router<br/>server-rendered views"]
  E --> A["REST API<br/>/api/*"]
  A --> V["zod validation<br/>+ auth middleware"]
  V --> S["Services<br/>OpenAI · Twilio · dates · templates"]
  V --> DB[("MySQL 8<br/>mysql2 pool")]
  S --> DB
  E --> ST[("MySQL session store")]
  S -.-> O["OpenAI API (optional)"]
  S -.-> T["Twilio SMS (optional)"]
```

**Request flow**

1. Pages are rendered from `views/` templates by `src/routes/pages.js`; protected routes redirect unauthenticated users to `/auth`.
2. Each page loads its controller from `public/js/pages/`, which hydrates icons, initialises the language runtime, and calls the JSON API.
3. API routes validate input with shared `zod` schemas, enforce auth/roles, persist to MySQL, and trigger optional SMS/AI services.
4. Errors are handled centrally; validation failures return `400` with `{ error, fieldErrors }`.

---

## 📁 Project Structure

```text
ApnaDoc-Hospital-Management-System/
├── api/
│   └── index.js                    # Vercel serverless entry point for the Express app
├── public/
│   ├── css/
│   │   ├── reset.css, tokens.css, base.css, components.css
│   │   └── pages/                  # per-page stylesheets
│   ├── fonts/                      # self-hosted Inter + font CSS
│   ├── icons/                      # favicon
│   └── js/
│       ├── pages/                  # per-page controllers (auth, bookings, admin, AI chat, ...)
│       └── shared/                 # API client, DOM helpers, i18n catalog + runtime,
│                                   # icons, messages, validation, date/time formatting,
│                                   # custom select, date picker, navigation
├── scripts/
│   └── package.ps1                 # builds a clean distributable zip
├── src/
│   ├── db/                         # connection config + pool, schema.sql, setup, seed, reset
│   ├── middleware/                 # auth guards, admin guard, rate limits, same-origin, errors
│   ├── routes/                     # pages, auth, appointments, bed bookings, chat, admin
│   ├── services/                   # OpenAI, SMS, date rules, formatting, serializers, templates
│   ├── validation/                 # shared zod schemas
│   ├── app.js                      # Express app, security, sessions, routing
│   └── server.js                   # HTTP server bootstrap
├── tests/
│   ├── unit/                       # schema validation, AI fallback language tests
│   ├── api/                        # supertest auth, booking, and admin tests
│   └── e2e/                        # Playwright browser suite
├── views/
│   ├── layout.html                 # shared page shell
│   ├── partials/                   # navigation
│   └── pages/                      # home, auth, dashboard, bookings, AI, emergency, contact, admin
├── .env.example
├── .gitignore
├── LICENSE                         # MIT
├── package.json
├── playwright.config.js
├── vercel.json                     # Vercel functions + rewrites configuration
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js 20+** (Node 24 LTS recommended)
- **MySQL 8.0+** running locally or reachable over the network
- A modern browser for E2E tests
- Optional: an OpenAI API key and/or Twilio credentials

### 1. Clone the repository

```bash
git clone https://github.com/Dm9582/ApnaDoc-Hospital-Management-System-.git
cd ApnaDoc-Hospital-Management-System-
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the environment

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

At minimum, set a strong `SESSION_SECRET` and update the MySQL credentials if your server does not use `root` with no password on `127.0.0.1:3306`.

### 4. Create the database and seed data

```bash
npm run db:reset
```

This drops and recreates the configured database, applies `src/db/schema.sql`, and loads seed data (departments/doctors are static data in the client catalog; patients, appointments, beds, and the admin account are seeded in MySQL).

> `npm run db:setup` creates missing tables without dropping data, and `npm run db:seed` re-runs the idempotent seed.

### 5. Start the app

```bash
npm run dev      # development, auto-restarts on file changes
# or
npm start        # production-style start
```

Open **<http://localhost:4000>**.

---

## 🔑 Demo Access

After seeding:

| Role | Credentials |
| --- | --- |
| **Patient** | `demo@apnadoc.com` / `123456` |
| **Admin** | Admin tab → passcode `123456` |

> The demo credentials come from the seed script and `ADMIN_PASSCODE`. Change them before deploying publicly.

---

## ⚙️ Environment Variables

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `4000` | HTTP port |
| `NODE_ENV` | No | `development` | `production` enables secure cookies, HSTS-friendly CSP, and asset caching |
| `DB_HOST` | Yes | — | MySQL host |
| `DB_PORT` | Yes | — | MySQL port |
| `DB_USER` | Yes | — | MySQL user |
| `DB_PASSWORD` | No | empty | MySQL password |
| `DB_NAME` | Yes | — | Database name (e.g. `apnadoc`) |
| `DB_SSL` | No | `false` | Set `true` when the MySQL provider requires TLS (TiDB Cloud, Aiven, PlanetScale, etc.) |
| `DB_SSL_CA` | No | empty | Optional PEM CA certificate for TLS; literal `\n` sequences are converted to newlines |
| `DB_SSL_REJECT_UNAUTHORIZED` | No | `true` | Set `false` only for providers using self-signed certificates |
| `SESSION_SECRET` | Yes | — | Session cookie signing secret; the server refuses to start without it |
| `ADMIN_PASSCODE` | Yes | — | Admin passcode hashed during seeding |
| `OPENAI_API_KEY` | No | empty | Enables live AI replies; empty uses demo fallback replies |
| `OPENAI_MODEL` | No | `gpt-6-luna` | OpenAI model used by the assistant |
| `TWILIO_ACCOUNT_SID` | No | empty | All three Twilio values are required to send real SMS |
| `TWILIO_AUTH_TOKEN` | No | empty | Twilio auth token |
| `TWILIO_PHONE_NUMBER` | No | empty | Twilio sender number |

---

## 🔌 API Reference

All API responses are JSON. Session-authenticated endpoints use the `apnadoc.sid` cookie (httpOnly, sameSite=lax).

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a patient account, start a session, return the user |
| `POST` | `/api/auth/login` | Public | Patient email/password login |
| `POST` | `/api/auth/admin-login` | Public | Admin passcode login |
| `POST` | `/api/auth/logout` | Any | Destroy the session |
| `GET` | `/api/auth/me` | Session | Return the current user |
| `GET` | `/api/appointments` | Patient | List the signed-in patient's appointments |
| `POST` | `/api/appointments` | Patient | Validate and create an appointment |
| `POST` | `/api/bed-bookings` | Patient | Validate, create, and assign a pending bed booking |
| `POST` | `/api/chat` | Patient | Send a message to the AI assistant; optional `language: "en" \| "hi"` (defaults to `en`). Rate limited |
| `GET` | `/api/admin/appointments` | Admin | List all appointments, ordered by ID |
| `GET` | `/api/admin/bed-bookings` | Admin | List all bed bookings, ordered by ID |
| `GET` | `/api/admin/patients` | Admin | List patient records, ordered by ID |
| `PATCH` | `/api/admin/appointments/:id/status` | Admin | Apply a permitted appointment status transition |
| `PATCH` | `/api/admin/bed-bookings/:id/status` | Admin | Apply a permitted bed status transition |

**Status codes:** `400` validation error with `{ error, fieldErrors }` · `401` unauthenticated · `403` forbidden · `429` rate limited.

### Pages

| Route | Access | Description |
| --- | --- | --- |
| `/` | Public | Homepage |
| `/auth` | Public | Login / register / admin passcode |
| `/emergency` | Public | Emergency service finder |
| `/contact` | Public | Contact form |
| `/dashboard` | Patient or admin | Role-aware dashboard |
| `/appointments`, `/appointments/book` | Patient | Appointment list and booking |
| `/beds/book` | Patient | Bed booking |
| `/ai-assistant` | Patient | AI health assistant |
| `/admin/appointments`, `/admin/beds`, `/admin/patients` | Admin | Management screens |

---

## 🤖 AI Assistant

- The server selects a **language-specific medical system prompt** and matching fallback responses based on the `language` field of `POST /api/chat` (English default, Hindi when selected).
- The AI is instructed to reply **only** in the selected language and to prioritise patient safety and emergency guidance.
- OpenAI request parameters:

  - `model: process.env.OPENAI_MODEL || 'gpt-6-luna'`
  - `reasoning_effort: 'none'`
  - `max_completion_tokens: 500`

- No `temperature` or `max_tokens` parameter is sent.
- If the API key is missing or the provider fails, a safe demo/error reply **in the selected language** is returned.
- Chat messages are rendered with `textContent`, so HTML and markdown appear literally (XSS-safe).
- The chat UI resets when the language is changed so previous-language replies do not mix with the new language.

---

## 📅 Validation & Dates

- Identical field messages on client and server (localised on the client for Hindi).
- Email must be valid; names and passwords have minimum lengths; phone numbers require at least 10 digits.
- Appointment dates must be in the future; today is not selectable.
- Bed admission dates must be in the future; discharge is optional and cannot be before admission.
- Appointment bookings verify that the selected doctor belongs to the chosen department and offers the chosen time slot.
- Dates are stored as MySQL `DATE` values and read with `dateStrings: true` so time zones never shift them.
- Dates and times are locale-formatted (`en-IN` / `hi-IN`); Hindi mode uses Hindi day-period wording instead of `am`/`pm`.

---

## 📱 SMS Behavior

- Appointment and bed confirmation messages use bilingual templates.
- 10-digit numbers are normalised to `+91XXXXXXXXXX`; other numbers are normalised to E.164 where possible.
- Real SMS is sent only when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` are all set. Otherwise the message is logged as a demo SMS.
- SMS failures never fail or roll back a booking.
- Patient bed bookings receive a reference number in the range `B-1` through `B-100`, included in the confirmation and stored with the booking.

---

## 🔒 Security

- Secrets and API keys stay on the server; no credentials are shipped to the browser.
- Parameterised SQL queries and a pooled MySQL connection.
- Dynamic text is inserted with `textContent` unless it is a trusted icon sprite.
- Session IDs are regenerated on login and persisted in MySQL.
- Cookies are `httpOnly`, `sameSite=lax`, and `secure` in production.
- Rate limiting on login, admin login, registration, and chat endpoints.
- Helmet with a strict same-origin CSP (scripts, styles, fonts, images, form actions).
- Page routes and API routes independently enforce authentication and admin role checks.
- Same-origin validation on `/api/*` requests.

---

## 🧪 Testing

### Unit + API tests

```bash
npm test
```

Runs **32 tests** covering schema validation, date rules, status transitions, bed-number generation/assignment, phone normalisation, AI fallback language selection, authentication, role guards, patient isolation, booking persistence, SMS-safe behaviour, admin transitions, and Hindi/HTML round-trips through MySQL.

### End-to-end browser tests

Install Playwright's Chromium once:

```bash
npx playwright install chromium
```

Then run:

```bash
npm run test:e2e
```

The **7 Playwright tests** cover session and language persistence, full-page and AI chat language switching (including Hindi time formatting), localized admin lists and forms, the AI typing indicator with literal HTML rendering, admin appointment confirmation surviving a reload, and geolocation-based emergency sorting.

> Both test scripts run `db:reset` first, so they need a reachable MySQL instance configured in `.env`. Stop any running dev server or ensure it tolerates the database reset while tests run.

---

## 📦 Packaging

Build a clean distributable archive:

```bash
npm run package:zip
```

This runs `scripts/package.ps1` (Windows PowerShell) and writes `apnadoc.zip` in the project root. The archive excludes `node_modules/`, `.git/`, `.mysql/`, test output, `coverage/`, and `.env`, so it stays small and never contains locked database files.

> The database is not included in the archive — it is recreated by `npm run db:reset` from the schema and seed scripts. Keep your MySQL data directory outside the project folder so the project directory can also be zipped directly while MySQL is running.

---

## ☁️ Deploying to Vercel

The repository includes a Vercel serverless entry point (`api/index.js`) and `vercel.json`, so the Express app runs on Vercel Functions with `views/` and `public/` bundled.

1. Create a hosted MySQL-compatible database (for example TiDB Cloud Starter or Aiven for MySQL) and note its host, port, user, password, and database name. If the provider requires TLS, set `DB_SSL=true`.
2. Push the repository to GitHub and import it in Vercel, or link it with the CLI:
   ```bash
   vercel link
   ```
3. Add the environment variables from the table above (`DB_*`, `SESSION_SECRET`, `ADMIN_PASSCODE`, and optionally `OPENAI_API_KEY` / Twilio values) for Production, Preview, and Development.
4. Seed the hosted database once from your machine using the same values:
   ```bash
   # Set the DB_* variables in your shell or a temporary .env, then:
   npm run db:reset
   ```
5. Deploy:
   ```bash
   vercel --prod
   ```

The app automatically trusts Vercel's proxy when it detects the Vercel runtime, so secure session cookies and rate-limit client IPs work correctly.

## 🚢 Deployment Notes

- Set `NODE_ENV=production` and a long random `SESSION_SECRET`.
- Use a strong `ADMIN_PASSCODE` and change the seeded demo patient password before going live.
- Run behind HTTPS (secure cookies require it in production) and point `DB_*` at your managed MySQL instance.
- If you deploy behind a different reverse proxy, set `app.set('trust proxy', 1)` in `src/app.js` or run with `TRUST_PROXY=1`.
- Do not commit `.env` — it is ignored by git.

---

## 🧩 Intentional Demo Behavior

Some parts of the app are illustrative by design, matching the original product presentation:

- Dashboard totals, recent activity, and homepage statistics are illustrative rather than calculated from the database.
- Emergency phone numbers, addresses, and coordinates are placeholders.
- Patient-side Cancel and Reschedule controls are visual only.
- The contact form validates and shows a success state without storing messages.
- New registrations create a login account but do not add rows to the admin `patients` directory.

---

## 📄 License

This project is licensed under the **MIT License** — see [LICENSE](LICENSE) for details.

---

<div align="center">

Built with ❤️ for Indian patients and hospitals.

</div>
