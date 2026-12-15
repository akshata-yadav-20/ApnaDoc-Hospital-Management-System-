# ApnaDoc

ApnaDoc is a bilingual (English/Hindi) healthcare web application built with server-rendered HTML, hand-written CSS, vanilla JavaScript ES modules, Node.js, Express, and MySQL. Patients can book appointments and hospital beds, chat with an AI health assistant, look up nearby emergency services, and contact the hospital. Administrators can review and move appointments and bed bookings through their workflows, and browse patient records.

## Features

### Public
- Marketing homepage with services, statistics, testimonials, and FAQ content.
- Patient, registration, and admin-passcode authentication in a single tabbed screen.
- Emergency service finder with browser geolocation, distance calculation, nearest-first sorting, call links, and Google Maps directions.
- Contact form with client-side validation and a success confirmation.

### Patient
- Dashboard with quick actions, upcoming appointments, recent activity, and health tips.
- Appointment list with status badges, doctor/department details, date, time, and reason.
- Appointment booking with cascading department → doctor → time selection, a custom accessible date picker, validation, success screen, and SMS confirmation.
- Bed booking with bed type, ward, admission/discharge dates, emergency contact, reason, medical history, validation, success screen, and SMS confirmation.
- Bilingual AI health assistant with quick questions, typing indicator, Enter-to-send, auto-scroll, language-specific replies, and server-side OpenAI integration.
- Language toggle (English/हिंदी) persisted in `localStorage`; page content, validation messages, widgets, and AI replies follow the selected language without reloading.

### Admin
- Dashboard with links to all management screens.
- Appointment management with search, status filtering, live statistics, empty state, and status transitions:
  - `pending → confirmed | cancelled`
  - `confirmed → completed | cancelled`
- Bed management with search, status filtering, live statistics, empty state, and status transitions:
  - `pending → confirmed | cancelled`
  - `confirmed → occupied | cancelled`
  - `occupied → discharged`
  - Confirming a bed assigns a ward bed number (`ICU-`, `P-`, `G-`) only when one is not already present.
- Patient directory with search, status filtering, contact details, medical history, and last-visit information.

## Technology

| Layer | Choice |
| --- | --- |
| Pages | Server-rendered HTML templates in `views/`, hydrated with vanilla JavaScript ES modules |
| Styling | Hand-written CSS with custom properties, a comprehensive reset, and no CSS framework or CDN |
| Server | Node.js (LTS) and Express 4 |
| Database | MySQL 8+ via `mysql2`, `utf8mb4` throughout |
| Authentication | `bcrypt`, `express-session`, `express-mysql-session` |
| Validation | `zod` on the server and matching rules/messages on the client |
| AI | OpenAI chat completions (`gpt-6-luna` by default) |
| SMS | Twilio, with a demo logger when credentials are absent |
| Icons | `lucide-static` SVGs hydrated inline |
| Font | Inter, self-hosted Latin subset in `public/fonts/` |
| Security | `helmet`, `express-rate-limit`, parameterized SQL, session regeneration, same-origin API checks |
| Tests | Node's built-in test runner, `supertest`, and Playwright |

## Project structure

```text
apnadoc/
├── public/
│   ├── css/                 # reset, tokens, base, components, page styles
│   ├── fonts/               # self-hosted Inter files and font CSS
│   ├── icons/               # favicon and static SVGs
│   └── js/
│       ├── pages/           # per-page controllers
│       └── shared/          # API, DOM, i18n, icons, forms, select, date picker
├── src/
│   ├── db/                  # pool, config, schema, setup, seed, reset
│   ├── middleware/          # auth guards, rate limits, origin checks, errors
│   ├── routes/              # pages, auth, appointments, beds, chat, admin
│   ├── services/            # OpenAI, SMS, dates, formatting, serialization, templates
│   ├── validation/          # shared zod schemas
│   ├── app.js
│   └── server.js
├── tests/
│   ├── api/                 # supertest API and auth tests
│   ├── e2e/                 # Playwright browser tests
│   └── unit/                # validation, chat fallbacks, dates, transitions, SMS helpers
├── views/                   # layout, partials, and page templates
├── .env.example
├── package.json
├── playwright.config.js
└── README.md
```

## Requirements

- Node.js 20 or newer (Node 24 LTS recommended)
- MySQL 8.0 or newer, running locally or reachable over the network
- A modern browser for the Playwright tests
- Optional: an OpenAI API key and/or Twilio credentials

## Getting started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create the environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set at least `SESSION_SECRET` to a long random value. Update the MySQL connection values if your server is not `root` with no password on `127.0.0.1:3306`.

3. Create the database, tables, and seed data:

   ```bash
   npm run db:reset
   ```

   `db:reset` drops and recreates the configured database. Use `npm run db:setup` if you only want to create missing tables, or `npm run db:seed` to re-run the idempotent seed.

4. Start the development server:

   ```bash
   npm run dev
   ```

   Open <http://localhost:4000>.

For a production-style start:

```bash
npm start
```

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | HTTP port. Defaults to `4000`. |
| `NODE_ENV` | No | Set to `production` to enable secure cookies, HSTS-related CSP behavior, and static asset caching. |
| `DB_HOST` | Yes | MySQL host. |
| `DB_PORT` | Yes | MySQL port. |
| `DB_USER` | Yes | MySQL user. |
| `DB_PASSWORD` | No | MySQL password. May be empty for local development. |
| `DB_NAME` | Yes | Database name, for example `apnadoc`. |
| `SESSION_SECRET` | Yes | Secret used to sign session cookies. The server refuses to start without it. |
| `ADMIN_PASSCODE` | Yes | Passcode stored as the admin user's bcrypt hash during seeding. |
| `OPENAI_API_KEY` | No | When empty, the AI assistant uses the built-in demo fallback reply. |
| `OPENAI_MODEL` | No | Defaults to `gpt-6-luna`. |
| `TWILIO_ACCOUNT_SID` | No | Enables real SMS when all three Twilio values are set. |
| `TWILIO_AUTH_TOKEN` | No | Enables real SMS when all three Twilio values are set. |
| `TWILIO_PHONE_NUMBER` | No | Sender number for Twilio SMS. |

