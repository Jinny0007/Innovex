/**
 * api.js
 * ---------------------------------------------------------------------------
 * The ONLY place in the frontend that talks to the backend.
 *
 * Real mode  : VITE_API_URL is set -> fetch() against the AWS Lambda API.
 * Demo mode  : VITE_API_URL is empty -> realistic mock plans + localStorage.
 *
 * Endpoints (real mode):
 *   POST ${VITE_API_URL}/plan
 *   PUT  ${VITE_API_URL}/profile
 *   GET  ${VITE_API_URL}/profile?userId=...
 *
 * No credentials, API keys or AWS SDK live here. Only the public base URL.
 */

import { getLocalProfile, saveLocalProfile } from './utils/storage.js';

const RAW_BASE_URL = import.meta.env.VITE_API_URL ?? '';

/** Backend base URL with any trailing slashes removed. */
export const API_URL = String(RAW_BASE_URL).trim().replace(/\/+$/, '');

/** True when no backend is configured: results are simulated locally. */
export const isMockMode = API_URL.length === 0;

const REQUEST_TIMEOUT_MS = 15000;
const PRIORITIES = ['stay_online', 'save_phone_battery', 'comfort'];
const POWER_BANK_OPTIONS = [0, 5000, 10000, 20000];

/** Error type with a user-friendly message and a "retryable" hint. */
export class ApiError extends Error {
  constructor(message, { status = 0, retryable = true } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.retryable = retryable;
  }
}

/* ========================================================================== */
/* Shared helpers                                                             */
/* ========================================================================== */

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.min(max, Math.max(min, Math.round(number)));
}

function uniqueStrings(list) {
  if (!Array.isArray(list)) return [];
  return [...new Set(list.filter((item) => typeof item === 'string' && item.length > 0))];
}

/* ========================================================================== */
/* REAL API (fetch)                                                           */
/* ========================================================================== */

async function request(path, { method = 'GET', body } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });

    if (!response.ok) {
      if (response.status === 404) {
        throw new ApiError("We couldn't find that on the server.", { status: 404, retryable: false });
      }
      if (response.status === 429) {
        throw new ApiError('Too many requests right now. Give it a few seconds and try again.', {
          status: 429,
        });
      }
      throw new ApiError('The plan service is having a moment. Please try again in a little while.', {
        status: response.status,
      });
    }

    if (response.status === 204) return null;

    try {
      return await response.json();
    } catch {
      throw new ApiError('The plan service sent an unexpected response. Please try again.');
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;

    if (error && error.name === 'AbortError') {
      throw new ApiError('That took too long. Check your connection and try again.');
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new ApiError(
        "You're offline. Reconnect and try again — your saved setup is safe on this device."
      );
    }

    throw new ApiError("We couldn't reach the plan service. Check your internet connection and try again.");
  } finally {
    clearTimeout(timer);
  }
}

/** Shape user input into the exact request body the backend expects. */
function sanitisePlanInput(input = {}) {
  const hasLaptopBattery =
    input.laptopBattery !== null && input.laptopBattery !== undefined && input.laptopBattery !== '';
  const powerBank = Number(input.powerBankMah);

  return {
    userId: String(input.userId || 'anonymous-user-id'),
    durationHours: clampNumber(input.durationHours, 1, 24, 4),
    phoneBattery: clampNumber(input.phoneBattery, 0, 100, 50),
    laptopBattery: hasLaptopBattery ? clampNumber(input.laptopBattery, 0, 100, 50) : null,
    powerBankMah: POWER_BANK_OPTIONS.includes(powerBank) ? powerBank : 0,
    hasInverter: Boolean(input.hasInverter),
    appliances: uniqueStrings(input.appliances),
    priority: PRIORITIES.includes(input.priority) ? input.priority : 'stay_online',
  };
}

function normaliseImpact(rawImpact, fallback = 'Medium') {
  const value = String(rawImpact || '').trim().toLowerCase();
  if (value === 'high') return 'High';
  if (value === 'medium') return 'Medium';
  if (value === 'low') return 'Low';
  return fallback;
}

