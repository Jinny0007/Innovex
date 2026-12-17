# ⚡ Bijli Gayi — Frontend

> **Power gone? Here's what to switch off first.**
> _"Bijli gayi? Chalo, power-cut survival plan banate hain."_

**Team Innovex** · **AWS Winter Hacks 2026**

A mobile-first web app that helps Indian households, families and hostel students make
smarter decisions during a power cut: what to switch off first, what to protect, and how
long their phone and Wi-Fi might last.

This repository folder contains the **frontend only** (React + Vite + Tailwind CSS). The
backend (AWS Lambda + API Gateway) is owned by another teammate; the frontend is already
wired to talk to it through `src/api.js`, and runs fully in **Demo Mode** until that API
URL is configured.

---

## 1. Project overview

During a power cut, most of us guess: _Should I switch off the geyser first? Will the
Wi-Fi survive? Should the power bank go to the phone or the router?_ Bijli Gayi turns those
guesses into a clear, ranked plan.

**Purpose**

- Help people prioritise during an electricity outage.
- Protect phone battery and keep important appliances running.
- Estimate how long the phone and Wi-Fi may last — always as a range, never a promise.

The app needs **no login, no signup and no personal information**. On the first visit it
generates an anonymous user ID with `crypto.randomUUID()` and stores it in `localStorage`.

---

## 2. Features

- **Dark, mobile-first UI** — deep navy background, slate cards, electric blue and teal
  accents, soft glows, large touch targets (44px+) and visible focus states.
- **Header with live status** — lightning logo, app name, Team Innovex, tagline, and a
  `Demo Mode` / `Live API` badge plus an online/offline ("Power-cut ready") indicator.
- **Your Situation form**
  - Expected duration chips: 1 / 2 / 4 / 8 hours / Don't know.
  - Phone battery slider (0–100%) with a live percentage and a helpful hint.
  - Optional laptop battery slider (can be skipped).
  - Power bank: None / 5,000 / 10,000 / 20,000 mAh.
  - Inverter or UPS: Yes / No.
- **Appliance selection** — 9 interactive cards (Geyser, Fan, Lights, AC, Fridge, TV,
  Laptop charger, Wi-Fi router, Water pump). Multi-select, highlighted when active,
  keyboard accessible, with a "Clear" action.
- **Priority selection** — Stay online / Save phone battery / Keep home comfortable.
- **Make My Plan** — validates the form, shows a loading state, disables the button,
  calls the API through `src/api.js`, renders the result and smooth-scrolls to it.
- **Results dashboard**
  - Ranked action cards rendered dynamically from the API response, each with rank,
    title, short reason and a colour-coded impact badge (High / Medium / Low).
  - Two battery estimate cards: phone and Wi-Fi, always shown as a range.
  - The API's friendly explanation ("Why this plan").
  - Disclaimer: _"Estimates are approximate and depend on device usage, battery condition,
    and power availability."_
- **Save My Home Setup** — saves selected appliances, power bank and inverter via the API,
  with `localStorage` as an automatic fallback. On load, the saved setup is fetched and
  pre-fills the form.
- **Friendly error handling** — validation messages, API/HTTP/network/timeout errors,
  offline banner, and a **Try again** retry button — no technical jargon.
- **Demo Mode** — when `VITE_API_URL` is not set, realistic plans are generated locally so
  the whole app is usable without a backend. A "Demo Mode" indicator makes this clear.
- **Accessible & lightweight** — semantic fieldsets/legends, native inputs, ARIA live
  regions for loading/errors/results, skip link, `prefers-reduced-motion` support, system
  fonts only, emojis + inline SVG icons (no external images or font downloads).

---

## 3. Tech stack

| Layer | Choice |
| --- | --- |
| UI | React 18 (plain JavaScript / JSX — no TypeScript) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 + a small `index.css` for custom controls |
| State | React Hooks (`useState`, `useEffect`, `useRef`, `useCallback`) |
| Network | Fetch API with `AbortController` timeout handling |
| Persistence | `localStorage` (anonymous ID + profile fallback) |
| Runtime deps | `react`, `react-dom` only |

