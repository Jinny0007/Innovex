/**
 * storage.js
 * Tiny, defensive localStorage wrapper.
 *
 * Everything here is optional: if the browser blocks localStorage
 * (private mode, storage full, etc.) the app keeps working without it.
 */

const KEYS = {
  userId: 'bijliGayi.userId',
  profile: 'bijliGayi.profile',
};

function detectStorage() {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    const probe = '__bijli_gayi_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return true;
  } catch {
    return false;
  }
}

const storageAvailable = detectStorage();

/** Read and parse a JSON value. Returns `fallback` on any problem. */
export function readJSON(key, fallback = null) {
  if (!storageAvailable) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/** Write a JSON value. Returns true when the write succeeded. */
export function writeJSON(key, value) {
  if (!storageAvailable) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/** RFC-4122-style v4 UUID fallback for browsers without crypto.randomUUID. */
function fallbackUuid() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const random = (Math.random() * 16) | 0;
    const digit = char === 'x' ? random : (random & 0x3) | 0x8;
    return digit.toString(16);
  });
}

/**
 * Anonymous user ID.
 * Generated once with crypto.randomUUID(), stored in localStorage and
 * reused on every visit. No login, no signup, no personal data.
 */
export function getUserId() {
  if (!storageAvailable) return 'anonymous-user-id';
  try {
    const existing = window.localStorage.getItem(KEYS.userId);
    if (existing) return existing;

    const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
    const id =
      cryptoObj && typeof cryptoObj.randomUUID === 'function'
        ? cryptoObj.randomUUID()
        : fallbackUuid();

    window.localStorage.setItem(KEYS.userId, id);
    return id;
  } catch {
    return 'anonymous-user-id';
  }
}

/** Shape a profile coming from localStorage so components can trust it. */
function normaliseLocalProfile(profile) {
  if (!profile || typeof profile !== 'object') return null;
  const powerBankMah = Number(profile.powerBankMah);
  return {
    appliances: Array.isArray(profile.appliances)
      ? profile.appliances.filter((item) => typeof item === 'string')
      : [],
    powerBankMah: Number.isFinite(powerBankMah) ? powerBankMah : 0,
    hasInverter: Boolean(profile.hasInverter),
    updatedAt: typeof profile.updatedAt === 'string' ? profile.updatedAt : null,
  };
}

/** Read the home setup cached on this device (used as offline fallback). */
export function getLocalProfile() {
  return normaliseLocalProfile(readJSON(KEYS.profile, null));
}

/** Cache the home setup on this device. */
export function saveLocalProfile(profile) {
  return writeJSON(KEYS.profile, {
    appliances: Array.isArray(profile.appliances) ? profile.appliances : [],
    powerBankMah: Number(profile.powerBankMah) || 0,
    hasInverter: Boolean(profile.hasInverter),
    updatedAt: new Date().toISOString(),
  });
}

export { KEYS as STORAGE_KEYS };
