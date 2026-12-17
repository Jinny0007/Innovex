import { useCallback, useEffect, useRef, useState } from 'react';
import Header from './components/Header.jsx';
import SituationForm from './components/SituationForm.jsx';
import ApplianceToggle from './components/ApplianceToggle.jsx';
import PrioritySelect from './components/PrioritySelect.jsx';
import PlanResult from './components/PlanResult.jsx';
import SaveSetup from './components/SaveSetup.jsx';
import { generatePlan, isMockMode, loadProfile } from './api.js';
import { getUserId } from './utils/storage.js';

const INITIAL_FORM = {
  duration: '',
  phoneBattery: 60,
  laptopEnabled: false,
  laptopBattery: 40,
  powerBankMah: 0,
  hasInverter: false,
  appliances: [],
  priority: 'stay_online',
};

function validateForm(form) {
  if (!form.duration) return 'Please pick how long the power cut may last.';
  if (form.appliances.length === 0) {
    return 'Select at least one appliance that is running or plugged in.';
  }
  return null;
}

function buildPayload(form, userId) {
  return {
    userId,
    // "Don't know" is sent as a sensible 4-hour assumption for the backend.
    durationHours: form.duration === 'unknown' ? 4 : Number(form.duration),
    phoneBattery: Number(form.phoneBattery),
    laptopBattery: form.laptopEnabled ? Number(form.laptopBattery) : null,
    powerBankMah: Number(form.powerBankMah),
    hasInverter: Boolean(form.hasInverter),
    appliances: form.appliances,
    priority: form.priority,
  };
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function BoltIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <path d="M13.5 2 4 14h6l-1.5 8L20 10h-6l-.5-8Z" />
    </svg>
  );
}

function PlanSkeleton() {
  return (
    <div
      className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
      aria-hidden="true"
    >
      <div className="card space-y-3">
        <div className="skeleton h-4 w-28" />
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="rounded-xl border border-white/5 p-4">
            <div className="flex items-center gap-3">
              <div className="skeleton h-8 w-8 rounded-lg" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-3.5 w-2/3" />
                <div className="skeleton h-3 w-full" />
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="space-y-4">
        <div className="skeleton h-32 rounded-2xl" />
        <div className="skeleton h-32 rounded-2xl" />
        <div className="skeleton h-24 rounded-2xl" />
      </div>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="card border-dashed border-white/10 bg-white/[0.015] text-center">
      <div
        className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] text-2xl"
        aria-hidden="true"
      >
        🔌
      </div>
      <h3 className="mt-3 text-base font-bold text-white">Your plan will appear here</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-400">
        Fill in your situation above, pick what's running, then tap{' '}
        <span className="font-semibold text-electric">Make My Plan</span>. You'll get ranked
        actions, battery ranges and a friendly explanation.
      </p>
      <div className="mx-auto mt-4 flex max-w-md flex-wrap justify-center gap-2 text-[11px] font-medium text-slate-400">
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
          1. Ranked actions
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
          2. Battery ranges
        </span>
        <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1">
          3. Simple explanation
        </span>
      </div>
    </div>
  );
}