No backend servers, no Node API routes, no AWS SDK, no database, no external font or
image downloads, no secrets or API keys.

---

## 4. Folder structure

```text
frontend/
├── index.html                  # App shell, meta tags, inline SVG favicon
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── .env.example                # Copy to .env and set VITE_API_URL
├── .gitignore
├── public/
│   └── robots.txt
├── src/
│   ├── main.jsx                # React entry point
│   ├── App.jsx                 # Page layout, form state, plan/save orchestration
│   ├── index.css               # Tailwind layers + custom styles (sliders, buttons…)
│   ├── api.js                  # ALL API calls + Demo Mode mock logic
│   ├── utils/
│   │   └── storage.js          # Safe localStorage helpers + anonymous user ID
│   └── components/
│       ├── Header.jsx          # Sticky header, logo, status indicators
│       ├── SituationForm.jsx   # Step 1: duration, batteries, power bank, inverter
│       ├── ApplianceToggle.jsx # Step 2: appliance cards
│       ├── PrioritySelect.jsx  # Step 3: priority cards
│       ├── PlanResult.jsx      # Results dashboard (actions, explanation, disclaimer)
│       ├── EstimateCard.jsx    # Single range-based estimate card
│       └── SaveSetup.jsx       # Save My Home Setup section
└── README.md
```

> If this folder sits inside a larger monorepo, `frontend/` is the app root. In AWS Amplify
> set the **app root** to `frontend`.

---

## 5. Local setup

**Prerequisites:** Node.js 18+ (Node 20 LTS recommended) and npm.

```bash
cd frontend
npm install
npm run dev
```