/** Validate and shape the /plan response so the UI can render it safely. */
function normalisePlan(data) {
  if (!data || typeof data !== 'object') {
    throw new ApiError('The plan service sent an unexpected response. Please try again.');
  }

  const rawActions = Array.isArray(data.actions) ? data.actions : [];
  if (rawActions.length === 0) {
    throw new ApiError('We could not build a plan from that response. Please try again.');
  }

  const estimates = data.estimates && typeof data.estimates === 'object' ? data.estimates : {};
  const toNumber = (value, fallback) => {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : fallback;
  };

  const actions = rawActions.map((action, index) => ({
    rank: clampNumber(action?.rank, 1, 999, index + 1),
    title: String(action?.title || 'Untitled action'),
    reason: String(action?.reason || ''),
    impact: normaliseImpact(action?.impact),
  }));

  return {
    actions,
    estimates: {
      phoneHoursMin: toNumber(estimates.phoneHoursMin, 1),
      phoneHoursMax: toNumber(estimates.phoneHoursMax, 2),
      wifiHoursMin: toNumber(estimates.wifiHoursMin, 0),
      wifiHoursMax: toNumber(estimates.wifiHoursMax, 1),
    },
    explanation:
      typeof data.explanation === 'string' && data.explanation.trim()
        ? data.explanation
        : 'Follow the actions above in order — they are ranked to make your battery and backup last as long as possible.',
  };
}

/** Shape a profile returned by GET /profile. Returns null when nothing is saved. */
function normaliseProfile(data) {
  if (!data || typeof data !== 'object') return null;
  const source = data.profile && typeof data.profile === 'object' ? data.profile : data;
  const hasKnownField =
    Array.isArray(source.appliances) ||
    Object.prototype.hasOwnProperty.call(source, 'powerBankMah') ||
    Object.prototype.hasOwnProperty.call(source, 'hasInverter');
  if (!hasKnownField) return null;

  return {
    appliances: uniqueStrings(source.appliances),
    powerBankMah: clampNumber(source.powerBankMah, 0, 50000, 0),
    hasInverter: Boolean(source.hasInverter),
    updatedAt: typeof source.updatedAt === 'string' ? source.updatedAt : null,
  };
}

/* ========================================================================== */
/* DEMO MODE (mock data + localStorage)                                       */
/* ========================================================================== */

const PRIORITY_TEXT = {
  stay_online: 'staying online',
  save_phone_battery: 'saving your phone battery',
  comfort: 'keeping the home comfortable',
};

/**
 * Phone estimate: a typical phone battery is ~16 Wh, a power bank delivers
 * roughly 62% of its rated capacity after conversion losses. Output is always
 * a range, rounded to whole hours.
 */
function estimatePhoneHours({ phoneBattery, powerBankMah, priority }) {
  const phoneWh = (16 * phoneBattery) / 100;
  const bankWh = (powerBankMah * 3.7 * 0.62) / 1000;
  const totalWh = phoneWh + bankWh;

  if (totalWh < 1.5) return { min: 0, max: 0.5 };

  const drainWatts = priority === 'save_phone_battery' ? 1.7 : 2.4;
  const hours = totalWh / drainWatts;
  const min = Math.max(0.5, Math.round(hours * 0.8));
  const max = Math.max(min + 1, Math.round(hours * 1.15));
  return { min, max };
}

/**
 * Wi-Fi estimate: without an inverter the router dies with the mains.
 * With an inverter, a small home UPS (~260 Wh usable) runs the router plus
 * whatever inverter-friendly appliances are switched on.
 */
function estimateWifiHours({ hasInverter, appliances, durationHours }) {
  if (!hasInverter) return { min: 0, max: 0.5 };

  const has = (id) => appliances.includes(id);
  const safeLoad =
    9 +
    (has('fan') ? 70 : 0) +
    (has('lights') ? 30 : 0) +
    (has('tv') ? 70 : 0) +
    (has('laptop_charger') ? 45 : 0);

  const rawHours = 260 / safeLoad;
  const cap = durationHours > 0 ? durationHours : 8;
  const hours = Math.min(rawHours, cap * 1.05);
  const min = Math.max(0.5, Math.round(hours * 0.75));
  const max = Math.max(min + 1, Math.round(hours * 1.05));
  return { min, max };
}

