/**
 * SaveSetup — saves appliances + power bank + inverter for this anonymous user.
 * The backend call lives in api.js; localStorage is the automatic fallback.
 */

import { useState } from 'react';
import { saveProfile } from '../api.js';

const STATUS_STYLES = {
  success: 'border-teal/25 bg-teal/[0.07] text-teal-100',
  info: 'border-amber-400/25 bg-amber-500/10 text-amber-100',
  error: 'border-rose-400/25 bg-rose-500/10 text-rose-100',
};

const STATUS_ICONS = {
  success: '✅',
  info: '💾',
  error: '⚠️',
};

export default function SaveSetup({ userId, form }) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const shortId = typeof userId === 'string' && userId.length > 12 ? `${userId.slice(0, 8)}…` : userId;

  async function handleSave() {
    if (saving) return;

    if (form.appliances.length === 0) {
      setStatus({
        type: 'error',
        message: 'Pick at least one appliance above, then save your setup.',
      });
      return;
    }

    setSaving(true);
    setStatus(null);

    try {
      const result = await saveProfile(userId, {
        appliances: form.appliances,
        powerBankMah: form.powerBankMah,
        hasInverter: form.hasInverter,
      });
      setStatus({
        type: result.mode === 'remote' ? 'success' : 'info',
        message: result.message,
      });
    } catch (error) {
      setStatus({
        type: 'error',
        message: error?.message || 'Could not save your setup. Please try again.',
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card" aria-labelledby="save-heading">
      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric/20 to-teal/15 text-lg ring-1 ring-inset ring-electric/25"
          aria-hidden="true"
        >
          💾
        </span>
        <div className="min-w-0">
          <h2 id="save-heading" className="text-base font-bold tracking-tight text-white sm:text-lg">
            Save my home setup
          </h2>
          <p className="hint mt-1">
            We'll remember your appliances, power bank and inverter next time.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={saving}
        className="btn-secondary mt-4"
        aria-describedby="save-note"
      >
        {saving ? (
          <>
            <svg
              className="h-4 w-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
              <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
            Saving…
          </>
        ) : (
          <>
            <span aria-hidden="true">💾</span> Save My Home Setup
          </>
        )}
      </button>

      <div role="status" aria-live="polite" className="min-h-[1.5rem]">
        {status && (
          <p
            className={`mt-2.5 flex items-start gap-1.5 rounded-lg border px-2.5 py-2 text-xs leading-relaxed ${STATUS_STYLES[status.type] || STATUS_STYLES.info}`}
          >
            <span aria-hidden="true">{STATUS_ICONS[status.type] || '💾'}</span>
            <span>{status.message}</span>
          </p>
        )}
      </div>

      <p id="save-note" className="mt-2 text-[10px] leading-relaxed text-slate-500">
        Anonymous profile · no login needed. ID:{' '}
        <span className="font-mono text-slate-400" title={userId}>
          {shortId}
        </span>
      </p>
    </section>
  );
}
