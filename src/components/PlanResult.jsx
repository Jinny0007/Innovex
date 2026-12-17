/**
 * PlanResult — the results dashboard: ranked actions, battery ranges,
 * the API explanation and the safety disclaimer.
 */

import EstimateCard from './EstimateCard.jsx';

const IMPACT_STYLES = {
  High: 'border-rose-400/30 bg-rose-500/10 text-rose-200',
  Medium: 'border-amber-400/30 bg-amber-500/10 text-amber-200',
  Low: 'border-sky-400/30 bg-sky-500/10 text-sky-200',
};

function ImpactBadge({ impact }) {
  const label = IMPACT_STYLES[impact] ? impact : 'Medium';
  return (
    <span
      className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${IMPACT_STYLES[label]}`}
    >
      {label} impact
    </span>
  );
}

export default function PlanResult({ plan, demoMode }) {
  const actions = Array.isArray(plan?.actions) ? plan.actions : [];
  const estimates = plan?.estimates || {};

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/10 px-2.5 py-1 text-[11px] font-semibold text-teal-200">
          <span aria-hidden="true">✅</span> Plan ready
        </span>
        {demoMode && (
          <span className="rounded-full border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[11px] font-medium text-amber-200">
            Demo Mode · simulated results
          </span>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        {/* Ranked actions */}
        <div className="card">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="eyebrow">Do this first</p>
              <h3 className="section-title mt-1">Ranked actions</h3>
            </div>
            <p className="text-[11px] font-medium text-slate-500">
              {actions.length} {actions.length === 1 ? 'step' : 'steps'}
            </p>
          </div>

          <ol className="mt-4 space-y-2.5" aria-label="Recommended actions in priority order">
            {actions.map((action) => (
              <li
                key={`${action.rank}-${action.title}`}
                className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 transition-colors duration-150 hover:border-electric/25 hover:bg-white/[0.04] sm:p-4"
              >
                <div className="flex gap-3">
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-electric/20 to-teal/15 text-sm font-extrabold text-electric ring-1 ring-inset ring-electric/25"
                    aria-hidden="true"
                  >
                    {action.rank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                      <h4 className="text-sm font-bold leading-snug text-white sm:text-[15px]">
                        {action.title}
                      </h4>
                      <ImpactBadge impact={action.impact} />
                    </div>
                    {action.reason && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-400 sm:text-[13px]">
                        {action.reason}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>

        {/* Estimates + explanation */}
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
            <EstimateCard
              kind="phone"
              title="Your phone"
              min={estimates.phoneHoursMin}
              max={estimates.phoneHoursMax}
            />
            <EstimateCard
              kind="wifi"
              title="Your Wi-Fi"
              min={estimates.wifiHoursMin}
              max={estimates.wifiHoursMax}
            />
          </div>

          <div className="rounded-2xl border border-teal/20 bg-teal/[0.05] p-4">
            <p className="eyebrow text-teal/90">Why this plan</p>
            <p className="mt-2 text-sm leading-relaxed text-slate-200">
              {plan?.explanation ||
                'Follow the actions above in order — they are ranked to make your battery and backup last as long as possible.'}
            </p>
          </div>

          <p className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-[11px] leading-relaxed text-slate-500">
            <span aria-hidden="true">⚠️</span>{' '}
            <strong className="font-semibold text-slate-400">Disclaimer:</strong> Estimates are
            approximate and depend on device usage, battery condition, and power availability.
          </p>
        </div>
      </div>
    </div>
  );
}