/** Rule-based ranked recommendations, scored and sorted like a mini expert system. */
function buildMockActions(input) {
  const { appliances, priority, hasInverter, laptopBattery, phoneBattery, powerBankMah } = input;
  const has = (id) => appliances.includes(id);
  const pool = [];
  const add = (title, reason, impact, score) => {
    if (!pool.some((item) => item.title === title)) pool.push({ title, reason, impact, score });
  };

  // Appliance-specific actions
  if (has('geyser')) {
    add(
      'Turn off the geyser',
      'A geyser pulls 2,000 W or more. It is the single fastest way to drain an inverter or trip a backup circuit.',
      'High',
      100
    );
  }
  if (has('ac')) {
    add(
      'Switch off the AC, or set it to 26°C',
      'An AC uses over 1,000 W and can flatten a home inverter in minutes. Fans and open windows are far cheaper.',
      'High',
      98
    );
  }
  if (has('water_pump')) {
    add(
      'Pause the water pump until power returns',
      'Pump motors draw a heavy surge current, which is risky for an inverter and wastes backup charge.',
      'High',
      92
    );
  }
  if (has('fridge')) {
    add(
      'Keep the fridge door closed',
      'Every time you open it, cold air escapes and the fridge works harder. Open it once or twice, not every ten minutes.',
      'Medium',
      78
    );
  }
  if (has('router')) {
    if (priority === 'stay_online') {
      add(
        'Move the router to the inverter or power bank',
        'A router needs only about 10 W. Keeping it alive is cheap and keeps your internet going.',
        'High',
        90
      );
    } else {
      add(
        'Move the router to the inverter or power bank',
        'A router needs only about 10 W — the cheapest way to keep Wi-Fi alive during the outage.',
        hasInverter ? 'Medium' : 'High',
        70
      );
    }
  }
  if (has('laptop_charger')) {
    if (laptopBattery !== null && laptopBattery !== undefined && laptopBattery >= 80) {
      add(
        'Unplug the laptop charger',
        'The laptop is already above 80%. Every watt saved here is a watt your phone or router may need later.',
        'High',
        80
      );
    } else {
      add(
        'Charge the laptop only up to 80%',
        'Stopping at 80% is better for the battery and leaves more backup power for essentials.',
        'Low',
        48
      );
    }
  }
  if (has('fan')) {
    add(
      'Run just one fan on low speed',
      'One fan uses far less power than two or three running together, and keeps the room comfortable enough.',
      'Medium',
      64
    );
  }
  if (has('lights')) {
    add(
      'Use one LED light per room',
      'Switch off lights in empty rooms and rely on a single LED per person. It adds up quickly over a long outage.',
      'Medium',
      60
    );
  }
  if (has('tv')) {
    add(
      'Keep the TV switched off',
      'A TV is not essential during an outage. Use the phone for updates and save the backup for what matters.',
      'Low',
      46
    );
  }

  // Priority-driven actions
  if (priority === 'save_phone_battery' || phoneBattery <= 30) {
    add(
      'Turn on battery saver and drop screen brightness',
      'Battery saver plus a dim screen can stretch your phone by 30–50% on a single charge.',
      'High',
      95
    );
    add(
      'Avoid hotspot, gaming and video calls',
      'These three drain a phone faster than anything else. Stick to messages and calls until power returns.',
      'High',
      84
    );
  }

  if (priority === 'stay_online') {
    add(
      'Keep the power bank reserved for your phone',
      'Charging a laptop from a power bank wastes most of its capacity. Save it for your phone and router.',
      'High',
      86
    );
    if (has('router') && !hasInverter) {
      add(
        'Download what you need before the router goes off',
        'Without an inverter the Wi-Fi stops with the mains. Save maps, notes and entertainment while you still can.',
        'Medium',
        82
      );
    }
    if (!has('router')) {
      add(
        'Use mobile data instead of Wi-Fi',
        'With no router to keep alive, your phone hotspot is enough for messages. Turn it off when you are not using it.',
        'Medium',
        66
      );
    }
  }

  if (priority === 'comfort') {
    add(
      'Make one room your power-cut room',
      'One fan, one light and the door closed uses far less backup power than cooling the whole house.',
      'High',
      88
    );
    add(
      'Keep a charged power bank and a torch handy',
      'A small emergency kit means no scrambling for light or charge when the backup runs out.',
      'Medium',
      68
    );
  }

  if (powerBankMah === 0 && priority !== 'save_phone_battery') {
    add(
      'Turn on battery saver on your phone',
      'With no power bank, your phone battery is all you have. Battery saver makes it last noticeably longer.',
      'High',
      83
    );
  }

  // Universal easy wins
  add(
    'Unplug chargers that are not charging anything',
    'Idle chargers and adapters quietly draw power. Unplugging them is a free win.',
    'Low',
    42
  );
  add(
    'Switch off anything you are not using right now',
    'Walk through the house once and switch off every idle appliance. Small savings add up over a long outage.',
    'Medium',
    52
  );
  add(
    'Keep doors and windows closed',
    'Trapping cool air inside means the fan and fridge have to work less while running on backup.',
    'Low',
    40
  );

  const sorted = [...pool].sort((a, b) => b.score - a.score).slice(0, 6);

  return sorted.map((action, index) => ({
    rank: index + 1,
    title: action.title,
    reason: action.reason,
    impact: action.impact,
  }));
}

