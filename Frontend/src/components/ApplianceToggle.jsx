/**
 * ApplianceToggle — step 2: multi-select appliance cards.
 * Native checkboxes keep it keyboard accessible; labels make them tappable.
 */

export const APPLIANCES = [
  { id: 'geyser', label: 'Geyser', icon: '🚿', watts: '~2000 W' },
  { id: 'fan', label: 'Fan', icon: '🌀', watts: '~70 W' },
  { id: 'lights', label: 'Lights', icon: '💡', watts: '~40 W' },
  { id: 'ac', label: 'AC', icon: '❄️', watts: '~1200 W' },
  { id: 'fridge', label: 'Fridge', icon: '🧊', watts: '~150 W' },
  { id: 'tv', label: 'TV', icon: '📺', watts: '~80 W' },
  { id: 'laptop_charger', label: 'Laptop charger', icon: '💻', watts: '~65 W' },
  { id: 'router', label: 'Wi-Fi router', icon: '📶', watts: '~10 W' },
  { id: 'water_pump', label: 'Water pump', icon: '🚰', watts: '~750 W' },
];

export default function ApplianceToggle({ selected, onChange }) {
  const toggle = (id) => {
    const next = selected.includes(id)
      ? selected.filter((item) => item !== id)
      : [...selected, id];
    onChange(next);
  };

  return (
    <section className="card" aria-labelledby="appliances-heading">
      <div className="flex items-start gap-3">
        <span className="step-badge" aria-hidden="true">
          2
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="appliances-heading" className="section-title">
              What's running at home?
            </h2>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                {selected.length} selected
              </span>
              <button
                type="button"
                onClick={() => onChange([])}
                disabled={selected.length === 0}
                className="rounded-md px-1.5 py-0.5 text-xs font-semibold text-slate-400 transition-colors hover:text-electric disabled:cursor-not-allowed disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>
          <p className="hint mt-1">Tap everything that is switched on or plugged in.</p>
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">Appliances running or plugged in</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {APPLIANCES.map((appliance) => {
            const isSelected = selected.includes(appliance.id);
            return (
              <label
                key={appliance.id}
                className={`group relative block cursor-pointer overflow-hidden rounded-xl border p-3 transition-colors duration-150 ${
                  isSelected
                    ? 'border-electric/50 bg-electric/[0.08] shadow-[0_0_0_1px_rgba(56,189,248,0.25)]'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggle(appliance.id)}
                  className="peer sr-only"
                />
                <span className="flex min-h-[76px] flex-col items-start gap-1.5 rounded-lg peer-focus-visible:ring-2 peer-focus-visible:ring-electric peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-navy-950">
                  <span className="flex w-full items-start justify-between">
                    <span className="text-2xl leading-none" aria-hidden="true">
                      {appliance.icon}
                    </span>
                    <span
                      className={`flex h-5 w-5 items-center justify-center rounded-full border text-[10px] font-bold transition-colors ${
                        isSelected
                          ? 'border-electric bg-electric text-navy-950'
                          : 'border-white/20 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  </span>
                  <span className="text-sm font-semibold leading-tight text-white">
                    {appliance.label}
                  </span>
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                    {appliance.watts}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <p className="hint mt-3">Select as many as you like. The plan adapts to your choices.</p>
    </section>
  );
}
