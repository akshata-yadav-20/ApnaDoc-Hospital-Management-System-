# ApnaDoc — Rebuild Plan

**Status:** awaiting approval. No application code will be written until this plan is approved.

**Goal:** Recreate the reference healthcare web app as **ApnaDoc** in `D:\opencode\apnadoc` with the same rendered UI, copy, flows, and demo behavior, using only HTML5, CSS3, vanilla JavaScript ES modules, Node/Express, MySQL 8+, and the required services.

---

## 1. Source of truth and audit completed

The reference repository was cloned into a separate read-only directory outside the deliverable. All of the following have been read before planning:

- `app/` — all 13 pages, both SMS routes, the chat route, root layout, global styles
- `components/auth/*`, `components/home/*`, `components/layout/navigation.tsx`, `components/ai-assistant/chat-interface.tsx`
- Every file in `components/ui/` (all 47 files, including unused primitives) to capture variants, classes, and motion
- `contexts/auth-context.tsx`, `contexts/language-context.tsx`
- `lib/constants.ts`, `lib/openai.ts`, `lib/twilio.ts`, `lib/appwrite.ts`, `lib/utils.ts`
- `types/index.ts`, `tailwind.config.ts`, `next.config.js`, `package.json`, `.env.example`, `README.md`, `LICENSE`

Rules followed throughout implementation:

1. The reference source is the copy specification. Every visible string (Hindi, English, emoji) is copied character-for-character from source, except the required brand renames.
2. No page content is reconstructed from memory or this summary.
3. The reference remains read-only and outside the delivered project.
4. Only the brand changes in the rename checklist below are allowed in visible text.

---

## 2. Final stack and runtime

| Area | Choice |
|---|---|
| Views | Static HTML5 documents in `views/`, server-rendered with a minimal placeholder/include helper |
| Styling | Hand-written CSS only; custom properties; no Tailwind, Bootstrap, PostCSS, CSS CDN, or CSS framework |
| Client JS | Vanilla ES modules; no React, TypeScript, JSX, or bundler |
| Server | Node.js LTS + Express 4.x |
| Database | MySQL 8+ via `mysql2/promise`, `utf8mb4`, `dateStrings: true` |
| Auth | `bcrypt`, `express-session`, `express-mysql-session` |
| AI | `openai` SDK, model `process.env.OPENAI_MODEL || "gpt-6-luna"` |
| SMS | `twilio` SDK if fully configured; otherwise demo logging |
| Security/helpers | `dotenv`, `zod`, `helmet`, `express-rate-limit` |
| Icons | Inline SVG recreations of the same Lucide icons used by the reference |
| Font | Self-hosted Inter, Latin subset only; system fallback renders Devanagari exactly like the reference's `next/font` Latin subset |
| Tests | Node test runner + `supertest`; Playwright for screenshots and browser flows |

Removed completely: Appwrite auth/database, Sentry, Vercel-specific configuration, Next.js, React, Tailwind, Radix, `next-themes`, and all related dependencies/config.

---

## 3. Environment prerequisite and blocker

MySQL is **not installed** on this machine and is not on `PATH`. Database work cannot start without it.

Plan:

- Provision a portable MySQL 8.4 Community server under `D:\opencode\.mysql` (no system install, no Windows service, no admin rights), initialize an insecure root for local development, and run it on port `3306` (fallback `3307` if occupied).
- Use database `apnadoc` for development and `apnadoc_test` for automated tests.
- Document the normal installation path in the README for other machines.
- The project itself will never bundle MySQL binaries.

If you prefer to install MySQL yourself or already have a server/credentials, those can replace the portable instance.

The reference dev server runs on port `3000`; ApnaDoc will run on port `4000`.

---

## 4. Project structure

```text
apnadoc/
├── package.json
├── package-lock.json
├── .env.example
├── .gitignore
├── README.md
├── LICENSE
├── PLAN.md
├── views/
│   ├── partials/
│   │   └── navigation.html
│   ├── index.html
│   ├── auth.html
│   ├── dashboard.html
│   ├── appointments.html
│   ├── book-appointment.html
│   ├── book-bed.html
│   ├── ai-assistant.html
│   ├── emergency.html
│   ├── contact.html
│   ├── admin-appointments.html
│   ├── admin-beds.html
│   └── admin-patients.html
├── public/
│   ├── css/
│   │   ├── reset.css
│   │   ├── tokens.css
│   │   ├── base.css
│   │   ├── components.css
│   │   ├── pages.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── shared/
│   │   │   ├── site.js
│   │   │   ├── api.js
│   │   │   ├── dom.js
│   │   │   ├── format.js
│   │   │   ├── icons.js
│   │   │   ├── i18n.js
│   │   │   ├── nav.js
│   │   │   ├── select.js
│   │   │   ├── dropdown.js
│   │   │   ├── datepicker.js
│   │   │   ├── validation.js
│   │   │   ├── catalog.js
│   │   │   └── messages.js
│   │   └── pages/
│   │       ├── auth.js
│   │       ├── dashboard.js
│   │       ├── appointments.js
│   │       ├── book-appointment.js
│   │       ├── book-bed.js
│   │       ├── ai-assistant.js
│   │       ├── emergency.js
│   │       ├── contact.js
│   │       ├── admin-appointments.js
│   │       ├── admin-beds.js
│   │       └── admin-patients.js
│   ├── fonts/
│   │   └── inter-latin.woff2
│   └── icons/
│       └── favicon.svg
├── src/
│   ├── server.js
│   ├── app.js
│   ├── routes/
│   │   ├── pages.js
│   │   ├── auth.js
│   │   ├── appointments.js
│   │   ├── bed-bookings.js
│   │   ├── chat.js
│   │   └── admin.js
│   ├── services/
│   │   ├── openai.js
│   │   ├── sms.js
│   │   ├── catalog.js
│   │   └── appointments.js
│   ├── middleware/
│   │   ├── require-auth.js
│   │   ├── require-admin.js
│   │   ├── rate-limits.js
│   │   ├── async-handler.js
│   │   └── error-handler.js
│   ├── validation/
│   │   └── schemas.js
│   └── db/
│       ├── pool.js
│       ├── schema.sql
│       ├── setup.js
│       ├── seed.js
│       └── reset.js
└── tests/
    ├── api/
    │   ├── auth.test.js
    │   ├── appointments.test.js
    │   ├── bed-bookings.test.js
    │   ├── admin.test.js
    │   └── chat.test.js
    ├── unit/
    │   ├── phone.test.js
    │   ├── dates.test.js
    │   └── validation.test.js
    └── e2e/
        └── app.spec.js
```

No `node_modules`, `.env`, database files, screenshots, or reference code are committed.

---

## 5. Rendering architecture

### 5.1 Page serving and guards

Express serves views only through page routes, never as arbitrary static files.

| Route | Access | View |
|---|---|---|
| `/` | Public | `index.html` |
| `/auth` | Public | `auth.html` |
| `/emergency` | Public | `emergency.html` |
| `/contact` | Public | `contact.html` |
| `/dashboard` | Logged in | `dashboard.html` |
| `/appointments` | Logged in | `appointments.html` |
| `/appointments/book` | Logged in | `book-appointment.html` |
| `/beds/book` | Logged in | `book-bed.html` |
| `/ai-assistant` | Logged in | `ai-assistant.html` |
| `/admin/appointments` | Admin only | `admin-appointments.html` |
| `/admin/beds` | Admin only | `admin-beds.html` |
| `/admin/patients` | Admin only | `admin-patients.html` |

- Protected page without a session → `302 /auth`.
- Logged-in non-admin requesting an admin page → `302 /auth`, matching the reference's client-side redirect.
- Static assets are served from `public/` at `/css`, `/js`, `/fonts`, `/icons`.
- API routes enforce their own session/role checks. Client-side redirects are never the only protection.

### 5.2 Minimal server-side view helper

