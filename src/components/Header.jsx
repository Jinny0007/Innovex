/**
 * Header — sticky app bar with logo, identity, tagline and live status.
 */
export default function Header({ demoMode, online }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-navy-950/85 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-electric to-teal shadow-glow"
          aria-hidden="true"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 text-navy-950" fill="currentColor">
            <path d="M13.5 2 4 14h6l-1.5 8L20 10h-6l-.5-8Z" />
          </svg>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <p className="text-lg font-extrabold leading-tight tracking-tight text-white sm:text-xl">
              Bijli Gayi
            </p>
            <span className="rounded-full border border-white/10 bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold leading-none text-slate-300 sm:px-2 sm:text-[10px]">
              Team Innovex
            </span>
          </div>
          <p className="text-[11px] leading-snug text-slate-400 sm:text-xs">
            Power gone? Here's what to switch off first.
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
              demoMode
                ? 'border-amber-400/30 bg-amber-500/10 text-amber-200'
                : 'border-teal/30 bg-teal/10 text-teal-200'
            }`}
            title={
              demoMode
                ? 'Demo Mode: results are simulated in your browser'
                : 'Connected to the live plan API'
            }
          >
            <span
              className={`pulse-dot h-1.5 w-1.5 rounded-full ${demoMode ? 'bg-amber-300' : 'bg-teal-300'}`}
              aria-hidden="true"
            />
            {demoMode ? 'Demo Mode' : 'Live API'}
          </span>
          <span className="hidden items-center gap-1.5 text-[10px] font-medium text-slate-400 sm:inline-flex">
            <span
              className={`h-1.5 w-1.5 rounded-full ${online ? 'bg-teal-400' : 'bg-rose-400'}`}
              aria-hidden="true"
            />
            {online ? 'Power-cut ready' : 'Offline'}
          </span>
        </div>
      </div>
    </header>
  );
}