Open the URL Vite prints (default: <http://localhost:5173>). The dev server is exposed on
your LAN (`host: true`) so you can also open it on a phone on the same Wi-Fi.

Other scripts:

```bash
npm run build     # Production build into dist/
npm run preview   # Serve the production build locally (http://localhost:4173)
```

With no `.env` file, the app starts in **Demo Mode** automatically — nothing else to
configure.

---

## 6. Run in GitHub Codespaces

1. On GitHub, open the repository → **Code** → **Codespaces** → **Create codespace on main**.
2. In the Codespaces terminal:

   ```bash
   cd frontend        # skip if the repo root is already the frontend folder
   npm install
   npm run dev
   ```

3. Codespaces forwards port `5173` automatically — open the **Ports** panel and click the
   forwarded address (or the pop-up "Open in Browser").
4. Run `npm run build` in the same terminal to verify a production build before deploying.

---

## 7. Deploy to AWS Amplify Hosting

### Option A — Git-based continuous deployment (recommended)

1. Push this folder to GitHub (with the `frontend/` directory kept intact).
2. Open the **AWS Management Console → AWS Amplify → Create new app → Host your web app**.
3. Connect GitHub and select the repository and branch.
4. Under **App settings → Build settings**, either let Amplify detect Vite or edit the
   YAML so it matches:

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - cd frontend          # omit if the repo root IS the frontend folder
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: frontend/dist   # use dist if the repo root is the frontend folder
       files:
         - '**/*'
     cache:
       paths:
         - frontend/node_modules/**/*   # node_modules/**/* at repo root
   ```

   > No environment variable is strictly required. Without `VITE_API_URL` the deployed app
   > runs in Demo Mode.

5. **Environment variables** (App settings → Environment variables): add `VITE_API_URL`
   with your API Gateway base URL once the backend is ready. Vite inlines `VITE_*` values
   at **build time**, so trigger a new build after adding or changing it.
6. **Save and deploy.** Amplify gives you a `https://…amplifyapp.com` URL. The app uses no
   client-side router, so no SPA rewrite rule is needed.

### Option B — Manual deploy from the built files

```bash
npm run build
```

Then in Amplify Console choose **Deploy without Git provider** → drag and drop the
`dist/` folder (or upload a zip of its contents). The `dist/` folder already includes
`index.html`, `robots.txt` and hashed assets.

### Backend CORS

The Lambda/API Gateway endpoint must allow requests from your Amplify domain (and
`http://localhost:5173` for local development) with methods `GET, PUT, POST, OPTIONS` and
headers `Content-Type, Accept`. A simple way is an API Gateway **CORS preflight** or a
Lambda proxy response that returns:

```json
{
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type,Accept",
  "Access-Control-Allow-Methods": "GET,PUT,POST,OPTIONS"
}
```

Restrict the origin to your Amplify URL for the final deployment.

---

## 8. API integration guide (for the backend teammate)

Every network call lives in **`src/api.js`** — no component calls `fetch()` directly.
Set the base URL once:

```bash
# .env (local)  or  Amplify → Environment variables
VITE_API_URL=https://abc123.execute-api.ap-south-1.amazonaws.com/prod
```

- No trailing slash needed (it is stripped automatically).
- Leave empty / unset → **Demo Mode**.
- No credentials or API keys are stored in the frontend.

### 8.1 Generate plan — `POST ${VITE_API_URL}/plan`

Request body:

```json
{
  "userId": "anonymous-user-id",
  "durationHours": 4,
  "phoneBattery": 65,
  "laptopBattery": 40,
  "powerBankMah": 10000,
  "hasInverter": true,
  "appliances": ["geyser", "router", "ac"],
  "priority": "stay_online"
}
```

Expected response:

```json
{
  "actions": [
    {
      "rank": 1,
      "title": "Turn off the geyser",
      "reason": "It consumes substantial electricity and is not needed during the outage.",
      "impact": "High"
    }
  ],
  "estimates": {
    "phoneHoursMin": 7,
    "phoneHoursMax": 9,
    "wifiHoursMin": 4,
    "wifiHoursMax": 6
  },
  "explanation": "Your phone and internet may last longer if you reduce unnecessary power usage."
}
```

Field notes:

| Field | Values sent by the frontend |
| --- | --- |
| `userId` | Anonymous UUID stored in `localStorage` (`bijliGayi.userId`) |
| `durationHours` | `1`, `2`, `4`, `8`; **"Don't know" is sent as `4`** (a reasonable default for the backend) |
| `phoneBattery` | Integer `0–100` (multiple of 5) |
| `laptopBattery` | Integer `0–100`, or **`null`** when the user skips the laptop |
| `powerBankMah` | `0` (None), `5000`, `10000`, `20000` |
| `hasInverter` | Boolean |
| `appliances` | Subset of `geyser`, `fan`, `lights`, `ac`, `fridge`, `tv`, `laptop_charger`, `router`, `water_pump` |
| `priority` | `stay_online`, `save_phone_battery`, `comfort` |

Response handling in `src/api.js`:

- `actions[].impact` is normalised to `High` / `Medium` / `Low` (unknown values fall back
  to `Medium`).
- Actions are rendered in the order returned (the backend owns the ranking).
- Battery values are rendered as ranges; a `wifiHoursMax` of `0.5` or less shows as
  "less than 30 minutes".
- Missing/empty `actions`, invalid JSON or a non-2xx status shows a friendly error with a
  **Try again** button.

### 8.2 Save profile — `PUT ${VITE_API_URL}/profile`

```json
{
  "userId": "anonymous-user-id",
  "appliances": ["geyser", "router"],
  "powerBankMah": 10000,
  "hasInverter": true
}
```

Any 2xx response is treated as success (`204 No Content` is fine). If the request fails,
the profile is still saved in `localStorage` and the UI tells the user it was saved on
this device but not synced online.

### 8.3 Load profile — `GET ${VITE_API_URL}/profile?userId=ANONYMOUS_USER_ID`

Return either the profile object directly or wrapped in `{ "profile": { … } }`:

```json
{
  "appliances": ["geyser", "router"],
  "powerBankMah": 10000,
  "hasInverter": true
}
```

A `404` or an empty object means "nothing saved". On any network/server error the app
falls back to the localStorage copy. Restored values pre-fill the appliance selections,
power bank and inverter, and a small "Welcome back" banner confirms it.

### 8.4 Error handling built into `src/api.js`

| Situation | Behaviour |
| --- | --- |
| `POST /plan` non-2xx | Friendly message + **Try again** |
| `429` | "Too many requests right now…" |
| `404` | "We couldn't find that on the server." |
| Invalid JSON / unexpected shape | "The plan service sent an unexpected response…" |
| Timeout (15 s via `AbortController`) | "That took too long…" |
| Browser offline | "You're offline…" + offline banner |
| Network / CORS failure | "We couldn't reach the plan service…" |
| `PUT /profile` failure | Saved to localStorage instead + amber notice |
| `GET /profile` failure | Falls back to localStorage |

---

## 9. Demo Mode (mock mode)

**Demo Mode is enabled automatically whenever `VITE_API_URL` is empty or missing** (no
`.env` file, or an empty `VITE_API_URL=`). No code changes are needed to switch between
modes — just set or remove the variable.

What Demo Mode does (all inside `src/api.js`, clearly separated from the real fetch
logic):

- **Simulated loading** — ~0.8–1.4 s delay for plans, ~0.5 s for saving, ~0.35 s for
  loading the profile, so the loading states are exercised.
- **Realistic ranked recommendations** — a rule-based scoring pool built from the selected
  appliances and the chosen priority (e.g. geyser/AC/water pump score highest, router
  actions rise for "Stay online", battery-saver actions rise for "Save phone battery").
  The top 6 become ranked actions with High / Medium / Low impact.
- **Range estimates**
  - Phone: `(phone Wh ≈ 16 Wh × battery % + power bank mAh × 3.7 V × 0.62 efficiency) ÷
    ~2.4 W` (≈1.7 W when saving battery), then widened into a min–max range.
  - Wi-Fi: without an inverter → "less than 30 minutes" (router dies with the mains);
    with an inverter → ~260 Wh usable backup divided by the router plus any
    inverter-friendly appliances left on, capped near the expected outage duration.
- **Friendly explanation** — simple English with a light Hinglish touch, mentioning the
  phone range, Wi-Fi range, inverter situation and priority.
- **Local persistence** — `PUT /profile` and `GET /profile` are replaced by
  `localStorage`, so saved setups survive a page refresh.
- **Clear indicator** — a `Demo Mode` badge in the header, a "Demo Mode · no backend
  needed" chip in the hero, and a "Demo Mode · simulated results" chip above results.

`localStorage` keys: `bijliGayi.userId` (anonymous UUID) and `bijliGayi.profile`
(`{ appliances, powerBankMah, hasInverter, updatedAt }`).

To switch to the real backend:

```bash
# .env
VITE_API_URL=https://your-api-id.execute-api.ap-south-1.amazonaws.com/prod
```

Restart `npm run dev` (or redeploy / rebuild) — the header badge changes to **Live API**
and all three endpoints are called with `fetch()`.

---

## 10. Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | Base URL of the AWS Lambda / API Gateway backend. Empty → Demo Mode. |

Copy `.env.example` to `.env` and fill it in. Only variables prefixed with `VITE_` are
exposed to the browser; never put secrets in them. On Amplify, set `VITE_API_URL` under
**App settings → Environment variables** and redeploy, because Vite inlines it at build
time.

---

## 11. Accessibility & performance notes

- Native radios and checkboxes (visually hidden) keep chips, appliance cards and priority
  cards keyboard-operable; focus shows a visible ring on the card.
- Fieldsets and legends group each question; sliders have `aria-valuetext`.
- ARIA live regions announce loading, the finished plan, save status, offline state and
  restored setup; errors use `role="alert"`.
- Skip-to-content link, `prefers-reduced-motion` handling, colour contrast checked with
  Lighthouse (Accessibility 100, Best Practices 100).
- System font stack, emoji + inline SVG icons, no external requests, ~59 KB gzipped JS.

---

## 12. Team & credits

- **App:** Bijli Gayi — "Power gone? Here's what to switch off first."
- **Team:** Team Innovex
- **Event:** AWS Winter Hacks 2026
- **Frontend:** React + Vite + Tailwind CSS (JavaScript), built to connect to the team's
  AWS Lambda backend and deploy on AWS Amplify Hosting.

---

## 13. AI Tools Used

**OpenCode with DeepSeek:**
Used for frontend scaffolding, UI design, React components, Tailwind styling, JavaScript
logic, mock responses, API integration structure, and documentation.