No template engine is added. Each full page contains:

- `<!-- @NAV -->` where the shared navigation partial is inserted.
- `{{AUTH}}`, `{{ROLE}}`, `{{NAME}}` placeholders on the `<body>` (and name in the nav) replaced with HTML-escaped session values.

The helper reads/caches view files, injects `views/partials/navigation.html`, performs a single-pass escaped replacement, and sends the HTML. This provides:

- Correct nav state on first paint (no login/user flash).
- One canonical nav partial instead of duplicated markup.
- No inline scripts or inline styles, so the strict CSP works.
- Guest pages also receive a logged-in nav when a session exists.

### 5.3 Client boot

- Every page loads `/js/shared/site.js`, which initializes i18n, nav menus, and logout.
- Each page loads its own module from `/js/pages/`.
- DOM text from the database or user input is always assigned with `textContent`/`value`; `innerHTML` is used only for trusted, constant SVG icon markup.
- API helper handles JSON parsing, field errors, and `401` → `/auth`.

---

## 6. Design system conversion

### 6.1 Tokens

Port the reference's Tailwind/shadcn values into CSS custom properties:

- Surface: white, `gray-50 #f9fafb`, `gray-100 #f3f4f6`, `gray-200 #e5e7eb`, `gray-400 #9ca3af`, `gray-500 #6b7280`, `gray-600 #4b5563`, `gray-700 #374151`, `gray-800 #1f2937`, `gray-900 #111827`
- Accent families used: blue, teal, green, orange, purple, red, yellow, indigo, including their 50/100/200/300/400/500/600/700/800/900 shades exactly as Tailwind 3.3.3
- shadcn semantic values: background/foreground, card, popover, primary `hsl(0 0% 9%)`, secondary/muted/accent `hsl(0 0% 96.1%)`, muted-foreground `hsl(0 0% 45.1%)`, destructive, border/input `hsl(0 0% 89.8%)`, ring `hsl(0 0% 3.9%)`
- Radius: `0.5rem`; md `calc(0.5rem - 2px)`; sm `calc(0.5rem - 4px)`
- Shadows: Tailwind `shadow-sm`, `shadow-md`, `shadow-lg`, `shadow-xl` values
- Spacing scale, font sizes/line heights, container widths (`42rem`, `56rem`, `72rem`, `80rem`), and the exact breakpoints **640px / 768px / 1024px**

### 6.2 Reset and base

Recreate Tailwind Preflight: universal border reset, box-sizing, zero margins/padding, inherited heading/button/input fonts, unstyled lists, block images, `::before/::after` behavior, background/foreground defaults, and `body` font-family with Inter first.

Only a light theme is implemented; the reference's unused dark tokens are not exposed.

### 6.3 Typography

- Self-hosted `inter-latin.woff2` via `@font-face` with `font-display: swap`.
- Stack: `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif` so Devanagari falls back to the OS font as in the reference.
- Recreate reference sizes/weights/line heights, including hero clamp-equivalent breakpoints (`36px → 48px → 60px`), card titles, page headers (`30px`), small labels, and `leading-tight`/`tracking-tight`.

### 6.4 Component CSS

Recreate these visual contracts:

- **Card:** white, 1px border, 8px radius, `shadow-sm`; header padding 24px, `gap 6px`; title 24px/600/leading-none; description 14px muted; content 24px with top 0
- **Button:** height 40px, horizontal padding 16px, 6px radius, 14px/500, focus ring, 50% disabled; outline, ghost, sizes sm 36px/lg 44px/icon 40px; colored overrides used by pages
- **Input/Textarea/Label:** 40px input, 1px input border, 6px radius, 14px, muted placeholder, focus ring; textarea min-heights 100/120px; label 14px/500
- **Badge:** rounded-full, 1px transparent border, 2.5×0.5 padding, 12px/600; status-colored variants plus outlined variants
- **Status colors:** confirmed green, pending yellow, cancelled red, completed/occupied blue, discharged gray
- **Hover/motion:** card shadow shifts, 300ms transitions, service/card scale 1.05, icon scale 1.10, `animate-spin` 1s linear, menu/popover fade/zoom-in at 95%
- **Spinners:** 128×128 blue ring for page loading; 16px rotating Loader icon in buttons and chat
- **Gradients:** exact direction and stops for every page/header/button (including the orange→green AI/patient gradients and blue→teal CTA)
- **Decoration:** hero floating circles at 5% opacity, CTA circles at 10%, `backdrop-filter: blur(4px)` on frosted cards
- **Focus:** visible 2px ring with offset for all interactive elements, matching shadcn.

### 6.5 Responsive rules

Exact reference grid changes at the three breakpoints:

- Hero heading and section padding scale up; quick access cards 1→2→4 columns.
- Services 1→2→3 columns; CTA highlights 1→3.
- Dashboard cards 1→2→3 and admin stats 1→4.
- Admin appointment stats stack below 768px then 5 columns.
- Admin bed stats 2 columns below 768px then 6 columns.
- Patient admin stats 1→3.
- Contact 1→3 columns, form spanning two.
- Chat/quick questions 1→2→3.
- Emergency actions stacked below 640px.
- Nav switches to hamburger below 768px.
- Mobile menu uses a 3-column language grid even though only two languages exist (as in the reference).
- Page containers use the same max widths and 24px page padding.

---

## 7. Shared navigation

One sticky nav on every page: white, 1px bottom border, `shadow-sm`, 64px tall, z-50.

Desktop (≥768px):

- Heart icon + **ApnaDoc** wordmark, links to `/`.
- Language dropdown: Globe icon, current flag and name (`🇺🇸 English` / `🇮🇳 हिंदी`).
- Guest: outline **Login** and filled **Register**, both `/auth`.
- Logged in: outline button with role icon (User for patient, Shield for admin) and user name; dropdown contains Dashboard and Logout, right-aligned.
- Dropdowns close on outside click/Escape, expose menu semantics, and support arrow keys/Enter.

Mobile (<768px):

- Hamburger/X button.
- Expanded panel with "Language" label and a 3-column grid of language buttons; active language uses the default dark button style.
- Logged in: "Welcome, {name}", full-width Dashboard and Logout buttons.
- Guest: full-width Login and Register buttons.
- Menu closes after navigation/logout/language change is not required by source; language stays open.

Behavior:

- Language button labels update via `t()`; nav names, `Welcome,`, and "Language" stay untranslated.
- Logout calls `POST /api/auth/logout`, then reloads the current page. Server guard sends protected pages to `/auth`; public pages remain.
- Nav uses server-provided name/role; no client fetch required.

---

## 8. Page specifications

### 8.1 `/` — Home (public)

Source composition: hero, services, CTA sections.

**Hero**

- Gradient blue-50 → white → teal-50, 80px vertical padding, decorative circles at 5% opacity.
- Centered H1: `t('welcome')` plus a block line "Advanced Healthcare Management" in blue-600.
- Paragraph: `t('tagline')` followed by " - Experience seamless healthcare with our AI-powered platform, featuring smart appointment booking, bed reservations, and 24/7 health assistance."
- Three benefit cards with Clock/Bot/Award icons: "55% Faster", "AI-Powered", "99.9% Uptime" and their exact supporting sentences; white/80 frosted surfaces.
- CTA area:
  - Guest: filled "Login / Register" and outline "Demo Login", both `/auth`.
  - Logged in: filled "Go to Dashboard".
- Four quick-access cards: Book Appointment, Book Bed, AI Health Assistant, Emergency Services. First three link to their pages when logged in, otherwise `/auth`; Emergency always public. Exact supporting lines: "Schedule with top specialists", "Reserve hospital beds instantly", "Get instant health guidance", "Find nearest emergency care".

**Services**

