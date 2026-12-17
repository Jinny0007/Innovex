/**
 * SituationForm — step 1: duration, batteries, power bank and inverter.
 * Uses native radio/checkbox inputs (visually hidden) for keyboard support.
 */

const DURATIONS = [
  { value: '1', label: '1 hour' },
  { value: '2', label: '2 hours' },
  { value: '4', label: '4 hours' },
  { value: '8', label: '8 hours' },
  { value: 'unknown', label: "Don't know" },
];

const POWER_BANKS = [
  { value: 0, label: 'None' },
  { value: 5000, label: '5,000 mAh' },
  { value: 10000, label: '10,000 mAh' },
  { value: 20000, label: '20,000 mAh' },
];

function sliderBackground(value) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  return `linear-gradient(90deg, #38bdf8 0%, #2dd4bf ${percent}%, #1b2a42 ${percent}%, #1b2a42 100%)`;
}

function phoneHint(value) {
  if (value <= 15) return 'Battery is almost gone — saving it becomes priority #1.';
  if (value <= 40) return 'Low battery. Keep charging and cut down screen time.';
  if (value <= 70) return 'Decent charge. With a power bank you can stay online for a while.';
  return 'Good charge. Use it wisely — hotspot and video drain it fast.';
}

function OptionChip({ name, value, checked, onChange, children }) {
  return (
    <label
      className={`block cursor-pointer rounded-xl border transition-colors duration-150 ${
        checked
          ? 'border-electric/60 bg-electric/10 shadow-[0_0_0_1px_rgba(56,189,248,0.3)]'
          : 'border-white/10 bg-white/[0.03] hover:border-white/20 hover:bg-white/[0.06]'
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={onChange}
        className="peer sr-only"
      />
      <span
        className={`flex min-h-[44px] items-center justify-center rounded-xl px-3 py-2.5 text-center text-sm font-semibold peer-focus-visible:ring-2 peer-focus-visible:ring-electric peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-navy-950 ${
          checked ? 'text-white' : 'text-slate-300'
        }`}
      >
        {children}
      </span>
    </label>
  );
}

export default function SituationForm({ form, onChange }) {
  return (
    <section className="card" aria-labelledby="situation-heading">
      <div className="flex items-start gap-3">
        <span className="step-badge" aria-hidden="true">
          1
        </span>
        <div className="min-w-0">
          <h2 id="situation-heading" className="section-title">
            Your situation
          </h2>
          <p className="hint mt-1">A quick snapshot so the plan fits your home.</p>
        </div>
      </div>

      <div className="mt-5 space-y-6">
        {/* Power-cut duration */}
        <fieldset>
          <legend className="field-label">Expected power-cut duration</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-5">
            {DURATIONS.map((option) => (
              <OptionChip
                key={option.value}
                name="duration"
                value={option.value}
                checked={form.duration === option.value}
                onChange={() => onChange({ duration: option.value })}
              >
                {option.label}
              </OptionChip>
            ))}
          </div>
          <p className="hint mt-2.5">
            Duration is only an estimate. We'll help you plan accordingly.
          </p>
        </fieldset>

        {/* Phone battery */}
        <div>
          <div className="flex items-end justify-between gap-3">
            <label htmlFor="phone-battery" className="field-label">
              Phone battery
            </label>
            <span
              className="rounded-lg bg-electric/10 px-2.5 py-1 text-sm font-extrabold tabular-nums text-electric"
              aria-hidden="true"
            >
              {form.phoneBattery}%
            </span>
          </div>
          <input
            id="phone-battery"
            type="range"
            min="0"
            max="100"
            step="5"
            value={form.phoneBattery}
            onChange={(event) => onChange({ phoneBattery: Number(event.target.value) })}
            className="range mt-3"
            style={{ backgroundImage: sliderBackground(form.phoneBattery) }}
            aria-valuetext={`${form.phoneBattery} percent`}
            aria-describedby="phone-battery-hint"
          />
          <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-500" aria-hidden="true">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>
          <p id="phone-battery-hint" className="hint mt-2">
            {phoneHint(form.phoneBattery)}
          </p>
        </div>

        {/* Optional laptop battery */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5">
          <div className="flex items-center justify-between gap-3">
            <label htmlFor="laptop-enabled" className="flex cursor-pointer items-center gap-3">
              <input
                id="laptop-enabled"
                type="checkbox"
                checked={form.laptopEnabled}
                onChange={(event) => onChange({ laptopEnabled: event.target.checked })}
                className="peer sr-only"
              />
              <span
                className="relative h-6 w-11 shrink-0 rounded-full bg-slate-600 transition-colors peer-checked:bg-teal peer-focus-visible:ring-2 peer-focus-visible:ring-electric peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-navy-950 after:absolute after:left-0.5 after:top-0.5 after:h-5 after:w-5 after:rounded-full after:bg-white after:shadow after:transition-transform after:content-[''] peer-checked:after:translate-x-5"
                aria-hidden="true"
              />
              <span className="text-sm font-semibold text-slate-200">
                Laptop battery{' '}
                <span className="font-normal text-slate-500">(optional)</span>
              </span>
            </label>
            {form.laptopEnabled && (
              <span className="text-sm font-extrabold tabular-nums text-teal" aria-hidden="true">
                {form.laptopBattery}%
              </span>
            )}
          </div>

          {form.laptopEnabled ? (
            <div className="mt-3">
              <label htmlFor="laptop-battery" className="sr-only">
                Laptop battery percentage
              </label>
              <input
                id="laptop-battery"
                type="range"
                min="0"
                max="100"
                step="5"
                value={form.laptopBattery}
                onChange={(event) => onChange({ laptopBattery: Number(event.target.value) })}
                className="range"
                style={{ backgroundImage: sliderBackground(form.laptopBattery) }}
                aria-valuetext={`${form.laptopBattery} percent`}
              />
              <p className="hint mt-2">Used to decide whether the laptop charger can be unplugged.</p>
            </div>
          ) : (
            <p className="hint mt-2">No laptop? Leave this off and skip it.</p>
          )}
        </div>

        {/* Power bank */}
        <fieldset>
          <legend className="field-label">Power bank</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {POWER_BANKS.map((option) => (
              <OptionChip
                key={option.value}
                name="powerBank"
                value={option.value}
                checked={Number(form.powerBankMah) === option.value}
                onChange={() => onChange({ powerBankMah: option.value })}
              >
                {option.label}
              </OptionChip>
            ))}
          </div>
          <p className="hint mt-2.5">Choose what you actually have. "None" is perfectly fine.</p>
        </fieldset>

        {/* Inverter / UPS */}
        <fieldset>
          <legend className="field-label">Inverter or UPS at home?</legend>
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            <OptionChip
              name="inverter"
              value="yes"
              checked={form.hasInverter === true}
              onChange={() => onChange({ hasInverter: true })}
            >
              <span aria-hidden="true">✅</span> Yes
            </OptionChip>
            <OptionChip
              name="inverter"
              value="no"
              checked={form.hasInverter === false}
              onChange={() => onChange({ hasInverter: false })}
            >
              <span aria-hidden="true">❌</span> No
            </OptionChip>
          </div>
        </fieldset>
      </div>
    </section>
  );
}
