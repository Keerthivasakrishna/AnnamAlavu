import { DailyTargets, MacroValues } from '../types/nutrition';

interface CalorieMacroSummaryProps {
  consumed: MacroValues;
  workoutBurnCalories: number;
  netCalories: number;
  targets: DailyTargets;
  onEditGoals: () => void;
}

export function CalorieMacroSummary({
  consumed,
  workoutBurnCalories,
  netCalories,
  targets,
  onEditGoals,
}: CalorieMacroSummaryProps) {
  const targetKcal = Math.max(targets.calories, 1);
  const rawProgress = consumed.calories / targetKcal;
  const clampedProgress = Math.min(Math.max(rawProgress, 0), 1);
  const isOverTarget = consumed.calories > targets.calories;
  const remainingKcal = Math.abs(targets.calories - consumed.calories);

  const radius = 74;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clampedProgress);

  const macroBars = [
    {
      label: 'Protein',
      consumed: consumed.protein,
      target: targets.protein,
      barColor: 'bg-[var(--accent-500)]',
      textColor: 'text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]',
    },
    {
      label: 'Carbs',
      consumed: consumed.carbs,
      target: targets.carbs,
      barColor: 'bg-amber-500',
      textColor: 'text-amber-700 dark:text-amber-400',
    },
    {
      label: 'Fats',
      consumed: consumed.fat,
      target: targets.fat,
      barColor: 'bg-slate-600 dark:bg-slate-400',
      textColor: 'text-slate-700 dark:text-slate-300',
    },
    {
      label: 'Sugar',
      consumed: consumed.sugar ?? 0,
      target: targets.sugar,
      barColor: 'bg-rose-500 dark:bg-rose-400',
      textColor: 'text-rose-700 dark:text-rose-400',
    },
  ];

  return (
    <section
      aria-label="Daily calorie and macro summary"
      className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Calorie Summary
        </h2>
        <button
          type="button"
          onClick={onEditGoals}
          className="min-h-[44px] px-2 text-xs font-semibold text-[var(--accent-700)] transition-colors hover:opacity-80 dark:text-[var(--accent-text-dark)] whitespace-nowrap shrink-0"
        >
          Food Goal: {targets.calories.toLocaleString('en-IN')} kcal
        </button>
      </div>

      {/* Circular Calorie Progress Ring (Food Eaten vs Food Target only) */}
      <div className="mt-3 flex flex-col items-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <svg
            className="h-full w-full -rotate-90"
            viewBox="0 0 180 180"
            role="img"
            aria-label={`${consumed.calories} of ${targets.calories} food calories consumed`}
          >
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={strokeWidth}
            />
            <circle
              cx="90"
              cy="90"
              r={radius}
              fill="none"
              stroke={isOverTarget ? '#F59E0B' : 'var(--accent-500)'}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-[stroke-dashoffset,stroke] duration-500 ease-out motion-reduce:transition-none"
            />
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
            <span
              className={`font-display text-3xl font-bold tracking-tight tabular-nums ${
                isOverTarget
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {remainingKcal.toLocaleString('en-IN')}
            </span>
            <span
              className={`mt-0.5 text-xs font-semibold ${
                isOverTarget
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              {isOverTarget ? 'kcal over food goal' : 'kcal remaining'}
            </span>
            <span className="mt-1.5 text-xs font-medium text-slate-400 dark:text-slate-500 tabular-nums">
              {consumed.calories.toLocaleString('en-IN')} /{' '}
              {targets.calories.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Calories Eaten, Workout Burn & Net Calories Strip */}
      <div className="mt-5 grid grid-cols-3 divide-x divide-slate-200/80 rounded-2xl bg-slate-50 py-3 text-center dark:divide-slate-700/80 dark:bg-slate-800/70">
        <div className="px-2">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Eaten
          </p>
          <p className="mt-0.5 font-display text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {consumed.calories.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Workout Burn
          </p>
          <p className="mt-0.5 font-display text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
            {workoutBurnCalories.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="px-2">
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            Net Calories
          </p>
          <p className="mt-0.5 font-display text-base font-bold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] tabular-nums">
            {netCalories.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Three Horizontal Macro Progress Bars */}
      <div className="mt-5 space-y-4">
        {macroBars.map((macro) => {
          const safeTarget = Math.max(macro.target, 1);
          const ratio = Math.min(macro.consumed / safeTarget, 1);
          const isMacroOver = macro.consumed > macro.target;

          return (
            <div key={macro.label}>
              <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                <span className="font-medium text-slate-700 dark:text-slate-300">
                  {macro.label}
                </span>
                <div className="flex items-baseline gap-1 tabular-nums">
                  <span
                    className={`font-semibold ${
                      isMacroOver
                        ? 'text-amber-600 dark:text-amber-400'
                        : macro.textColor
                    }`}
                  >
                    {Math.round(macro.consumed)}g
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    / {macro.target}g
                  </span>
                </div>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out motion-reduce:transition-none ${
                    isMacroOver ? 'bg-amber-500' : macro.barColor
                  }`}
                  style={{ transform: `scaleX(${ratio})` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