- Gray-50 section, heading "Comprehensive Healthcare Solutions" and exact intro paragraph.
- Six bordered service cards, in order: Smart Appointment Booking, Hospital Bed Management, AI Health Assistant, Emergency Services, Multilingual Support, Mobile-First Design. Each has its exact description, three feature bullets with check icons, and blue/green/purple/red/teal/orange treatment. Cards lift on hover.
- White rounded stats panel: "Trusted by Healthcare Professionals", supporting paragraph, then **10,000+ Active Patients**, **50,000+ Appointments Booked**, **25,000+ AI Consultations**, **99.9% System Uptime**. Numbers stay hard-coded.

**CTA**

- Blue→teal gradient, decorative circles, heart badge.
- "Ready to Transform Your Healthcare Experience?"
- Paragraph ending with "...modern healthcare management with ApnaDoc."
- Three frosted cards: Secure & Private, Save Time, Expert Care, with exact descriptions.
- Logged-in "Go to Dashboard" white button with arrow; guests "Login / Register" and "Demo Access".
- Footer note: "No credit card required • Free forever • Setup in 2 minutes".
- No footer element (reference has none).

### 8.2 `/auth` — Authentication (public)

- Blue-50 → white gradient; centered `max-width: 28rem`, 24px padding.
- Heading **ApnaDoc**, subtitle "Your Health, Our Priority".
- Blue demo box: "Demo Access:", "Patient Login: demo@apnadoc.com / 123456", "Admin Access: Use passcode `123456`".
- Two tab buttons: Patient (User icon) and Admin (Shield icon). Patient tab is active for both login and registration.
- **Login card**: "Welcome Back", "Sign in to your ApnaDoc account", inner demo box with email/password; Email and Password fields with leading icons; placeholder text; errors under fields.
  - Submit: "Sign In"; loading: spinner + "Signing in..."; server error in red alert box.
  - Link: "Don't have an account? Sign up" switches to registration.
  - Success → session created, regenerate, `302` semantics via client redirect to `/dashboard`.
- **Register card**: "Create Account", "Join ApnaDoc for better healthcare management"; Full Name, Email, Phone Number, Password, Confirm Password with icons/placeholders.
  - Submit: "Create Account"; loading "Creating account..."; field errors as source; duplicate-email error shown in the red alert.
  - Link: "Already have an account? Sign in".
  - Success: logs in immediately, redirects `/dashboard` (per requirements; this is an intentional difference from the reference, which stayed on the auth page). No `patients` row is created.
- **Admin card**: shield heading "Admin Access", "Enter admin passcode to access dashboard", demo passcode box, password field labeled "Admin Passcode", placeholder "Enter admin passcode".
  - Submit: "Access Dashboard"; loading spinner + "Verifying..."; wrong passcode error "Invalid admin passcode".
  - Success → admin session, `/dashboard`.
- Tabs: switching to Patient from registration returns to login; Admin shows only the passcode form.

### 8.3 `/dashboard` — Role-based dashboard (logged in)

Auth is known server-side, so no full-page auth spinner is needed; content renders immediately. This is behaviorally equivalent to the reference's post-load state.

**Admin dashboard**

- Page gradient blue-50 → white → indigo-50, 24px padding, max-width 1280px.
- 48px blue→indigo circle with Shield; H1 "Admin Dashboard"; "Welcome back, {name}".
- Four stat cards, all hard-coded:
  - Total Appointments: **156**, "+12% from last month", blue
  - Bed Occupancy: **42/60**, "70% occupancy rate", green
  - Active Patients: **1,247**, "+8% from last month", purple
  - AI Consultations: **892**, "+23% from last month", orange
- Quick Actions card with exact description and three full-width buttons:
  - "Manage Appointments (24 pending)" blue → `/admin/appointments`
  - "Manage Bed Bookings (8 pending)" green → `/admin/beds`
  - "Patient Management" purple → `/admin/patients`
- Recent Activity card with four exact colored rows: new appointment (राज कुमार शर्मा – Cardiology – 2 min ago), bed confirmed (प्रिया देवी – Private Room – 5 min ago), AI consultation (अमित पटेल – Fever symptoms – 8 min ago), emergency (सुनीता रानी – Location: Mumbai – 12 min ago).
- Responsive 1/2/4 stats and 1/2 main-column grid.

**Patient dashboard**

- Gradient orange-50 → white → green-50.
- 48px orange→green circle with Heart; H1 "रोगी डैशबोर्ड"; "नमस्ते, {name} - आपका स्वास्थ्य, हमारी प्राथमिकता".
- Welcome banner with Heart icon: "स्वागत है अपनाडॉक में! Welcome to ApnaDoc!" and "आपकी स्वास्थ्य यात्रा में हमारा साथ / Your health journey partner".
- Six service cards in order: appointment, bed, AI, emergency, my appointments, contact. Exact bilingual titles/subtitles/descriptions and button labels; colored icons/buttons; hover shadow/border/scale. Links to their pages.
- Health tip card at bottom: "आज का स्वास्थ्य सुझाव / Today's Health Tip" with yoga 🧘‍♀️, diet 🥗, water 💧 cards and exact copy.
- Grid 1→2→3.

### 8.4 `/appointments` — My appointments (logged in)

- Gray-50 page, max-width 896px.
- Outline Back to Dashboard; H1 "My Appointments"; "View and manage your scheduled appointments"; filled "+ Book New Appointment".
- Fetch `GET /api/appointments` for the current user only.
- Loading: 128px blue spinner.
- Empty state card: Calendar icon, "No appointments yet", "You haven't booked any appointments yet.", "Book Your First Appointment".
- Card list:
  - Department title with stethoscope icon; doctor with user icon.
  - Status badge: Confirmed green, Pending yellow, Cancelled red, Completed blue.
  - Date, time, reason row (1→3 columns).
  - Pending cards show outline **Cancel**; all cards show outline **Reschedule**. Both are intentionally inert, as in the reference.
- The demo patient sees the two seeded 2024 appointments. Newly booked appointments appear as pending.
- Admin accounts use only their own rows, so an admin sees the empty state here rather than demo patient data (data-isolation requirement).

**Date display assumption (see §17):** list dates reproduce the reference's locale formatting; date pickers and SMS use `PPP` style.

### 8.5 `/appointments/book` — Book appointment (logged in)

- Gray-50 page, max-width 672px.
- Back to Dashboard; H1 "Book Appointment"; "Schedule your appointment with our specialists".
- Card: "Appointment Details", "Please fill in all the required information to book your appointment".
- Fields, in order:
  1. Department — custom select placeholder "Select a department"; options with stethoscope icon.
  2. Doctor — appears only after department; custom select placeholder "Select a doctor"; each option shows name and specialization with user icon.
  3. Appointment Date — custom calendar popover; trigger starts "Pick a date"; selected display `PPP` ("January 15, 2024").
  4. Appointment Time — appears only after doctor; custom select "Select a time slot", options with clock icon.
  5. Reason for Visit — textarea min-height 100px, exact placeholder.
- Behavioral rules:
  - Department change clears doctor **and** time.
  - Doctor change clears time.
  - Time options come only from the selected doctor.
  - Calendar shows outside days and previous/next controls; today and all earlier dates disabled; no year dropdown.
  - Validation messages appear below fields.
- Submit: "Book Appointment"; pending state "Booking Appointment...".
- Server validates department/doctor/slot again, stores names (not IDs) in the appointment, status `pending`, and sends SMS.
- Success screen: green calendar circle; "Appointment Booked!"; "Your appointment has been successfully scheduled. You'll receive an SMS confirmation shortly."; "View My Appointments"; outline "Back to Dashboard".
- Errors: validation errors appear inline; network/server failures are logged and fields remain usable, matching the source's lack of an error UI.

### 8.6 `/beds/book` — Book hospital bed (logged in)