function buildMockExplanation(input, phoneEstimate, wifiEstimate) {
  const { phoneBattery, powerBankMah, hasInverter, priority, appliances } = input;
  const bankText =
    powerBankMah > 0
      ? `a ${powerBankMah.toLocaleString('en-IN')} mAh power bank`
      : 'no power bank';

  const phoneLine =
    phoneEstimate.max <= 0.5
      ? 'Your phone is almost out of charge, so every minute on screen counts.'
      : `With ${phoneBattery}% phone battery and ${bankText}, your phone should manage roughly ${phoneEstimate.min}–${phoneEstimate.max} hours if you follow the steps above.`;

  const wifiLine =
    hasInverter && wifiEstimate.max > 0.5
      ? ` Your router should hold for about ${wifiEstimate.min}–${wifiEstimate.max} hours on backup.`
      : '';

  const inverterLine = hasInverter
    ? 'Your inverter is your best friend right now — keep it for the router, a fan and one light, not for the geyser or AC.'
    : 'Without an inverter, the Wi-Fi will stop when the power does, so download anything you need now.';

  const fridgeNote = appliances.includes('fridge')
    ? ' And resist opening the fridge — it stays cold for hours if the door stays shut.'
    : '';

  return `Bijli gayi? No tension. This plan focuses on ${PRIORITY_TEXT[priority]}. ${phoneLine}${wifiLine} ${inverterLine}${fridgeNote} Chalo, ek-ek step karte hain — start from the top of the list.`;
}

function buildMockPlan(input) {
  const phoneEstimate = estimatePhoneHours(input);
  const wifiEstimate = estimateWifiHours(input);
  const actions = buildMockActions(input);
  const estimates = {
    phoneHoursMin: phoneEstimate.min,
    phoneHoursMax: phoneEstimate.max,
    wifiHoursMin: wifiEstimate.min,
    wifiHoursMax: wifiEstimate.max,
  };

  return {
    actions,
    estimates,
    explanation: buildMockExplanation(input, phoneEstimate, wifiEstimate),
  };
}

/* ========================================================================== */
/* PUBLIC API                                                                 */
/* ========================================================================== */

/**
 * POST /plan — generate the power-cut plan.
 * Demo mode: simulates a short network delay and builds the plan locally.
 */
export async function generatePlan(input) {
  const payload = sanitisePlanInput(input);

  if (isMockMode) {
    await wait(800 + Math.random() * 600);
    return buildMockPlan(payload);
  }

  // Match the Python Lambda request format
  const backendPayload = {
    action: "plan",
    home_id: payload.userId,
    cut_hours: payload.durationHours,
    phone_battery: payload.phoneBattery,
    appliances: payload.appliances,
  };

  // Lambda uses one endpoint, not /plan
  const data = await request("", {
    method: "POST",
    body: backendPayload,
  });

  return normalisePlan(data);
}
 

  const data = await request('/plan', { method: 'POST', body: payload });
  return normalisePlan(data);
}

/**
 * PUT /profile — save the home setup for this anonymous user.
 * Demo mode: saves to localStorage.
 * Real mode : saves to the API, with localStorage as an automatic fallback.
 *
 * Returns { mode: 'remote' | 'local', message }.
 */
export async function saveProfile(userId, profile) {
  const clean = {
    appliances: uniqueStrings(profile?.appliances),
    powerBankMah: POWER_BANK_OPTIONS.includes(Number(profile?.powerBankMah))
      ? Number(profile?.powerBankMah)
      : 0,
    hasInverter: Boolean(profile?.hasInverter),
  };

  if (isMockMode) {
    await wait(500);
    saveLocalProfile(clean);
    return {
      mode: 'local',
      message: 'Saved on this device. Demo Mode keeps your setup in this browser.',
    };
  }

  try {
    await request('/profile', {
      method: 'PUT',
      body: { userId: String(userId || 'anonymous-user-id'), ...clean },
    });
    saveLocalProfile(clean);
    return { mode: 'remote', message: 'Saved! Your home setup will load automatically next time.' };
  } catch {
    saveLocalProfile(clean);
    return {
      mode: 'local',
      message: 'Saved on this device. We could not sync it online right now — it will still load next time.',
    };
  }
}

/**
 * GET /profile?userId=... — load the saved home setup.
 * Demo mode: reads localStorage.
 * Real mode : reads the API, falling back to localStorage if it is unreachable.
 *
 * Returns { profile: object | null, source: 'remote' | 'local' | 'none' }.
 */
export async function loadProfile(userId) {
  if (isMockMode) {
    await wait(350);
    const local = getLocalProfile();
    return { profile: local, source: local ? 'local' : 'none' };
  }

  try {
    const data = await request(`/profile?userId=${encodeURIComponent(String(userId || 'anonymous-user-id'))}`);
    const profile = normaliseProfile(data);
    if (profile) saveLocalProfile(profile);
    if (profile) return { profile, source: 'remote' };
    const local = getLocalProfile();
    return { profile: local, source: local ? 'local' : 'none' };
  } catch {
    const local = getLocalProfile();
    return { profile: local, source: local ? 'local' : 'none' };
  }
}
