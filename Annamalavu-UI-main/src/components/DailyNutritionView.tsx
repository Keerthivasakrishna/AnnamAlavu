import { Activity, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { findFoodById } from '../data/indianFoods';
import {
  DailyNutritionSubTab,
  DailyTargets,
  DayLog,
  MacroValues,
  MealType,
  MicronutrientValues,
  WorkoutEntry,
} from '../types/nutrition';
import {
  formatDateHeading,
  generateDayMealInsights,
  getEntryMicronutrients,
  MEAL_CONFIG,
  MICRONUTRIENT_RDA,
} from '../utils/nutritionCalc';

interface DailyNutritionViewProps {
  selectedDateKey: string;
  todayKey: string;
  currentDayLog: DayLog;
  currentDayWorkouts: WorkoutEntry[];
  dayTotals: MacroValues;
  targets: DailyTargets;
  dayMicronutrients: MicronutrientValues;
  bodyMetrics: {
    bmi: number;
    tdee: number;
    suggestedCalories: number;
  };
  currentWeightKg: number;
}

type AttributionKey =
  | 'calories'
  | 'protein'
  | 'carbs'
  | 'fat'
  | 'sugar'
  | 'fiber'
  | 'sodium'
  | 'iron'
  | 'calcium'
  | 'potassium'
  | 'vitaminC'
  | 'vitaminB12';

const ATTRIBUTION_OPTIONS: {
  key: AttributionKey;
  label: string;
  unit: string;
}[] = [
  { key: 'calories', label: 'Calories', unit: 'kcal' },
  { key: 'protein', label: 'Protein', unit: 'g' },
  { key: 'carbs', label: 'Carbs', unit: 'g' },
  { key: 'fat', label: 'Fats', unit: 'g' },
  { key: 'sugar', label: 'Sugar', unit: 'g' },
  { key: 'fiber', label: 'Fiber', unit: 'g' },
  { key: 'sodium', label: 'Sodium', unit: 'mg' },
  { key: 'iron', label: 'Iron', unit: 'mg' },
  { key: 'calcium', label: 'Calcium', unit: 'mg' },
  { key: 'potassium', label: 'Potassium', unit: 'mg' },
  { key: 'vitaminC', label: 'Vit C', unit: 'mg' },
  { key: 'vitaminB12', label: 'Vit B12', unit: 'mcg' },
];

export function DailyNutritionView({
  selectedDateKey,
  todayKey,
  currentDayLog,
  currentDayWorkouts,
  dayTotals,
  targets,
  dayMicronutrients,
  bodyMetrics,
  currentWeightKg,
}: DailyNutritionViewProps) {
  const [subTab, setSubTab] = useState<DailyNutritionSubTab>('summary');
  const [selectedNutrient, setSelectedNutrient] =
    useState<AttributionKey>('calories');

  const mealLabelMap = useMemo(() => {
    const map: Record<MealType, string> = {
      breakfast: 'Breakfast',
      lunch: 'Lunch',
      dinner: 'Dinner',
      snacks: 'Snacks',
    };
    MEAL_CONFIG.forEach((m) => {
      map[m.id] = m.label;
    });
    return map;
  }, []);

  const dayMealInsights = useMemo(
    () =>
      generateDayMealInsights(
        currentDayLog,
        targets,
        currentDayWorkouts,
        findFoodById,
        [],
        selectedDateKey
      ),
    [currentDayLog, targets, currentDayWorkouts, selectedDateKey]
  );

  const selectedDateHeading = useMemo(
    () => formatDateHeading(selectedDateKey, todayKey),
    [selectedDateKey, todayKey]
  );

  const rankedContributors = useMemo(() => {
    const allEntries = [
      ...currentDayLog.breakfast,
      ...currentDayLog.lunch,
      ...currentDayLog.dinner,
      ...currentDayLog.snacks,
    ];

    const withValues = allEntries.map((entry) => {
      const micros = getEntryMicronutrients(entry, findFoodById);
      let amount = 0;

      if (
        selectedNutrient === 'calories' ||
        selectedNutrient === 'protein' ||
        selectedNutrient === 'carbs' ||
        selectedNutrient === 'fat'
      ) {
        amount = entry.macros[selectedNutrient];
      } else if (selectedNutrient === 'sugar') {
        amount = entry.macros.sugar ?? 0;
      } else {
        amount = micros[selectedNutrient];
      }

      return {
        entry,
        amount,
      };
    });

    const totalForNutrient = withValues.reduce(
      (sum, item) => sum + item.amount,
      0
    );

    return withValues
      .filter((item) => item.amount > 0)
      .sort((a, b) => b.amount - a.amount)
      .map((item) => ({
        ...item,
        sharePercent:
          totalForNutrient > 0
            ? Math.round((item.amount / totalForNutrient) * 100)
            : 0,
      }));
  }, [currentDayLog, selectedNutrient]);

  const activeOption =
    ATTRIBUTION_OPTIONS.find((o) => o.key === selectedNutrient) ??
    ATTRIBUTION_OPTIONS[0];

  const totalForHeader = useMemo(() => {
    if (
      selectedNutrient === 'calories' ||
      selectedNutrient === 'protein' ||
      selectedNutrient === 'carbs' ||
      selectedNutrient === 'fat'
    ) {
      return dayTotals[selectedNutrient];
    }
    if (selectedNutrient === 'sugar') {
      return dayTotals.sugar ?? 0;
    }
    return dayMicronutrients[selectedNutrient];
  }, [dayTotals, dayMicronutrients, selectedNutrient]);

  return (
    <div className="space-y-6">
      {/* Sub-tabs inside Daily Nutrition: Daily Nutrition | Insights */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Daily Nutrition views"
          className="inline-flex rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900 dark:border dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'summary'}
            onClick={() => setSubTab('summary')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'summary'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Daily Nutrition
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'insights'}
            onClick={() => setSubTab('insights')}
            className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap ${
              subTab === 'insights'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            Insights
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {targets.calories.toLocaleString('en-IN')} kcal target · {currentWeightKg} kg
        </p>
      </div>

      {subTab === 'summary' ? (
        <div className="space-y-6">
          {/* Macro Snapshot Bar */}
          <section
            aria-label="Macro summary strip"
            className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5"
          >
            <div className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Calories</p>
              <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {dayTotals.calories.toLocaleString('en-IN')}
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {targets.calories}
                </span>
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Protein</p>
              <p className="mt-1 font-display text-xl font-bold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] tabular-nums">
                {Math.round(dayTotals.protein)}g
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {targets.protein}g
                </span>
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Carbs</p>
              <p className="mt-1 font-display text-xl font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                {Math.round(dayTotals.carbs)}g
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {targets.carbs}g
                </span>
              </p>
            </div>

            <div className="rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
              <p className="text-xs text-slate-500 dark:text-slate-400">Fats</p>
              <p className="mt-1 font-display text-xl font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                {Math.round(dayTotals.fat)}g
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {targets.fat}g
                </span>
              </p>
            </div>

            <div className="col-span-2 rounded-2xl bg-white p-4 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800 sm:col-span-1">
              <p className="text-xs text-slate-500 dark:text-slate-400">Sugar</p>
              <p className="mt-1 font-display text-xl font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {Math.round(dayTotals.sugar ?? 0)}g
                <span className="ml-1 text-xs font-normal text-slate-400">
                  / {targets.sugar}g
                </span>
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Left: Micronutrients & Key Vitamins */}
            <section
              aria-label="Daily micronutrients and vitamins"
              className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800 lg:col-span-6"
            >
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Micronutrients &amp; Vitamins
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Daily intake estimated from logged meals
                </p>
              </div>

              <div className="mt-5 space-y-4">
                {MICRONUTRIENT_RDA.map((item) => {
                  const currentVal = dayMicronutrients[item.key];
                  const ratio = Math.min(
                    currentVal / Math.max(item.target, 1),
                    1
                  );
                  const pct = Math.round(
                    (currentVal / Math.max(item.target, 1)) * 100
                  );
                  const isOverLimit = Boolean(
                    item.isLimit && currentVal > item.target
                  );

                  return (
                    <div key={item.key}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-2 text-sm">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {item.label}
                        </span>
                        <div className="flex items-baseline gap-1.5 tabular-nums">
                          <span
                            className={`font-semibold ${
                              isOverLimit
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {currentVal} {item.unit}
                          </span>
                          <span className="text-xs text-slate-400">
                            / {item.target} {item.unit} ({pct}%)
                          </span>
                        </div>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
                            isOverLimit
                              ? 'bg-amber-500'
                              : 'bg-[var(--accent-500)]'
                          }`}
                          style={{ transform: `scaleX(${ratio})` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right: Food Breakdown & Attribution */}
            <section
              aria-label="Food breakdown and nutrient attribution"
              className="rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800 lg:col-span-6"
            >
              <div className="flex items-baseline justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                    Food Attribution
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Top contributors to your {activeOption.label.toLowerCase()} today
                  </p>
                </div>
                <span className="font-display text-base font-bold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] tabular-nums shrink-0">
                  {totalForHeader} {activeOption.unit}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {ATTRIBUTION_OPTIONS.map((opt) => {
                  const active = opt.key === selectedNutrient;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setSelectedNutrient(opt.key)}
                      className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--accent-600)] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                {rankedContributors.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rankedContributors.map(({ entry, amount, sharePercent }) => (
                      <li key={entry.id} className="py-3 first:pt-1 last:pb-0">
                        <div className="flex items-baseline justify-between gap-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {entry.foodName}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                              {mealLabelMap[entry.meal]}
                              <span aria-hidden="true"> · </span>
                              {entry.portionLabel}
                            </p>
                          </div>

                          <div className="text-right tabular-nums shrink-0">
                            <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                              {amount} {activeOption.unit}
                            </span>
                            <span className="ml-1.5 text-xs font-semibold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]">
                              {sharePercent}%
                            </span>
                          </div>
                        </div>

                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className="h-full w-full origin-left rounded-full bg-[var(--accent-500)] transition-transform duration-300 ease-out"
                            style={{
                              transform: `scaleX(${Math.min(sharePercent / 100, 1)})`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="py-10 text-center">
                    <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                      No contributors logged for {activeOption.label.toLowerCase()} yet
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Log meals in the Dashboard tab to inspect nutrient breakdowns.
                    </p>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* Insights Sub-Tab: Today's Dynamic Meal Insights + Static Nutrition Principles */
        <div className="space-y-8">
          {/* Today's / Selected Day Meal Insights */}
          <section aria-label="Selected day meal insights">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Day Meal Insights · {selectedDateHeading}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Generated live from your logged meals and workouts for {selectedDateHeading.toLowerCase()}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {dayMealInsights.map((insight) => {
                const metricClass =
                  insight.tone === 'positive'
                    ? 'text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]'
                    : insight.tone === 'caution'
                      ? 'text-amber-700 dark:text-amber-400'
                      : 'text-slate-600 dark:text-slate-300';

                return (
                  <article
                    key={insight.id}
                    className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {insight.category}
                      </span>
                      <span
                        className={`text-xs font-semibold tabular-nums ${metricClass}`}
                      >
                        {insight.metricLabel}
                      </span>
                    </div>
                    <h3 className="mt-1.5 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {insight.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {insight.summary}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {/* General / Static Insights */}
          <section aria-label="General nutrition principles">
            <div className="mb-3">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                Nutrition Foundations
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Core principles tailored to your {targets.calories.toLocaleString('en-IN')} kcal plan (BMI {bodyMetrics.bmi} · TDEE {bodyMetrics.tdee.toLocaleString('en-IN')} kcal)
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              {/* Static Card 1: Balancing Macros */}
              <article className="flex flex-col rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--accent-50)] text-[var(--accent-700)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)] shrink-0">
                    <Scale className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Balancing Macros
                  </h3>
                </div>

                <dl className="mt-4 space-y-3 border-t border-slate-100 pt-4 text-sm dark:border-slate-800">
                  <div>
                    <dt className="font-semibold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]">
                      Protein ({targets.protein}g) — Muscle Retention
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Preserves lean muscle mass in a deficit and extends fullness. Anchor meals with dal, dahi, paneer, eggs, or lean chicken.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-amber-700 dark:text-amber-400">
                      Complex Carbs &amp; Fiber ({targets.carbs}g) — Steady Energy
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Whole wheat phulkas, millets, oats, and sabzis provide sustained energy without sharp mid-afternoon crashes.
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800 dark:text-slate-200">
                      Healthy Fats ({targets.fat}g) — Hormones &amp; Vitamins
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Vital for hormone production and absorbing fat-soluble vitamins A, D, E, and K. Keep cooking oils and ghee measured.
                    </dd>
                  </div>
                </dl>
              </article>

              {/* Static Card 2: Safe Calorie Deficits */}
              <article className="flex flex-col rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400 shrink-0">
                    <ShieldCheck className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Safe Calorie Deficits
                  </h3>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Sustainable 300–500 kcal range
                    </h4>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Against your {bodyMetrics.tdee.toLocaleString('en-IN')} kcal TDEE, targeting near {bodyMetrics.suggestedCalories.toLocaleString('en-IN')} kcal drives steady fat loss while keeping workouts strong.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Avoid crash deficits &amp; muscle loss
                    </h4>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Aggressive cuts below 1,200 kcal slow metabolism, elevate hunger hormones, and risk losing lean muscle alongside fat.
                    </p>
                  </div>
                </div>
              </article>

              {/* Static Card 3: Cutting Sugar & Refined Carbs */}
              <article className="flex flex-col rounded-3xl bg-white p-6 shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400 shrink-0">
                    <Activity className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                    Cutting Sugar &amp; Refined Carbs
                  </h3>
                </div>

                <div className="mt-4 space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Prevent blood sugar &amp; insulin spikes
                    </h4>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Added sugars and maida snacks cause sharp glucose surges followed by fatigue and rebound cravings.
                    </p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Pair carbs with fiber &amp; protein
                    </h4>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Eat sabzi, dal, or dahi alongside rice and rotis to slow digestion and flatten post-meal glucose curves.
                    </p>
                  </div>
                  <div className="flex items-start gap-2 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                    <Sparkles className="mt-0.5 h-4 w-4 text-[var(--accent-600)] dark:text-[var(--accent-text-dark)] shrink-0" />
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      Swap sweetened beverages for masala chaas or unsweetened filter coffee.
                    </p>
                  </div>
                </div>
              </article>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