- Same page shell/width as appointment booking.
- Back to Dashboard; H1 "Book Hospital Bed"; "Reserve a bed for hospital admission".
- Card: "Bed Booking Details", "Please provide all required information for bed reservation".
- Fields:
  1. Bed Type — custom select "Select bed type"; each option shows bed icon, name, and `$price/day`; after selection: "Cost: $X per day".
  2. Ward — custom select "Select ward" with pin icon.
  3. Admission Date — calendar; today/earlier disabled; trigger "Pick admission date"; `PPP` display.
  4. Expected Discharge Date (Optional) — optional calendar; before admission disabled; trigger "Pick discharge date (optional)".
  5. Emergency Contact Number — tel input with leading phone icon, exact placeholder.
  6. Reason for Admission — textarea.
  7. Brief Medical History — textarea.
- Submit: "Book Bed"; pending "Booking Bed...".
- Server validates, generates **`B-<1–100>`**, persists it with the booking, status `pending`, and uses that same number in the SMS.
- Success screen: green bed circle; "Bed Booked!"; "Your bed has been successfully reserved. You'll receive an SMS confirmation with bed details shortly."; "Back to Dashboard". The bed number is not displayed on screen (source behavior).

### 8.7 `/ai-assistant` — AI health assistant (logged in)

- Gray-50 page, max-width 896px.
- Back to Dashboard; H1 "AI Health Assistant"; "Get basic health advice and home remedy suggestions. Remember, this is not a substitute for professional medical care."
- Quick Questions card, orange/green gradient: title "त्वरित प्रश्न / Quick Questions" with stethoscope.
  - Six buttons with exact Hindi/English labels and query text: fever, headache, cough/cold, stomach pain, acidity, indigestion.
  - 1→2→3 column grid; disabled while a reply is loading.
- Chat card fixed 600px height, orange border, shadow:
  - Header orange→green, white text, white/20 circle with heart, title "डॉ. अपनाडॉक - AI स्वास्थ्य सहायक".
  - Warning strip: "यह पेशेवर चिकित्सा सलाह का विकल्प नहीं है / Not a substitute for professional medical advice".
  - Scrollable message area; assistant messages left with gradient avatar, user messages right with blue gradient; 85% max width; multiline preserved; time from `toLocaleTimeString('hi-IN')`.
  - Initial assistant message copied exactly, including the greeting, bullet list, safety notice, and closing question, renamed to Dr. ApnaDoc/अपनाडॉक.
  - Typing indicator: assistant avatar + spinner + "डॉ. अपनाडॉक सोच रहे हैं... / Dr. ApnaDoc is thinking..."
  - Input placeholder "अपने लक्षणों का वर्णन करें... / Describe your symptoms..."; orange border/focus; send button orange→green gradient with send icon.
  - Enter sends; Shift+Enter is handled like the source's key handler; send button disabled for empty/loading.
  - Auto-scrolls to bottom after every message/typing state.
  - Footer: "आपातकाल में Emergency Services का उपयोग करें / Use Emergency Services for emergencies".
- Client request to authenticated `POST /api/chat`; missing `response` uses the exact generic fallback from the source; fetch failure uses the exact "currently unavailable" message with links/bullets.
- Server response behavior in §14.

### 8.8 `/emergency` — Emergency services (public)

- Red-50 page, max-width 896px.
- Back to Dashboard; centered red alert circle; H1 "Emergency Services"; "Find the nearest emergency medical services".
- Red alert card: "For life-threatening emergencies, call 911 immediately" and the exact non-life-threatening explanation.
- Geolocation requested on page load:
  - Success: calculate haversine distance to each service, show badge `X.X km away`, sort ascending, show "Estimated drive time: N minutes" (`ceil(distance * 2)`).
  - Failure: show yellow card with "Unable to get your location. Please enable location services."
  - Unsupported: "Geolocation is not supported by this browser."
- Three service cards with exact placeholder names/addresses/phones/coordinates; now "ApnaDoc Main Hospital", "Emergency Medical Center", "24/7 Urgent Care".
  - "Call {phone}" red button → `tel:`.
  - Outline "Get Directions" → Google Maps directions URL in a new tab.
- Blue "Emergency Preparedness Tips" card with the five exact bullets.

### 8.9 `/contact` — Contact support (public)

- Gray-50 page, max-width 1152px.
- Back to Dashboard; H1 "Contact Support"; "Get help from our support team".
- 1→3 column layout:
  - Left column: "Get in Touch" card with exact intro; phone `+1 (555) 123-4567`; email `support@apnadoc.com`; address "123 Medical Center Dr / Healthcare City, HC 12345"; support hours.
  - FAQ card with the three exact questions/answers (no accordion).
  - Right (2 columns): "Send us a Message" card, exact intro.
- Form fields: Full Name, Email Address, Phone Number, Subject custom select, Message textarea min-height 120px; exact placeholders.
- Subjects in order: General Inquiry, Appointment Issue, Bed Booking Issue, Technical Support, Billing Question, Complaint, Feedback, Other.
- Validation messages exactly as source. No server request or storage.
- Submit: "Sending Message..." for a 2-second simulated delay, then success state.
- Success card: green message icon; "Message Sent!"; "Thank you for contacting us. We'll get back to you within 24 hours."; "Send Another Message" returns to a reset form; outline "Back to Dashboard".

### 8.10 `/admin/appointments` — Manage appointments (admin only)

- Gray-50, max-width 1280px.
- Back to Dashboard; H1 "Manage Appointments"; "View and manage all patient appointments".
- Five stat cards computed from loaded data: Total (gray), Pending (yellow), Confirmed (green), Completed (blue), Cancelled (red).
- Filter card: search input with magnifier, placeholder "Search by patient name, doctor, or department..."; status custom select with filter icon; values All Status/Pending/Confirmed/Completed/Cancelled. Client-side filtering on name, doctor, department, case-insensitive.
- Cards:
  - Patient name with blue user icon; email • phone.
  - Status badge with matching icon.
  - Department/doctor, date, time, "Booked: {date}" in a 1→2→4 grid.
  - "**Reason:** ..." line.
  - Actions:
    - Pending → green Confirm, outline red Cancel.
    - Confirmed → blue Mark Complete, outline red Cancel.
    - Completed/Cancelled → no actions.
  - Status updates call the API; on success update badge/counts/actions without reload.
- Empty state: "No appointments found" / "No appointments match your current filters."
- Seeded rows: John Doe, Jane Smith, Mike Johnson; new patient bookings appear too.

### 8.11 `/admin/beds` — Manage bed bookings (admin only)

- Analogous shell and filters; H1 "Manage Bed Bookings"; "View and manage all hospital bed reservations".
- Six stat cards: Total, Pending, Confirmed, Occupied (blue), Discharged (gray), Cancelled (red); 2 columns below 768px, 6 above.
- Search placeholder "Search by patient name, ward, or bed type..."; filter All/Pending/Confirmed/Occupied/Discharged/Cancelled.
- Cards show patient, email/phone, optional "Bed {number}" outline badge, status badge/icon, bed type display name + ward, admission, optional discharge, emergency contact, reason, booked date.
- Actions:
  - Pending → green "Confirm & Assign Bed", outline Cancel.
  - Confirmed → blue "Mark as Occupied", outline Cancel.
  - Occupied → gray "Discharge Patient".
  - Others → none.
- Confirm assigns a bed only if absent, server-side, with prefix `ICU-`, `P-`, or `G-` and 2-digit suffix 01–99 (emergency falls to `G-`).
- Empty state: "No bed bookings found" / "No bed bookings match your current filters."

### 8.12 `/admin/patients` — Patient management (admin only)

- Orange→white→green gradient; max-width 1280px.
- Back button is Hindi: "डैशबोर्ड पर वापस जाएं" with orange outline treatment.
- Orange/green heart circle; H1 "रोगी प्रबंधन"; "सभी पंजीकृत रोगियों को देखें और प्रबंधित करें".
- Three gradient stats: कुल रोगी (orange), सक्रिय रोगी (green), निष्क्रिय रोगी (gray), with User/Heart/User icons.
- Search placeholder "नाम, ईमेल या फोन नंबर से खोजें..."; status filter "सभी स्थिति / सक्रिय / निष्क्रिय"; orange focus/borders.
- Patient cards:
  - Gender emoji 👨/👩/👤; name; age + blood group; Hindi status badge.
  - Email and phone with icons.
  - Address, emergency contact, last visit (Hindi locale date).
  - "चिकित्सा इतिहास:" and outlined orange badges for each condition.
  - Registration date footer.
