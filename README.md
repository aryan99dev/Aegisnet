<div align="center">

<img src="./docs/aegisnet-terminal.svg" alt="Aegisnet terminal booting: JWT sessions, bcrypt hashing, TOTP, persistent event store, alert email" width="100%" />

# Aegisnet

**A network defense console for security operations teams — running locally, with real auth and real events.**

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![GSAP](https://img.shields.io/badge/GSAP-3-88ce02?style=flat-square&logo=greensock&logoColor=white)](https://gsap.com)
[![Resend](https://img.shields.io/badge/Email-Resend-000000?style=flat-square)](https://resend.com)

</div>

---

## The problem

Security teams drown in noise. Alerts arrive from many tools, each with its own UI, severity scale, and definition of "critical". Analysts lose minutes — sometimes hours — just moving between consoles and reconciling what they are looking at.

Aegisnet gives the SOC one place to look:

- **One triage surface** — severity-scored alerts with persisted acknowledge, resolve, and dismiss actions.
- **Context beside the alert** — host telemetry, incidents, and audit logs in the same console.
- **Real access control** — JWT sessions, bcrypt password hashing, and TOTP two-factor authentication.
- **No infrastructure tax** — a local-first app you can run with `npm run dev`; no database, no Docker.

The result: fewer context switches, faster decisions, and a console that behaves like production software.

---

## What you get

| Area | Capability |
| --- | --- |
| Authentication | Register, sign in, sign out, 8-hour JWT sessions, middleware protection on `/app/*` |
| Passwords | 12+ chars, upper/lower/number/symbol, common-word rejection, shared client/server rules |
| 2FA | TOTP enrollment with QR code, 5-minute challenge tokens, enable/disable with verification |
| Alerting | Failed logins raise real alerts; critical acknowledgements open incidents automatically |
| Email | Welcome email, sign-in notification on every login, alert emails to the operator inbox |
| Data | Persisted JSON stores — users and console events survive restarts |
| Telemetry | Live heap, store latency/size, user count, email readiness, event-bus load |
| Motion | Boot loader, GSAP page transitions, terminal prompts and button micro-interactions |
| Docs | Animated `/about` page with scroll-triggered SVG and infinite ambient shapes |

---

## The stack

| Layer | Choice | Why |
| --- | --- | --- |
| Framework | **Next.js 16 (App Router)** | Server components, route handlers, and middleware in one project. |
| UI | **React 19 + TypeScript** | Typed components and predictable data flow. |
| Styling | **Tailwind CSS v4** | Design tokens in CSS, utility-first layout. |
| Motion | **GSAP + ScrollTrigger** | Boot sequence, route transitions, scroll-driven and infinite animations. |
| Sessions | **jose (JWT, HS256)** | Signed, stateless session cookies verified in middleware. |
| Passwords | **bcryptjs** | Slow, salted hashing with cost factor 12. |
| 2FA | **otpauth + qrcode** | RFC 6238 TOTP secrets and QR enrollment. |
| Validation | **zod + custom rules** | Shared, typed input validation. |
| Email | **Resend** | Welcome, sign-in notifications, and alert emails (optional). |
| Persistence | **JSON file stores** | `.data/users.json` and `.data/console.json`, gitignored. |

---

## How it works

### 1. Authentication

Aegisnet uses real sessions, not a demo cookie.

- **Register** — `POST /api/auth/register` validates the password, hashes it with bcrypt (cost 12), creates the user, records an audit event, and issues an 8-hour JWT session.
- **Sign in** — `POST /api/auth/login` verifies the bcrypt hash. If TOTP is enabled, it returns a **5-minute challenge token** instead of a session.
- **Sign out** — `POST /api/auth/logout` clears the `aegis_session` cookie.
- **Protection** — `src/middleware.ts` verifies the JWT on every `/app/*` request and redirects unauthenticated visitors to `/login`.

The first account created becomes **admin**; subsequent accounts are **analysts**.

### 2. Password strength

Validation lives in `src/lib/password.ts` so the client and server apply identical rules. A password must be:

- at least **12 characters**,
- contain **lowercase, uppercase, number, and symbol**,
- not contain common words like `password`, `qwerty`, or `admin`.

The login page shows a live strength meter; the API re-validates on the server.

### 3. Two-factor authentication (TOTP)

Optional TOTP 2FA is enrolled from **Settings**:

1. `POST /api/auth/2fa/setup` generates a base32 secret and `otpauth://` URI.
2. The URI is rendered as a QR code — scan it with any authenticator app.
3. `POST /api/auth/2fa/enable` verifies the first 6-digit code before enabling.
4. On later logins, the API returns a 5-minute challenge token; `POST /api/auth/verify-2fa` checks the code and only then issues the full session.
5. `POST /api/auth/2fa/disable` removes the secret after password + code verification — and raises a **high-severity alert** because the account is now password-only.

### 4. Toast? No — email alerts linked to your account

`src/lib/email.ts` sends three kinds of mail through Resend:

| Email | Sent when | Recipient |
| --- | --- | --- |
| Welcome | Account registration | The new account's email |
| Sign-in notification | **Every successful login** (password and password+TOTP) | The account's email |
| Alert notification | Failed sign-in, 2FA disabled, other detections | `ALERT_EMAIL`, otherwise **the email the first account was created with** |

The sign-in notification includes time, IP, method, and device. Alerts include the alert ID, source, asset, and detection time.

If `RESEND_API_KEY` is missing, email is skipped and authentication still succeeds — builds never depend on the key.

### 5. Real data, not mock arrays

All console data is persisted, not static:

- **`.data/users.json`** — accounts, bcrypt hashes, roles, TOTP state.
- **`.data/console.json`** — alerts, incidents, and audit logs.

On first run the store seeds itself with **real baseline checks** (unset `SESSION_SECRET`, missing email configuration, admin without 2FA) rather than placeholder content. Every registration, login, failed attempt, TOTP change, and triage action is appended to the audit log.

The dashboard computes its metrics and 12-hour event trend from that store; the network view measures this host and process (heap usage, store size, read latency, user count, email readiness).

### 6. Alert triage

The threats view lists severity-scored alerts with filters. Each alert exposes triage actions — **acknowledge, resolve, dismiss** — which `POST /api/alerts/[id]/action` and write to disk. Acknowledging a **critical** alert opens an incident automatically.

### 7. Loading and motion

- **Boot loader** — `src/components/boot-loader.tsx`: wordmark, indigo progress line, fade-out, then the overlay unmounts so it never blocks the UI.
- **Route transitions** — `src/app/template.tsx`: short GSAP fade/slide/blur on every page mount, honoring `prefers-reduced-motion`.
- **Terminal accents** — prompt-style headers, a blinking caret, animated nav indicators, live status pulse.
- **Buttons** — global lift/press micro-interactions, kept deliberately subtle.
- **`/about`** — scroll-triggered SVG path drawing and infinite ambient shapes.

---

## Email setup — link Resend to your account email

The alert mailbox defaults to **the email used to create the first Aegisnet account**, so the simplest setup is to use one address for both.

1. **Register the first Aegisnet account** at `/login` using the address that should receive alerts. This account becomes admin.
2. **Create a Resend account with that same email** → [resend.com/signup](https://resend.com/signup).
3. **Create an API key** in Resend and add it to `.env.local`:

   ```bash
   RESEND_API_KEY=re_your_key_here
   EMAIL_FROM=onboarding@resend.dev
   ```

4. **Leave `ALERT_EMAIL` unset.** Alerts then fall back to the admin account's email. To route alerts elsewhere, set `ALERT_EMAIL` explicitly.

   > With Resend's test sender `onboarding@resend.dev`, mail is delivered only to the Resend account owner's address — which is exactly the linked account email. To send from your own domain, verify it in Resend and set `EMAIL_FROM` to an address on that domain.

5. **Restart the dev server** so the environment variables load.

Every login after that sends a sign-in notification, and new alerts email the linked inbox.

---

## Run locally

```bash
npm install
npm run dev
```

Open **http://localhost:3000**, then register at **`/login`**. The first account becomes admin. There is no demo login.

### Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `SESSION_SECRET` | No (dev default) | Overrides the session signing secret. Set a long random value in production. |
| `RESEND_API_KEY` | No | Enables welcome, sign-in, and alert emails. Without it, email is skipped. |
| `EMAIL_FROM` | No | Outbound sender. Defaults to `onboarding@resend.dev`. |
| `ALERT_EMAIL` | No | Operator inbox for alerts. Defaults to the first account's email. |

### Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |

### Data

Users live in `.data/users.json` and console events in `.data/console.json` (both gitignored). Delete the folder to reset the app and register a fresh admin.

### Docker (optional)

```bash
docker compose up --build
```

---

## Project layout

```
src/
├─ app/
│  ├─ page.tsx            # Landing page (live metrics + GSAP reveal)
│  ├─ template.tsx        # Route transition animation
│  ├─ about/page.tsx      # Animated documentation
│  ├─ login/page.tsx      # Sign in / sign up + password meter + 2FA step
│  ├─ loading.tsx         # Route loading fallback
│  ├─ app/                # Protected console (overview, threats, network, incidents, logs, settings)
│  └─ api/                # auth, alerts, incidents, logs, nodes, system
├─ components/            # Shell, boot loader, motion reveal
├─ lib/
│  ├─ auth.ts             # User store, hashing, TOTP, JWT sessions
│  ├─ password.ts         # Shared password-strength rules
│  ├─ secret.ts           # Edge-safe session secret
│  ├─ email.ts            # Resend welcome, sign-in, and alert emails
│  ├─ store.ts            # Persisted console store + live telemetry
│  └─ data.ts             # Shared data types
└─ middleware.ts          # JWT check for /app/*
docs/
└─ aegisnet-terminal.svg  # Animated README hero
```

---

## Design notes

- **Monochrome + indigo.** Near-black surfaces (`#0a0a0b`), hairline borders, one indigo accent — attention stays on the data.
- **Fraunces + Inter + JetBrains Mono.** Display serif for headings, neutral sans for UI, mono for telemetry and prompts.
- **Motion with restraint.** Timelines ease elements in; infinite loops are ambient and never fight the content. Reduced motion is respected.
- **Local-first.** No database, no cloud dependency, no demo credentials.
