# ⚡ Bijli Gayi

> **Power gone? Here's what to switch off first.**
> _"Bijli gayi? Chalo, power-cut survival plan banate hain."_

**Team Innovex** · **AWS Winter Hacks 2026**

Bijli Gayi is a mobile-first web app that helps Indian households, families and hostel students make smarter decisions during a power cut: what to switch off first, what to protect, and how long their phone and Wi-Fi might last.

No login, no signup, no personal information. The app creates an anonymous ID on first visit and stores it in `localStorage`.

---

## Table of Contents

1. [Overview](#overview)
2. [Features](#features)
3. [Architecture & Tech Stack](#architecture--tech-stack)
4. [Repository Structure](#repository-structure)
5. [Quick Start](#quick-start)
6. [Frontend](#frontend)
7. [Backend](#backend)
8. [API Reference](#api-reference)
9. [Demo Mode](#demo-mode)
10. [Configuration](#configuration)
11. [Accessibility & Performance](#accessibility--performance)
12. [Security Notes](#security-notes)
13. [Team & Credits](#team--credits)

---

## Overview

During a power cut, most of us guess: _Should I switch off the geyser first? Will the Wi-Fi survive? Should the power bank go to the phone or the router?_ Bijli Gayi turns those guesses into a clear, ranked plan.

- Prioritise appliances during an outage.
- Protect phone battery and keep important devices running.
- Estimate how long the phone and Wi-Fi may last, always as a **range**, never a promise.
- Check electricity meter usage and free units left (no AI needed).

---

## Features

**Frontend**

- Dark, mobile-first UI with large touch targets (44px+) and visible focus states.
- Header with a `Demo Mode` / `Live API` badge and an online/offline indicator.
- **Your Situation** form: outage duration, phone battery, optional laptop battery, power bank, inverter/UPS.
- **Appliance selection**: 9 cards (Geyser, Fan, Lights, AC, Fridge, TV, Laptop charger, Wi-Fi router, Water pump).
- **Priority selection**: Stay online / Save phone battery / Keep home comfortable.
- **Results dashboard**: ranked action cards with High / Medium / Low impact badges, phone and Wi-Fi estimate ranges, and a friendly "Why this plan" explanation.
- **Save My Home Setup** with automatic `localStorage` fallback; saved setups pre-fill the form on return.
- Friendly error handling: validation, timeout, offline, and a **Try again** button.
- Fully usable in **Demo Mode** without any backend.

**Backend**

- Single AWS Lambda endpoint (Lambda Function URL) with two actions:
  - `plan`: sends the power-cut situation to the **Google Gemini API** and returns what to switch off, how long the phone may last, and practical tips.
  - `meter`: plain Python meter math showing units used and free units left.
- Safe fallback plan if the model's response can't be parsed or the Gemini call fails.
- Plans saved to DynamoDB (`Homes` table, keyed by `home_id`), best-effort, never crashes the app.
- Input validation with clear `400` errors; CORS enabled.

---

## Architecture & Tech Stack

```text
 ┌──────────────────────┐        HTTPS         ┌─────────────────────────┐
 │  React + Vite app    │ ───────────────────► │  AWS Lambda (Python)    │
 │  (AWS Amplify)       │ ◄─────────────────── │  Function URL           │
 └──────────────────────┘                      └───────────┬─────────────┘
                                                           │
                                         ┌─────────────────┴───────────────┐
                                         ▼                                 ▼
                                  Google Gemini API                 DynamoDB (Homes)
```

| Layer | Choice |
| --- | --- |
| UI | React 18 (JavaScript / JSX) |
| Build tool | Vite 5 |
| Styling | Tailwind CSS 3 |
| Frontend hosting | AWS Amplify Hosting |
| Backend runtime | Python 3.12 on AWS Lambda |
| Infrastructure | AWS SAM |
| AI | Google Gemini API (model configurable via `GEMINI_MODEL`) |
| Database | Amazon DynamoDB (`Homes`) |
| Region | `ap-south-1` (Mumbai) |

---

## Repository Structure

```text
.
├── backend/
│   ├── lambda_function.py   # Handler: routing, CORS, validation, Gemini call, DynamoDB save
│   ├── prompts.py           # System prompt + user prompt builder
│   ├── meter.py             # Meter calculation logic
│   ├── local_test.py        # Local test runner (mocks Gemini + DynamoDB)
│   ├── requirements.txt     # Python dependencies
│   ├── template.yaml        # SAM template (Lambda + Function URL + DynamoDB)
│   └── README.md
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── .env.example
│   ├── public/
│   │   └── robots.txt
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── index.css
│       ├── api.js            # ALL API calls + Demo Mode logic
│       ├── utils/storage.js  # localStorage helpers + anonymous user ID
│       └── components/       # Header, SituationForm, ApplianceToggle,
│                             # PrioritySelect, PlanResult, EstimateCard, SaveSetup
└── README.md
```

---

## Quick Start

Run the frontend in Demo Mode (no backend, no API key needed):

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>.

Test the backend locally (mocked, no AWS credentials or Gemini key needed):

```bash
cd backend
python local_test.py
```

---

## Frontend

**Prerequisites:** Node.js 18+ (20 LTS recommended) and npm.

```bash
cd frontend
npm install
npm run dev       # dev server (also exposed on your LAN for phone testing)
npm run build     # production build into dist/
npm run preview   # serve the production build at http://localhost:4173
```

With no `.env` file the app starts in **Demo Mode** automatically.

### Run in GitHub Codespaces

1. Repository → **Code** → **Codespaces** → **Create codespace on main**.
2. In the terminal:

   ```bash
   cd frontend
   npm install
   npm run dev
   ```

3. Open the forwarded port `5173` from the **Ports** panel.

### Deploy to AWS Amplify Hosting

**Option A: Git-based continuous deployment (recommended)**

1. Push the repo to GitHub.
2. AWS Console → **Amplify → Create new app → Host your web app**, then connect the repo and branch.
3. Use this build spec:

   ```yaml
   version: 1
   frontend:
     phases:
       preBuild:
         commands:
           - cd frontend
           - npm ci
       build:
         commands:
           - npm run build
     artifacts:
       baseDirectory: frontend/dist
       files:
         - '**/*'
     cache:
       paths:
         - frontend/node_modules/**/*
   ```

4. Optionally add `VITE_API_URL` under **App settings → Environment variables**. Vite inlines it at **build time**, so trigger a new build after changing it.
5. Save and deploy. No SPA rewrite rule is needed (no client-side router).

**Option B: Manual deploy**

```bash
npm run build
```

In Amplify choose **Deploy without Git provider** and upload the `dist/` folder.

---

## Backend

**Prerequisites:** Python 3.12+; for deployment, AWS SAM CLI and configured AWS credentials; for real AI calls, a **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey).

The Gemini key is never hard-coded. It is read from the `GEMINI_API_KEY` environment variable (set on the Lambda at deploy time, or in your shell for local runs). AWS credentials are only needed for DynamoDB and deployment.

### Run locally

```bash
cd backend
python local_test.py
```

You should see sample plan and meter responses, and a SUMMARY with all tests passing.

Try the meter logic directly:

```bash
python -c "from meter import check_meter; print(check_meter(1200, 1290, 125))"
```

### Deploy to AWS (SAM)

```bash
cd backend
sam build
sam deploy --guided --region ap-south-1
```

Suggested answers for `--guided`:

- **Stack Name:** `bijli-gayi-backend`
- **Region:** `ap-south-1`
- **Parameter GeminiApiKey:** paste your Gemini API key
- **Parameter GeminiModel:** keep the default
- **Confirm changes before deploy:** Y
- **Allow SAM CLI IAM role creation:** Y
- **Save arguments to samconfig.toml:** **N** (so your API key is not written to disk or committed)

SAM prints a `FunctionUrl` output. That is your endpoint. Later deploys:

```bash
sam build && sam deploy
```

---

## API Reference

### Backend (Lambda Function URL)

The endpoint accepts `POST` requests with a JSON body. The `action` field selects the operation.

#### `plan` (AI power-cut plan)

```bash
curl -X POST "<FUNCTION_URL>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "plan",
    "home_id": "demo",
    "cut_hours": 4,
    "phone_battery": 30,
    "appliances": ["geyser", "router", "fan"]
  }'
```

Response `200`:

```json
{
  "plan": [
    "Turn off the geyser first - it uses the most power.",
    "Keep the router on only if you need internet for work or calls.",
    "Use one fan in the room you are in."
  ],
  "phone_lasts_hours": 6,
  "tips": [
    "Turn on battery saver and lower screen brightness.",
    "Keep a torch handy."
  ]
}
```

The model is prompted to return JSON only. If parsing fails, the Lambda returns a safe fallback plan so the app never breaks.

#### `meter` (no AI)

```bash
curl -X POST "<FUNCTION_URL>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "meter",
    "previous_reading": 1200,
    "current_reading": 1290,
    "free_units": 125
  }'
```

Response `200`:

```json
{
  "units_used": 90,
  "free_units_left": 35,
  "over_limit": false,
  "message": "You used 90 units. You still have 35 free units left. You are within your free limit."
}
```

#### Errors

Bad or missing input returns HTTP `400`:

```json
{ "error": "Missing required field: 'cut_hours'." }
```

Unknown action:

```json
{ "error": "Unknown or missing 'action'. Use 'plan' or 'meter'.", "allowed_actions": ["plan", "meter"] }
```

### Frontend API contract

Every network call lives in `frontend/src/api.js`; no component calls `fetch()` directly. Set the base URL with `VITE_API_URL` (trailing slash is stripped).

#### `POST ${VITE_API_URL}/plan`

Request:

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

| Field | Values sent by the frontend |
| --- | --- |
| `userId` | Anonymous UUID (`bijliGayi.userId` in `localStorage`) |
| `durationHours` | `1`, `2`, `4`, `8`; "Don't know" is sent as `4` |
| `phoneBattery` | Integer `0–100` (multiple of 5) |
| `laptopBattery` | Integer `0–100`, or `null` if skipped |
| `powerBankMah` | `0`, `5000`, `10000`, `20000` |
| `hasInverter` | Boolean |
| `appliances` | Subset of `geyser`, `fan`, `lights`, `ac`, `fridge`, `tv`, `laptop_charger`, `router`, `water_pump` |
| `priority` | `stay_online`, `save_phone_battery`, `comfort` |

Response handling: `impact` is normalised to `High` / `Medium` / `Low` (unknown becomes `Medium`); actions render in the order returned; battery values show as ranges; a `wifiHoursMax` of `0.5` or less shows as "less than 30 minutes".

#### `PUT ${VITE_API_URL}/profile`

```json
{
  "userId": "anonymous-user-id",
  "appliances": ["geyser", "router"],
  "powerBankMah": 10000,
  "hasInverter": true
}
```

Any 2xx is success. On failure the profile is still saved in `localStorage` and the user is told it was saved on this device only.

#### `GET ${VITE_API_URL}/profile?userId=ANONYMOUS_USER_ID`

Return the profile directly or wrapped as `{ "profile": { … } }`. A `404` or empty object means nothing saved; on any error the app falls back to `localStorage`.

#### Frontend error handling

| Situation | Behaviour |
| --- | --- |
| `POST /plan` non-2xx | Friendly message + **Try again** |
| `429` | "Too many requests right now…" |
| `404` | "We couldn't find that on the server." |
| Invalid JSON / unexpected shape | "The plan service sent an unexpected response…" |
| Timeout (15 s) | "That took too long…" |
| Browser offline | "You're offline…" + offline banner |
| Network / CORS failure | "We couldn't reach the plan service…" |
| `PUT /profile` failure | Saved to `localStorage` + amber notice |
| `GET /profile` failure | Falls back to `localStorage` |

### CORS

The backend returns `Access-Control-Allow-Origin: *` so the browser frontend can call it directly. For production, restrict this to your Amplify domain, allowing methods `GET, PUT, POST, OPTIONS` and headers `Content-Type, Accept`.

> **Integration note:** the backend currently exposes a single `action`-based endpoint (`plan`, `meter`) with its own request/response shape, while the frontend expects `POST /plan`, `PUT /profile`, and `GET /profile` with the shapes above. Until these are aligned, run the frontend in Demo Mode.

---

## Demo Mode

Demo Mode turns on automatically whenever `VITE_API_URL` is empty or missing. No code changes are needed to switch modes.

- **Simulated loading:** ~0.8–1.4 s for plans, ~0.5 s for saving, ~0.35 s for loading a profile.
- **Realistic ranked recommendations:** a rule-based scoring pool built from the selected appliances and priority; the top 6 become ranked actions.
- **Range estimates:**
  - Phone: `(16 Wh × battery % + power bank mAh × 3.7 V × 0.62) ÷ ~2.4 W` (≈1.7 W when saving battery), widened into a min–max range.
  - Wi-Fi: without an inverter, "less than 30 minutes"; with an inverter, ~260 Wh usable backup divided by router plus other inverter-friendly appliances, capped near the expected outage duration.
- **Friendly explanation:** simple English with a light Hinglish touch.
- **Local persistence:** profile endpoints are replaced by `localStorage`.
- **Clear indicators:** a `Demo Mode` header badge and chips in the hero and results.

`localStorage` keys: `bijliGayi.userId` and `bijliGayi.profile` (`{ appliances, powerBankMah, hasInverter, updatedAt }`).

To switch to the real backend:

```bash
# frontend/.env
VITE_API_URL=https://your-api-id.execute-api.ap-south-1.amazonaws.com/prod
```

Restart `npm run dev` (or rebuild); the header badge changes to **Live API**.

---

## Configuration

**Frontend**

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | No | Base URL of the backend. Empty means Demo Mode. |

Copy `.env.example` to `.env`. Only `VITE_`-prefixed variables reach the browser; never put secrets in them.

**Backend (Lambda environment)**

| Variable | Default | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | none (required) | Google Gemini API key used for `plan` |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model used for plans |
| `TABLE_NAME` | `Homes` | DynamoDB table name |
| `AWS_REGION` | `ap-south-1` (fallback) | AWS region (set automatically by Lambda) |

---

## Accessibility & Performance

- Native radios and checkboxes (visually hidden) keep chips and cards keyboard-operable, with a visible focus ring.
- Fieldsets and legends group each question; sliders have `aria-valuetext`.
- ARIA live regions announce loading, results, save status and offline state; errors use `role="alert"`.
- Skip-to-content link and `prefers-reduced-motion` support.
- Lighthouse: Accessibility 100, Best Practices 100.
- System font stack, emoji and inline SVG icons, no external requests, ~59 KB gzipped JS.

---

## Security Notes

- **Never commit your Gemini API key.** Keep it in Lambda environment variables (or AWS Secrets Manager / SSM Parameter Store), and add `.env` and `samconfig.toml` to `.gitignore`.
- The frontend never sees the Gemini key; all AI calls go through the Lambda.
- The Function URL uses `AuthType: NONE` for easy demo use. **For production, add authentication** and rate limiting so nobody can burn your Gemini quota, and restrict CORS to your frontend domain.
- DynamoDB saves are wrapped in `try/except` so a database issue never breaks the plan response.

---

## Team & Credits

- **App:** Bijli Gayi, "Power gone? Here's what to switch off first."
- **Team:** Team Innovex
- **Event:** AWS Winter Hacks 2026

**AI tools used:** OpenCode with DeepSeek for frontend scaffolding, UI design, React components, Tailwind styling, JavaScript logic, mock responses, API integration structure, and documentation. Google Gemini powers the in-app power-cut plans.