- No edit/delete actions (reference has none).
- Empty state: "कोई रोगी नहीं मिला" / "आपके वर्तमान फिल्टर से कोई रोगी मेल नहीं खाता।"
- Seeded four records exactly: राज कुमार शर्मा, प्रिया देवी, अमित पटेल, सुनीता रानी.

---

## 9. Custom interactive components

Native `<select>`, native date inputs, and CSS-only approximations are not used. All are keyboard-accessible ARIA widgets with the visual styling above.

### 9.1 Select

- Trigger: `<button role="combobox" aria-haspopup="listbox" aria-expanded aria-controls>` with selected text or muted placeholder, chevron.
- Popup: absolutely positioned below trigger, same min width, max-height 384px, overflow auto, 4px offset, p-1, border, shadow, z-50; opens with a short fade/zoom.
- Options: `role="option"`, selected check at left, icons/rich content in popup only; trigger shows plain selected text (verify against reference rendering).
- Keyboard: Enter/Space/ArrowDown open; ArrowUp/Down move; Home/End; typeahead; Enter select; Escape close and return focus; Tab closes.
- Outside click closes. Disabled state honored.
- API supports dynamic options and clearing; this powers department/doctor/slot clearing.

### 9.2 Dropdown menu

- Used for nav language and user menus.
- `role="menu"`/`role="menuitem"`, focus first item on open, arrow navigation, Escape/outside close, focus return, right alignment for user menu.
- Width min 128px, p-1, radius 6px, shadow-md, items 8px/6px with 14px text and gray hover.

### 9.3 Date picker / calendar

- Outline trigger with calendar icon and selected `PPP` text or placeholder; full width in forms.
- Popover panel with 12px padding, no extra inner padding (source `w-auto p-0`), shadow.
- Month caption centered, 14px/500; prev/next outline 28×28 buttons at left/right, 50% opacity until hover.
- Weekday headers 12.8px muted; 36px day cells; rows with 8px top margin; outside days visible at 50% opacity.
- Selected day: near-black background/white text; today: gray background; disabled: muted 50%; hover ghost gray.
- Keyboard grid navigation (arrows/PageUp/PageDown/Home/End), Enter/Space select, Escape close, focus return.
- Selecting a date closes the popover and updates trigger text.
- Configuration: `disabledBefore` for admission (today and earlier), `getMinDate` for discharge (admission date or today), allow optional clear only if source has one (it does not).

### 9.4 Spinner and message states

- Page spinner: 128px ring with blue bottom border, 1s spin.
- Inline spinner: Lucide Loader icon spin.
- Empty, error, typing, and success states use the exact source text and layout.

---

## 10. Client state and data flow

- Server session → nav identity/role; page APIs determine content.
- Page modules hold local state: appointments, filters, form selections, chat messages.
- No global SPA router; each link is a normal navigation. This preserves the reference's reload/auth behavior except that our sessions persist.
- Form values:
  - Appointment department/doctor are catalog IDs while editing; the API resolves them to display names.
  - Time is the slot string.
  - Date is converted to local `YYYY-MM-DD` before sending (no UTC shift).
- After successful appointment/bed booking, show success view; no redirect.
- After admin status updates, update the affected card and all computed counts from the in-memory array.
- Search/filter are local; no debounce needed.
- Chat keeps messages in memory only; navigating away resets to the initial greeting.
- Contact always simulates success; nothing is sent to the server.

---

## 11. Database

All tables use InnoDB and `utf8mb4`/`utf8mb4_unicode_ci`. Pool configured with `dateStrings: true` so `DATE` values arrive as `YYYY-MM-DD` and are never timezone-shifted.

### 11.1 `users`

| Column | Type | Notes |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | PK |
| `name` | VARCHAR(120) NOT NULL | |
| `email` | VARCHAR(190) NOT NULL | UNIQUE |
| `phone` | VARCHAR(30) NOT NULL DEFAULT '' | |
| `password_hash` | VARCHAR(255) NOT NULL | bcrypt cost 12 |
| `role` | ENUM('patient','admin') NOT NULL DEFAULT 'patient' | |
| `created_at` | DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP | |

### 11.2 `appointments`

| Column | Type | Notes |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | PK |
| `patient_id` | BIGINT UNSIGNED NULL | FK users(id) ON DELETE SET NULL; null for seeded admin samples |
| `patient_name` | VARCHAR(120) NOT NULL | snapshot |
| `patient_email` | VARCHAR(190) NOT NULL | snapshot |
| `patient_phone` | VARCHAR(30) NOT NULL | snapshot |
| `department` | VARCHAR(80) NOT NULL | display name |
| `doctor` | VARCHAR(120) NOT NULL | display name |
| `date` | DATE NOT NULL | |
| `time` | VARCHAR(5) NOT NULL | `HH:MM` |
| `reason` | TEXT NOT NULL | |
| `status` | ENUM('pending','confirmed','cancelled','completed') NOT NULL DEFAULT 'pending' | |
| `created_at` | DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP | |
| `updated_at` | DATETIME NULL ON UPDATE CURRENT_TIMESTAMP | |

Indexes: `patient_id`, `status`, `date`. Snapshot columns let admin samples display without user accounts and preserve contact details.

### 11.3 `bed_bookings`

| Column | Type | Notes |
|---|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT | PK |
| `patient_id` | BIGINT UNSIGNED NULL | FK users(id) ON DELETE SET NULL |
| `patient_name` | VARCHAR(120) NOT NULL | snapshot |
| `patient_email` | VARCHAR(190) NOT NULL | |
| `patient_phone` | VARCHAR(30) NOT NULL | |
| `bed_type` | VARCHAR(20) NOT NULL | general/private/icu/emergency |
| `ward` | VARCHAR(80) NOT NULL | |
| `bed_number` | VARCHAR(10) NULL | `B-*`, `ICU-*`, `P-*`, `G-*` |
| `admission_date` | DATE NOT NULL | |
| `discharge_date` | DATE NULL | optional |
| `reason` | TEXT NOT NULL | |
| `emergency_contact` | VARCHAR(30) NOT NULL | |
| `medical_history` | TEXT NOT NULL | |
| `status` | ENUM('pending','confirmed','occupied','discharged','cancelled') NOT NULL DEFAULT 'pending' | |
| `created_at` | DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP | |
| `updated_at` | DATETIME NULL ON UPDATE CURRENT_TIMESTAMP | |

Indexes: `patient_id`, `status`, `admission_date`.

### 11.4 `patients`

| Column | Type |
|---|---|
| `id` | BIGINT UNSIGNED AUTO_INCREMENT PK |
| `name` | VARCHAR(120) NOT NULL |
| `email` | VARCHAR(190) NOT NULL UNIQUE |
| `phone` | VARCHAR(30) NOT NULL |
| `age` | INT NOT NULL |
| `gender` | ENUM('male','female','other') NOT NULL |
| `blood_group` | VARCHAR(5) NOT NULL |
| `address` | VARCHAR(255) NOT NULL |
| `emergency_contact` | VARCHAR(30) NOT NULL |
| `medical_history` | JSON NOT NULL |
| `last_visit` | DATE NOT NULL |
| `status` | ENUM('active','inactive') NOT NULL |
| `registration_date` | DATE NOT NULL |
| `created_at` | DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP |

### 11.5 Sessions

`express-mysql-session` creates its own `sessions` table in the same database. It stores session IDs and JSON payloads, with the standard expiry index. Cookie: `httpOnly`, `sameSite=lax`, `secure` in production, seven-day max age, rolling.