function TipsCard() {
  const tips = [
    ['🔌', 'Charge power banks when power returns — not just phones.'],
    ['🧊', 'Keep the fridge closed. It stays cold for hours.'],
    ['📥', 'Download maps and notes while you still have data.'],
  ];

  return (
    <section className="card" aria-labelledby="tips-heading">
      <h2 id="tips-heading" className="text-base font-bold tracking-tight text-white">
        Power-cut quick wins
      </h2>
      <ul className="mt-3 space-y-2.5">
        {tips.map(([icon, text]) => (
          <li key={text} className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-400">
            <span aria-hidden="true">{icon}</span>
            <span>{text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function App() {
  const [userId] = useState(() => getUserId());
  const [form, setForm] = useState(INITIAL_FORM);
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState(null);
  const [offline, setOffline] = useState(
    () => typeof navigator !== 'undefined' && navigator.onLine === false
  );
  const [restored, setRestored] = useState(null);
  const [lastPayload, setLastPayload] = useState(null);

  const resultsRef = useRef(null);
  const interactedRef = useRef(false);
  const profileRequestedRef = useRef(false);

  /* Online / offline status */
  useEffect(() => {
    const handleOnline = () => setOffline(false);
    const handleOffline = () => setOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  /* Load the saved home setup once, and pre-fill the form with it */
  useEffect(() => {
    if (profileRequestedRef.current) return;
    profileRequestedRef.current = true;

    let cancelled = false;

    (async () => {
      try {
        const { profile, source } = await loadProfile(userId);
        if (cancelled || !profile || interactedRef.current) return;

        setForm((previous) => ({
          ...previous,
          appliances: Array.isArray(profile.appliances) ? profile.appliances : previous.appliances,
          powerBankMah: Number.isFinite(profile.powerBankMah)
            ? profile.powerBankMah
            : previous.powerBankMah,
          hasInverter:
            typeof profile.hasInverter === 'boolean' ? profile.hasInverter : previous.hasInverter,
        }));

        if (source !== 'none') setRestored(source);
      } catch {
        // A missing saved profile should never block the app.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const updateForm = useCallback((patch) => {
    interactedRef.current = true;
    setForm((previous) => ({ ...previous, ...patch }));
    setFormError(null);
  }, []);

  const scrollToResults = useCallback(() => {
    const node = resultsRef.current;
    if (!node) return;
    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, []);

  const runPlan = useCallback(async (payload) => {
    setLoading(true);
    setError(null);
    setPlan(null);

    try {
      const result = await generatePlan(payload);
      setPlan(result);
    } catch (caught) {
      setError(
        caught?.message || 'Something went wrong while building your plan. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();

    const message = validateForm(form);
    if (message) {
      setFormError(message);
      document.getElementById('situation-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }

    const payload = buildPayload(form, userId);
    setLastPayload(payload);
    setFormError(null);
    scrollToResults();
    runPlan(payload);
  };

  const handleRetry = () => {
    if (!lastPayload) return;
    scrollToResults();
    runPlan(lastPayload);
  };

  return (
    <div className="min-h-screen">
      <a href="#main" className="skip-link">
        Skip to content
      </a>

      <Header demoMode={isMockMode} online={!offline} />

      <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
        {/* Hero / welcome */}
        <section aria-labelledby="hero-title" className="mb-5 sm:mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-electric/25 bg-electric/10 px-2.5 py-1 text-[11px] font-semibold text-electric">
              <span aria-hidden="true">⚡</span> Power-cut helper
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-slate-300">
              <span aria-hidden="true">🇮🇳</span> Made for Indian homes
            </span>
            {isMockMode && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
                Demo Mode · no backend needed
              </span>
            )}
          </div>

          <h1
            id="hero-title"
            className="mt-4 max-w-2xl text-balance text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl"
          >
            Bijli gayi?{' '}
            <span className="gradient-text">Chalo, power-cut survival plan banate hain.</span>
          </h1>

          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Tell us your battery situation and what's running at home. We'll rank what to switch
            off first and estimate how long your phone and Wi-Fi may last — so the important things
            keep going.
          </p>
        </section>

        {/* Offline notice */}
        {offline && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3.5 py-3 text-sm text-amber-100"
          >
            <span aria-hidden="true">📴</span>
            <p>
              <strong className="font-semibold">You're offline.</strong>{' '}
              {isMockMode
                ? 'Demo Mode still works — results are simulated on your device.'
                : 'Your saved setup still loads from this device, but new plans need a connection.'}
            </p>
          </div>
        )}

        {/* Saved setup restored */}
        {restored && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-xl border border-teal/25 bg-teal/[0.07] px-3.5 py-3 text-sm text-teal-50"
          >
            <span aria-hidden="true">✅</span>
            <p className="flex-1">
              {restored === 'remote'
                ? 'Welcome back — your saved home setup was loaded.'
                : 'Welcome back — your saved setup was restored from this device.'}
            </p>
            <button
              type="button"
              onClick={() => setRestored(null)}
              className="rounded-md px-1.5 text-slate-300 transition-colors hover:text-white"
              aria-label="Dismiss saved-setup notice"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-6">
          {/* Form column */}
          <form id="situation-form" onSubmit={handleSubmit} noValidate className="space-y-5">
            <SituationForm form={form} onChange={updateForm} />

            <ApplianceToggle
              selected={form.appliances}
              onChange={(appliances) => updateForm({ appliances })}
            />

            <PrioritySelect
              value={form.priority}
              onChange={(priority) => updateForm({ priority })}
            />

            <div className="card">
              {formError && (
                <p
                  role="alert"
                  className="mb-3 flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2.5 text-sm text-rose-200"
                >
                  <span aria-hidden="true">⚠️</span>
                  <span>{formError}</span>
                </p>
              )}

              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? (
                  <>
                    <Spinner /> Making your plan…
                  </>
                ) : (
                  <>
                    <BoltIcon /> Make My Plan
                  </>
                )}
              </button>

              <p className="mt-3 text-center text-[11px] text-slate-500">
                No login · No personal data · Works on slow networks
              </p>
            </div>
          </form>

          {/* Sidebar */}
          <aside className="space-y-5 lg:sticky lg:top-24">
            <SaveSetup userId={userId} form={form} />
            <TipsCard />
          </aside>
        </div>

        {/* Results dashboard */}
        <section
          id="plan"
          ref={resultsRef}
          aria-labelledby="results-title"
          className="mt-8 scroll-mt-24 sm:mt-10"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="eyebrow">Your dashboard</p>
              <h2 id="results-title" className="section-title mt-1">
                Power-cut plan
              </h2>
            </div>
            {plan && !loading && (
              <p className="text-[11px] font-medium text-slate-500">
                Estimates are ranges, not guarantees
              </p>
            )}
          </div>

          <div aria-live="polite" className="sr-only">
            {loading
              ? 'Building your power-cut plan.'
              : plan
                ? 'Your plan is ready. Ranked actions and battery estimates are now visible.'
                : ''}
          </div>

          {loading && <PlanSkeleton />}

          {!loading && error && (
            <div role="alert" className="card border-rose-400/25 bg-rose-500/[0.05]">
              <div className="flex items-start gap-3">
                <span className="text-xl" aria-hidden="true">
                  😕
                </span>
                <div className="flex-1">
                  <h3 className="section-title">Plan nahi ban paya</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{error}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRetry}
                      disabled={!lastPayload || loading}
                      className="btn-secondary w-auto px-4 py-2.5"
                    >
                      <span aria-hidden="true">🔄</span> Try again
                    </button>
                  </div>
                  {offline && (
                    <p className="hint mt-3">
                      You look offline. Reconnect to the internet and tap Try again.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && !error && plan && <PlanResult plan={plan} demoMode={isMockMode} />}

          {!loading && !error && !plan && <EmptyState />}
        </section>
      </main>

      <footer className="border-t border-white/[0.06] bg-navy-950/60">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1.5 px-4 py-6 text-center text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:text-left">
          <p>
            <span className="font-semibold text-slate-300">Bijli Gayi</span> · Power gone? Here's
            what to switch off first.
          </p>
          <p>
            Built by <span className="font-semibold text-slate-300">Team Innovex</span> · AWS Winter
            Hacks 2026
          </p>
        </div>
      </footer>
    </div>
  );
}