## Demo access

After `npm run db:reset`:

| Role | Credentials |
| --- | --- |
| Patient | `demo@apnadoc.com` / `123456` |
| Admin | Passcode `123456` on the Admin tab |

The demo values shown in the UI come from the seeded data and `ADMIN_PASSCODE`. Change them before deploying anywhere public.

## API

All API responses are JSON. Session-authenticated endpoints require the `apnadoc.sid` cookie.

| Method | Endpoint | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create a patient account, start a session, and return the user. |
| `POST` | `/api/auth/login` | Public | Patient email/password login. |
| `POST` | `/api/auth/admin-login` | Public | Admin passcode login. |
| `POST` | `/api/auth/logout` | Any session | Destroy the session. |
| `GET` | `/api/auth/me` | Session | Return the current user. |
| `GET` | `/api/appointments` | Patient | List the signed-in patient's appointments. |
| `POST` | `/api/appointments` | Patient | Validate and create an appointment. |
| `POST` | `/api/bed-bookings` | Patient | Validate, create, and assign a pending bed booking. |
| `POST` | `/api/chat` | Patient | Send a message to the AI assistant, optionally with `language: "en" \| "hi"` (defaults to `en`). Rate limited. |
| `GET` | `/api/admin/appointments` | Admin | List all appointments, ordered by ID. |
| `GET` | `/api/admin/bed-bookings` | Admin | List all bed bookings, ordered by ID. |
| `GET` | `/api/admin/patients` | Admin | List patient records, ordered by ID. |
| `PATCH` | `/api/admin/appointments/:id/status` | Admin | Apply a permitted appointment status transition. |
| `PATCH` | `/api/admin/bed-bookings/:id/status` | Admin | Apply a permitted bed status transition. |

Failed validation returns `400` with `{ error, fieldErrors }`. Authentication failures return `401`; role failures return `403`.

## Validation and dates

- The same field messages are used on the client and server.
- Email must be valid; names and passwords have minimum lengths; phone numbers must have at least 10 digits.
- Appointment dates must be in the future; today is not selectable.
- Bed admission dates must be in the future. Discharge is optional and cannot be before admission.
- Appointment bookings validate that the selected doctor belongs to the department and offers the selected time slot.
- Dates are stored as MySQL `DATE` values and read with `dateStrings: true` so they are not shifted by time zones.
- Long dates are displayed with ordinal day names, for example `December 15th, 2026`.

## SMS behavior

Appointment confirmation and bed confirmation messages use bilingual templates. Phone numbers consisting of exactly 10 digits are normalized to `+91XXXXXXXXXX`; other numbers are normalized to E.164 where possible.

SMS is sent only when `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` are all present. Otherwise, the message is written to the server log as a demo SMS. SMS failures never fail or roll back a booking.

Patient bed bookings receive a number in the range `B-1` through `B-100`; that same number is included in the confirmation message and stored with the booking.

## AI assistant

The server keeps a language-specific medical system prompt and matching fallback responses. The `language` field on `POST /api/chat` selects English (the default) or Hindi, and replies are requested only in that language. It calls the OpenAI chat completions API with:

- `model: process.env.OPENAI_MODEL || 'gpt-6-luna'`
- `reasoning_effort: 'none'`
- `max_completion_tokens: 500`

No `temperature` or `max_tokens` parameter is sent. When the key is missing, or when the provider fails, a safe demo/error reply in the selected language is returned. Chat messages are rendered with `textContent`, so HTML and markdown characters appear literally.

## Security

- Secrets and API keys stay on the server; no credentials are embedded in client bundles.
- SQL uses parameterized queries and a pooled `mysql2` connection.
- User and database text is inserted with `textContent` unless it comes from a trusted icon sprite.
- Session IDs are regenerated on login and stored in MySQL.
- Cookies are `httpOnly`, `sameSite=lax`, and `secure` in production.
- Login, admin login, registration, and chat endpoints are rate limited.
- Helmet is configured for same-origin scripts, styles, fonts, images, and form actions.
- Page routes and APIs independently check authentication and the admin role.
- Every page keeps the sticky navigation; there is no dark theme.

## Testing

Reset and run the unit/API suite:

```bash
npm test
```

This runs 31 tests covering schema validation, date rules, status transitions, bed-number generation and assignment, phone normalization, authentication, role guards, patient isolation, booking persistence, SMS-safe behavior, admin transitions, and Hindi/HTML round-trips through MySQL.

Install Playwright's Chromium once if needed:

```bash
npx playwright install chromium
```

Then run the browser suite:

```bash
npm run test:e2e
```

The Playwright suite covers session and language persistence, full-page and AI language switching, localized admin lists and forms, the AI typing indicator with literal HTML rendering, admin appointment confirmation surviving a reload, and geolocation-based emergency sorting.

## Intentional demo behavior

The interface preserves several demo characteristics:

- Dashboard totals, recent activity, and homepage claims are illustrative and not calculated from the database.
- Emergency phone numbers, addresses, and coordinates are placeholders; the copy refers to `911`.
- Patient-side Cancel and Reschedule controls are visual only.
- The contact form validates and shows its success state without storing a message.
- New registrations create a login account but do not create rows in the `patients` directory.

These behaviors keep the demo focused and match the intended product presentation.

## License

MIT. See `LICENSE`.