### 11.6 Seed (idempotent)

Running `npm run db:seed` repeatedly must not duplicate rows or reset unrelated data. Fixed IDs are used for sample rows with `ON DUPLICATE KEY UPDATE`/`INSERT IGNORE`.

| Data | Values |
|---|---|
| Demo patient | id 1, "Demo Patient", `demo@apnadoc.com`, `+1-555-0123`, password `123456` bcrypt, patient |
| Admin | id 2, "Administrator", `admin@apnadoc.com`, empty phone, role admin, bcrypt of `ADMIN_PASSCODE` (default `123456`) |
| Patient appointments | id 1: Cardiology / Dr. Sarah Smith / 2024-01-15 / 10:00 / confirmed / "Regular checkup"; id 2: General Medicine / Dr. Ana Garcia / 2024-01-20 / 14:00 / pending / "Follow-up consultation" |
| Admin appointments | John Doe / john@example.com / +1-555-0123 / Cardiology / Dr. Sarah Smith / 2024-01-15 / 10:00 / pending / "Regular checkup for heart condition" / created 2024-01-10 09:00; Jane Smith / jane@example.com / +1-555-0124 / General Medicine / Dr. Ana Garcia / 2024-01-16 / 14:00 / confirmed / "Follow-up consultation for diabetes" / created 2024-01-11 10:30; Mike Johnson / mike@example.com / +1-555-0125 / Orthopedics / Dr. Robert Brown / 2024-01-17 / 09:00 / pending / "Knee pain after sports injury" / created 2024-01-12 14:15 |
| Bed bookings | Alice Johnson / alice@example.com / +1-555-0126 / private / Private Wing / P-101 / 2024-01-15 → 2024-01-18 / confirmed / "Post-surgery recovery" / emergency +1-555-0127; Bob Wilson / bob@example.com / +1-555-0128 / general / General Ward A / no bed / 2024-01-16 / pending / "Observation for chest pain" / +1-555-0129; Carol Davis / carol@example.com / +1-555-0130 / icu / ICU / ICU-05 / 2024-01-14 / no discharge / occupied / "Critical care monitoring" / +1-555-0131 |
| Patients | राज कुमार शर्मा (45, male, B+, active, registration 2023-06-15, last visit 2024-01-10, Diabetes/Hypertension); प्रिया देवी (32, female, A+, active, 2023-08-20, 2024-01-12, Asthma); अमित पटेल (28, male, O+, active, 2023-09-10, 2024-01-08, Allergies); सुनीता रानी (38, female, AB+, inactive, 2023-05-25, 2024-01-05, Thyroid/Migraine) — with the exact emails, phones, addresses, emergency contacts from the reference admin page |

The two patient appointments set `patient_id` to the demo patient and snapshots to the demo identity. The three admin appointments have `patient_id = NULL`. The three bed samples also have `patient_id = NULL`.

Changing `ADMIN_PASSCODE` and rerunning the seed updates the admin hash. Normal application starts do not reseed.

---

## 12. API

All requests/responses are JSON. Mutations require a valid session. SQL is always parameterized.

| Method | Path | Access | Request | Success | Notes |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | public | `{name, email, phone, password, confirmPassword}` | `201 {user}` + session | Server validates; duplicate email 409; logs in; no patients row |
| POST | `/api/auth/login` | public | `{email, password}` | `200 {user}` + session | bcrypt verify; regenerate session |
| POST | `/api/auth/admin-login` | public | `{passcode}` | `200 {user}` + session | bcrypt against seeded admin hash; regenerate |
| POST | `/api/auth/logout` | any | — | `200 {success:true}` | Destroy session, clear cookie |
| GET | `/api/auth/me` | public | — | `200 {user: ... \\| null}` | Used for checks/tests; nav is server-rendered |
| GET | `/api/appointments` | logged in | — | `200 {appointments:[...]}` | Only rows where `patient_id = session user`; ordered oldest first |
| POST | `/api/appointments` | logged in | `{department, doctor, date, time, reason}` | `201 {appointment, sms}` | Validates catalog/slot/date; inserts pending; sends SMS best-effort |
| POST | `/api/bed-bookings` | logged in | `{bedType, ward, admissionDate, dischargeDate?, emergencyContact, reason, medicalHistory}` | `201 {booking, sms}` | Validates; generates B-1–B-100; pending; same number in SMS |
| POST | `/api/chat` | logged in | `{message}` | `200 {response}` | Rate limited; fallback text if no key/API error |
| GET | `/api/admin/appointments` | admin | — | `200 {appointments:[...]}` | All rows, stable oldest-first order |
| GET | `/api/admin/bed-bookings` | admin | — | `200 {bedBookings:[...]}` | All rows |
| GET | `/api/admin/patients` | admin | — | `200 {patients:[...]}` | All rows, id order; `medicalHistory` array |
| PATCH | `/api/admin/appointments/:id/status` | admin | `{status}` | `200 {appointment}` | Allowed transitions only |
| PATCH | `/api/admin/bed-bookings/:id/status` | admin | `{status}` | `200 {booking}` | Allowed transitions; assign bed on confirm |

Response field names mirror the reference interfaces: camelCase (`patientName`, `bedType`, `admissionDate`, `medicalHistory`, `createdAt`, etc.).

Error contract:

- `400` `{error, fieldErrors?}` for validation.
- `401` `{error:"Unauthorized"}` for missing/expired sessions.
- `403` `{error:"Forbidden"}` for wrong role.
- `404` `{error:"Not found"}` for unknown IDs.
- `409` duplicate account or invalid status transition.
- `429` `{error:"Too many requests. Please try again later."}`.
- `500` `{error:"Internal server error"}` with no stack/SQL details.

Not recreated: `/api/sms/appointment` and `/api/sms/bed` (requirements explicitly remove them). SMS is sent inside the booking request.

---

## 13. Validation

Server uses zod; the browser uses a small dependency-free validator with the same rule order and byte-identical messages. A shared message table (`messages.js`) feeds both sides. Rules:

| Form | Field | Rule | Message |
|---|---|---|---|
| Login | email | valid email | "Invalid email address" |
| Login | password | min 6 | "Password must be at least 6 characters" |
| Register | name | min 2 | "Name must be at least 2 characters" |
| Register | email | valid email | "Invalid email address" |
| Register | phone | min 10 | "Phone number must be at least 10 digits" |
| Register | password | min 6 | "Password must be at least 6 characters" |
| Register | confirmPassword | equals password | "Passwords don't match" |
| Admin | passcode | non-empty | "Passcode is required" |
| Appointment | department | non-empty | "Please select a department" |
| Appointment | doctor | non-empty | "Please select a doctor" |
| Appointment | date | present/valid | "Please select a date" |
| Appointment | time | non-empty | "Please select a time" |
| Appointment | reason | min 10 | "Please provide a detailed reason (minimum 10 characters)" |
| Bed | bedType | non-empty | "Please select a bed type" |
| Bed | ward | non-empty | "Please select a ward" |
| Bed | admissionDate | present | "Please select admission date" |
| Bed | dischargeDate | optional, not before admission | (no source message; server rejects with admission error) |
| Bed | reason | min 10 | "Please provide a detailed reason (minimum 10 characters)" |
| Bed | emergencyContact | min 10 | "Please provide emergency contact number" |
| Bed | medicalHistory | min 5 | "Please provide brief medical history" |
| Contact | name | min 2 | "Name must be at least 2 characters" |
| Contact | email | valid email | "Invalid email address" |
| Contact | phone | min 10 | "Phone number must be at least 10 digits" |
| Contact | subject | non-empty | "Please select a subject" |
| Contact | message | min 10 | "Message must be at least 10 characters" |

Server-side booking checks in addition to zod:

