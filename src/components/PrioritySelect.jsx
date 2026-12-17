/**
 * PrioritySelect — step 3: exactly one priority drives the ranking.
 */

const OPTIONS = [
  {
    value: 'stay_online',
    icon: '📶',
    title: 'Stay online',
    description: 'Keep the internet and your phone connected as long as possible.',
  },
  {
    value: 'save_phone_battery',
    icon: '🔋',
    title: 'Save phone battery',
    description: 'Make the phone last, even if it means less screen time.',
  },
  {
    value: 'comfort',
    icon: '🌬️',
    title: 'Keep home comfortable',
    description: 'Balance a fan, light and fridge without wasting backup.',
  },
];

export default function PrioritySelect({ value, onChange }) {
  return (
    <section className="card" aria-labelledby="priority-heading">
      <div className="flex items-start gap-3">
        <span className="step-badge" aria-hidden="true">
          3
        </span>
        <div className="min-w-0">
          <h2 id="priority-heading" className="section-title">
            What matters most?
          </h2>
          <p className="hint mt-1">Pick one priority — we'll rank actions around it.</p>
        </div>
      </div>

      <fieldset className="mt-4">
        <legend className="sr-only">Your priority during the power cut</legend>
        <div className="grid gap-2.5 sm:grid-cols-3">
          {OPTIONS.map((option) => {
            const isSelected = value === option.value;
            return (
              <label
                key={option.value}
                className={`block cursor-pointer rounded-xl border transition-colors duration-150 ${
                  isSelected
                    ? 'border-electric/50 bg-electric/[0.08] shadow-[0_0_0_1px_rgba(56,189,248,0.25)]'
                    : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
                }`}
              >
                <input
                  type="radio"
                  name="priority"
                  value={option.value}
                  checked={isSelected}
                  onChange={() => onChange(option.value)}
                  className="peer sr-only"
                />
                <span className="flex h-full min-h-[96px] flex-col gap-1.5 rounded-xl p-3.5 peer-focus-visible:ring-2 peer-focus-visible:ring-electric peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-navy-950">
                  <span className="text-xl leading-none" aria-hidden="true">
                    {option.icon}
                  </span>
                  <span className="text-sm font-bold leading-tight text-white">{option.title}</span>
                  <span className="text-[11px] leading-snug text-slate-400">{option.description}</span>
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>
    </section>
  );
}
