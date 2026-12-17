/**
 * EstimateCard — one battery estimate, always shown as a range.
 */

function formatRange(min, max) {
  const first = Number(min);
  const second = Number(max);
  if (!Number.isFinite(first) || !Number.isFinite(second)) return 'a while';

  const low = Math.max(0, Math.min(first, second));
  const high = Math.max(0, Math.max(first, second));

  if (high <= 0.5) return 'less than 30 minutes';
  if (high < 1) return `${Math.round(low * 60)}–${Math.round(high * 60)} minutes`;

  const round = (value) => (Math.round(value * 10) / 10).toString();
  return `about ${round(low)}–${round(high)} hours`;
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
      <path d="M11 18.5h2" strokeLinecap="round" />
    </svg>
  );
}

function WifiIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M3 8.5a15 15 0 0 1 18 0" strokeLinecap="round" />
      <path d="M6 12a10 10 0 0 1 12 0" strokeLinecap="round" />
      <path d="M9 15.5a5 5 0 0 1 6 0" strokeLinecap="round" />
      <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function EstimateCard({ kind, title, min, max }) {
  const isPhone = kind === 'phone';

  return (
    <div className="relative overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.02] p-4">
      <div
        className={`absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl ${
          isPhone ? 'bg-electric/20' : 'bg-teal/20'
        }`}
        aria-hidden="true"
      />
      <div className="relative">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 ring-1 ring-inset ${
              isPhone ? 'text-electric ring-electric/30' : 'text-teal ring-teal/30'
            }`}
            aria-hidden="true"
          >
            {isPhone ? <PhoneIcon /> : <WifiIcon />}
          </span>
          <p className="text-sm font-bold text-slate-200">{title}</p>
        </div>

        <p className="mt-3 text-sm text-slate-400">may last</p>
        <p className="mt-0.5 text-2xl font-extrabold tracking-tight text-white">
          {formatRange(min, max)}
        </p>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          {isPhone
            ? 'Assumes messaging and calls — not heavy video or gaming.'
            : 'A rough range for normal browsing, without heavy downloads.'}
        </p>
      </div>
    </div>
  );
}