- Department ID/name must exist.
- Doctor ID/name must exist **within** the selected department.
- Time must be one of that doctor's available slots.
- Date must be a real calendar date, not in the past, and strict `YYYY-MM-DD`. Today is rejected to match the UI rule.
- Appointment snapshots come from the session user, never from the request body.
- Bed type and ward must exist in the catalog; discharge, if present, must be on/after admission.
- Admin transition target must be allowed for the current status.

Client behavior: validate on submit; after the first submit, revalidate/clear a field's error on change; show red 14px text below the field; focus the first invalid control; never submit invalid data.

---

## 14. Services

### 14.1 Catalog

A single pure-ESM catalog (`public/js/shared/catalog.js`) holds departments/doctors/slots, bed types/prices, wards, emergency services, languages, and translations. The server imports the same file, so doctor/department/slot validation cannot drift from the UI. No duplication of doctor data.

After the required renames, emergency service 1 is "ApnaDoc Main Hospital"; all other catalog values match the reference exactly.

### 14.2 SMS

- Templates copied from `lib/twilio.ts`, with the brand renamed to ApnaDoc and "ApnaDoc Team".
- Appointment message includes date (PPP), time, doctor, department.
- Bed message includes the generated bed number, ward, date.
- If all of `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER` are set, send via the Twilio SDK.
- Otherwise log the same demo lines (`📱 Demo SMS would be sent to:` and `📝 Message:`) and return `{success:true, demo:true}`.
- Phone normalization: trim formatting, keep `+`/digits; a bare 10-digit number becomes `+91XXXXXXXXXX`; `00` prefix becomes `+`; other numbers are sent as `+` + digits. Invalid/too-short numbers are logged and treated as a demo/failure, never a booking failure.
- Every send is wrapped; booking succeeds even if Twilio throws. Twilio errors are logged server-side.
- The demo patient's `+1-555-0123` normalizes without a US country code (per the explicit bare-10-digit rule) and is only demo-logged.

### 14.3 AI

- Keep the complete medical system prompt from `lib/openai.ts`; only the assistant's old brand name becomes "Dr. ApnaDoc".
- No key: return the exact first fallback (the "I'm happy you're asking me!" remedy text), with the ApnaDoc-compatible wording unchanged otherwise.
- API error: return the exact second fallback (the "currently unable to connect" text).
- Request: `model: process.env.OPENAI_MODEL || "gpt-6-luna"`, `messages` system + user, `reasoning_effort: "none"`, `max_completion_tokens: 500`. No `temperature`, no `max_tokens`.
- Empty completion → the exact "I'm happy to help you..." line.
- Missing chat message → `400 {error:"Message is required"}`.
- Rate limit: 30 requests/minute/IP. Authentication required because the page is protected.
- If the live API rejects a parameter, the documented OpenAI parameter set will be rechecked and adjusted, while preserving the specified model/limits unless impossible.

---

## 15. Auth and security

- `.env` only: DB credentials, `SESSION_SECRET` (required; server exits with a clear message if absent), `PORT=4000`, `ADMIN_PASSCODE`, OpenAI/Twilio keys, optional `OPENAI_MODEL`.
- Passwords bcrypt cost 12; never returned by APIs.
- Session regenerate on every login/admin login; destroy + clear cookie on logout.
- `express-session` with MySQL store; no MemoryStore.
- Cookies: `httpOnly`, `sameSite=lax`, `secure` when `NODE_ENV=production`, seven-day rolling age, custom name.
- Helmet with strict CSP for self-hosted scripts/styles/fonts/images; no inline executable code; `frame-ancestors 'none'`, `object-src 'none'`.
- `express-rate-limit`: auth endpoints (login/admin-login) 20 attempts/15 minutes/IP; chat 30/minute/IP. Register is validated and rate-limited lightly (20/15 min) to prevent abuse. JSON body limit 10kb.
- All SQL parameterized; dynamic identifiers (only the DB name during setup) strictly validated/backticked.
- Dynamic user/DB text only via `textContent`/escaped server attributes. No dynamic `innerHTML`.
- Same-origin verification for mutating API requests when an Origin header is present.
- Generic server errors; no stack traces to clients in production.
- Disable `X-Powered-By`.
- Admin passcode is never shipped to the browser or in client JS; the demo box is static copy only.
- Session secret and service keys never appear in `public/`.

### Auth flows

- Login by email/password against `users`; session user `{id, name, email, phone, role}`.
- Admin login by passcode only; finds the admin account and bcrypt-compares; session user is Administrator with admin role.
- Register inserts a patient user, creates a session, returns the user; client redirects `/dashboard`.
- Protected page guards and API role checks are independent.

---

## 16. Internationalization

- Translations object ported exactly, with:
  - `en.welcome`: `"Welcome to ApnaDoc"`
  - `hi.welcome`: `"अपनाडॉक में आपका स्वागत है"`
  - All other keys/values unchanged.
- Keys: welcome, tagline, bookAppointment, bookBed, aiAssistant, emergency, login, register, dashboard, logout, myAppointments, contactSupport.
- Only elements marked `data-i18n` change. All hard-coded bilingual page copy remains untouched.
- Language is stored in `localStorage` under `apnadoc.language`, default `en`; applied on every page load; change immediately re-renders all `[data-i18n]` text and the nav language button flag/name.
- The reference did not persist language; persistence is an explicit requirement, so a reload keeps the selected language.
- Optionally set `document.documentElement.lang` for accessibility without altering visible text or layout.
- Language state is not stored in the session or database.

---

## 17. Rename and removal checklist

Every visible or functional occurrence becomes ApnaDoc:

- Package name `apnadoc`, README title/body, LICENSE copyright line.
- Browser title: `ApnaDoc - Your Health, Our Priority`; same description/keywords with the new brand.
- Nav wordmark; auth headings; hero welcome; CTA paragraph; dashboard welcome banner; AI headings/initial message/typing indicator/system prompt; SMS headers/footers; emergency hospital name; emails `demo@apnadoc.com`, `support@apnadoc.com`, `admin@apnadoc.com`.
- Database name `apnadoc`, demo credentials, `.env.example`, comments, log labels, test fixtures.
- Hindi brand string replaced with `अपनाडॉक` everywhere.
- Remove Appwrite imports/config, Sentry config/dependencies, Vercel/deployment-specific files, Next.js metadata/build files, `/api/sms/*`.
- Final gate: a recursive, case-insensitive search for the old Latin and Devanagari brand strings returns nothing. Also scan for the old email domain and old package name.
- Reference repo stays outside `apnadoc` and is never committed.

---

## 18. Accessibility

- Semantic landmarks and a single H1 per page.
- Every input/select/calendar trigger has a programmatic label.
- Custom widgets implement ARIA roles, states, keyboard interaction, focus trapping/return where appropriate, and Escape/outside-close.
- Icon-only controls have accessible names; decorative SVG is `aria-hidden`.
- Visible focus rings on all interactive elements.
- Error messages are associated with fields and announced via `aria-live` where appropriate.
- Color is not the only status indicator (icons/text accompany badges).
- No motion beyond the reference's transitions; animations are short and non-blocking.

---

## 19. Loading, empty, error, and success states

- Loading: page spinners for appointments/admin lists; button spinners/text for auth; chat typing indicator.
- Empty: appointments, admin appointments/beds/patients exact empty copy and icons.
- Errors: field errors inline; auth/server errors in red alert boxes; 401 redirects to `/auth`; booking network errors logged without destroying the form.
- Success: appointment, bed, contact screens exactly as source; admin status changes update in place.
- Filters with no matches show the same empty state as a truly empty dataset (source behavior).

---

## 20. Testing and verification

### 20.1 Automated API/unit tests

Using Node's test runner + `supertest`, against `apnadoc_test`:

- Login: demo credentials succeed; wrong password 401; missing fields 400.
- Admin login: correct passcode succeeds; wrong passcode 401; patient role cannot access admin APIs (403).
- Session: regenerate on login, logout destroys, `/api/auth/me` reflects guest/user.
- Registration: creates user, logs in, redirects to dashboard; duplicate email 409; new user has no patients row.
- Isolation: user A cannot see user B's appointments or bed bookings.
- Appointment creation: valid pending row; doctor must belong to department; slot must belong to doctor; reason/date validation; snapshot comes from session (not spoofable); SMS failure cannot fail booking.
- Bed booking: status pending; bed number matches `B-(100|[1-9][0-9]?|[1-9])` (1–100); same number passed to SMS; base fields.
- Admin transitions: every allowed edge succeeds; every disallowed edge returns 409; bed confirm assigns prefix and only when absent; occupied → discharged.
- Chat: auth required; missing message 400; no key returns the exact fallback; rate limiting.
- Phone normalization unit tests (bare 10-digit, `+` numbers, formatting, 00 prefix).
- Date helpers: PPP output, local date-only parsing, today/min-date logic.
- Validation message parity between client rules and server zod.

### 20.2 Browser tests (Playwright)

- Navigation/guards for every route as guest/patient/admin.
- Login, register redirect, admin login, logout.
- Appointment flow: department → doctor → time, clearing rules, today disabled, validation errors, success, new row visible, SMS demo log.
- Bed flow: conditional dates, optional discharge, validation, success.
- Chat quick question, typing state, Enter send, fallback response, auto-scroll.
- Emergency geolocation granted/denied paths and distance sorting.
- Contact validation and 2-second success.
- Admin search/filter/counts, all status transitions, bed assignment.
- XSS: register name `<img src=x onerror=alert(1)>`, book with the same reason/name; verify it renders as literal text and no dialog/IMG element appears in dashboard, lists, chat.
- Hindi round-trip: register Hindi name, book appointment with Hindi reason, read back from MySQL/API/UI unchanged.
- Language switch + persistence across reload.
- Keyboard-only checks for nav, selects, calendar, dialogs.

### 20.3 Visual comparison

- Run the reference on `3000` and ApnaDoc on `4000`.
- Playwright screenshots at **375, 768, 1440** widths for every page in patient and admin states (admins use admin pages; public pages in both states).
- Capture open nav language/user menus, mobile menu, each select popup, calendars (including disabled days), validation errors, success screens, and Hindi mode.
- The reference forgets login on reload, so its captures will navigate by clicking links after each login; ApnaDoc may reload normally.
- Compare side by side and via a text-node diff normalized for the brand names. Fix every non-name visual/text/behavior difference unless it is a documented requirement override.
- Also record console errors, network failures, horizontal overflow, and 404 assets.
- Keep screenshot artifacts outside the committed repo.

### 20.4 Final gates

- `npm test` passes.
- `npm run test:e2e` passes.
- No browser console errors on any page.
- No 404s for CSS/JS/fonts/icons.
- Grep for the old brand returns nothing.
- No CDN/Tailwind/React/Appwrite/Sentry/Vercel remnants.
- README run steps followed from a clean install.

---

## 21. Environment and run commands

`.env.example`:

```env
PORT=4000
NODE_ENV=development

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=apnadoc

SESSION_SECRET=replace-with-a-long-random-string
ADMIN_PASSCODE=123456

OPENAI_API_KEY=
OPENAI_MODEL=gpt-6-luna

TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_PHONE_NUMBER=
```

Scripts:

```json
{
  "start": "node src/server.js",
  "dev": "node --watch src/server.js",
  "db:setup": "node src/db/setup.js",
  "db:seed": "node src/db/seed.js",
  "db:reset": "node src/db/reset.js",
  "test": "node --test tests/unit tests/api",
  "test:e2e": "playwright test"
}
```

README will cover: prerequisites (MySQL 8+, Node), install, `.env`, create/setup database, seed, run at `http://localhost:4000`, demo credentials, test commands, project structure, optional OpenAI/Twilio behavior, and security notes.

---

## 22. Implementation milestones (one commit each)

1. **Plan** — this document; stop for approval.
2. **Scaffold** — directories, package/config, reset/tokens/base CSS, font/icon assets, `.gitignore`, `.env.example`, README stub, `git init`.
3. **Database** — portable MySQL provision, schema, seed, setup/reset scripts, verified via a small query.
4. **Design shell** — components CSS, custom select/dropdown/datepicker JS, nav partial/behavior, i18n.
5. **Auth** — session store, user schema, auth APIs, guards, auth page.
6. **Home + dashboards** — both roles.
7. **Appointments** — patient list/booking, server validation, SMS.
8. **Beds** — booking flow, B-number, SMS.
9. **AI assistant** — chat UI, service, fallback, rate limit.
10. **Emergency + contact** — geolocation/distance, contact simulation.
11. **Admin** — three pages, APIs, transitions, bed assignment.
12. **Tests and visual QA** — fix discrepancies, add screenshots/flows, XSS/Hindi tests.
13. **Docs and final cleanup** — README, LICENSE, rename scan, dependency audit, final commit.

Git is initialized inside `apnadoc` only. Every milestone ends with a focused commit; no secrets, `.env`, reference code, screenshots, or database files are committed.

---

## 23. Decisions and assumptions for approval

These are places where source behavior and the written requirements differ or are silent. Defaults below will be used unless you say otherwise:

1. **Date display in lists:** `PPP` is used for date-picker triggers, success details, and SMS. Appointment/admin list dates reproduce the reference's `toLocaleDateString()` output, and the patient admin page keeps its `hi-IN` numeric style, to preserve rendered parity. If you want `PPP` everywhere, I will apply it everywhere.
2. **Server-side auth vs loading spinners:** Protected pages render immediately after the server guard, with no full-page auth spinner. Loading spinners remain for API-backed lists and button actions. This replaces the reference's client-only loading flash without a visual difference at steady state.
3. **Admin on patient pages:** Admins can open patient pages; they see only data tied to their own account (empty), not the demo patient's rows. This follows the data-isolation requirement.
4. **Login failure copy:** Source delegates errors to Appwrite; I will use `"Invalid credentials"` for wrong patient login and `"Invalid admin passcode"` for wrong admin passcode. Validation messages remain source-exact.
5. **Duplicate registration copy:** `"An account with this email already exists"` (409). Not defined by the source.
6. **Auth APIs:** `/api/chat` and booking mutations require login; the reference's APIs were technically public. This is required by the security rules.
7. **Language persistence:** Reload keeps the selected language, unlike the reference; explicitly required.
8. **Registration redirect:** Successful registration goes to `/dashboard`, unlike the reference; explicitly required.
9. **Contact page access:** Public, as required, although its Back to Dashboard link can redirect guests to `/auth`.
10. **Booking failures:** Inline validation errors are shown; unexpected network/server errors do not add a new visible error panel (matching source). API tests still cover failures.
11. **Portable MySQL:** I will provision it locally under `D:\opencode\.mysql` unless you provide credentials or prefer a system install.
12. **Demo SMS:** Success screens still promise an SMS confirmation even when Twilio is unconfigured, exactly as the reference does; the server only logs the demo SMS.
13. **No footer, no unused UI primitives, no dark theme:** Only the components and states actually rendered by the reference are implemented visually.
14. **Search/filter:** Kept client-side, matching the reference's immediate behavior; no pagination.
15. **Contact:** Always simulated success, no storage or email.

---

## 24. Definition of done

- All 13 pages match the reference's rendered layout, copy, colors, spacing, icons, motion, breakpoints, and states except the approved brand renames and documented requirement overrides.
- All specified flows work against MySQL with sessions, role checks, validation, SMS best-effort, and AI fallbacks.
- Demo seed data reproduces the reference exactly.
- The app runs on port 4000 with `npm run dev`; the reference runs on 3000 for comparison.
- API/browser/visual tests and the old-brand grep pass.
- README is complete and the repository contains no secrets or third-party auth/telemetry remnants.

**Awaiting explicit approval to begin implementation.**
