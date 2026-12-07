import { Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ActivityLevel, BodyProfile, DailyTargets } from '../types/nutrition';
import { ACTIVITY_LEVEL_CONFIG, formatFullDateLabel } from '../utils/nutritionCalc';

interface GoalsBodyModalProps {
  isOpen: boolean;
  todayKey: string;
  selectedDateKey: string;
  bodyProfile: BodyProfile;
  currentWeightKg: number;
  targets: DailyTargets;
  bodyMetrics: {
    bmi: number;
    bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
    bmr: number;
    tdee: number;
    deficitDelta: number;
    suggestedCalories: number;
  };
  onClose: () => void;
  onLogWeight: (weightKg: number, dateKey: string) => void;
  onUpdateBodySettings: (updates: {
    heightCm?: number;
    activityLevel?: ActivityLevel;
    useSmartDeficit?: boolean;
  }) => void;
  onOverrideCalorieTarget: (calories: number) => void;
  onOverrideSugarTarget?: (sugarGrams: number) => void;
}

export function GoalsBodyModal({
  isOpen,
  todayKey,
  selectedDateKey,
  bodyProfile,
  currentWeightKg,
  targets,
  bodyMetrics,
  onClose,
  onLogWeight,
  onUpdateBodySettings,
  onOverrideCalorieTarget,
  onOverrideSugarTarget,
}: GoalsBodyModalProps) {
  const [weightInput, setWeightInput] = useState(String(currentWeightKg));
  const [weightDate, setWeightDate] = useState(selectedDateKey || todayKey);
  const [heightInput, setHeightInput] = useState(String(bodyProfile.heightCm));
  const [manualCalInput, setManualCalInput] = useState(String(targets.calories));
  const [manualSugarInput, setManualSugarInput] = useState(String(targets.sugar));

  useEffect(() => {
    if (isOpen) {
      setWeightInput(String(currentWeightKg));
      setWeightDate(selectedDateKey || todayKey);
      setHeightInput(String(bodyProfile.heightCm));
      setManualCalInput(String(targets.calories));
      setManualSugarInput(String(targets.sugar));
    }
  }, [
    isOpen,
    currentWeightKg,
    selectedDateKey,
    todayKey,
    bodyProfile.heightCm,
    targets.calories,
    targets.sugar,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sortedHistory = [...bodyProfile.weightHistory].sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey)
  );
  const oldestEntry = sortedHistory[sortedHistory.length - 1];
  const weightTrendDelta =
    oldestEntry && sortedHistory.length > 1
      ? Number((currentWeightKg - oldestEntry.weightKg).toFixed(1))
      : 0;

  const bmiTextClass =
    bodyMetrics.bmiCategory === 'Normal'
      ? 'text-emerald-700 dark:text-emerald-400'
      : bodyMetrics.bmiCategory === 'Underweight'
        ? 'text-sky-700 dark:text-sky-400'
        : 'text-amber-700 dark:text-amber-400';

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightInput);
    if (!Number.isNaN(parsed) && parsed >= 30 && parsed <= 250) {
      onLogWeight(parsed, weightDate || todayKey);
    }
  };

  const handleHeightCommit = () => {
    const parsed = Number(heightInput);
    if (!Number.isNaN(parsed) && parsed >= 110 && parsed <= 230) {
      if (parsed !== bodyProfile.heightCm) {
        onUpdateBodySettings({ heightCm: Math.round(parsed) });
      }
    } else {
      setHeightInput(String(bodyProfile.heightCm));
    }
  };

  const handleManualCaloriesApply = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualCalInput);
    if (!Number.isNaN(parsed) && parsed >= 800 && parsed <= 6000) {
      onOverrideCalorieTarget(parsed);
    }
  };

  const handleManualSugarApply = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(manualSugarInput);
    if (!Number.isNaN(parsed) && parsed >= 10 && parsed <= 200 && onOverrideSugarTarget) {
      onOverrideSugarTarget(parsed);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="goals-body-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-w-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pt-3 pb-2 sm:pt-5">
          <div>
            <h2
              id="goals-body-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Goals &amp; Weight / Body
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              BMI, BMR/TDEE deficit, weight log, and dynamic macro targets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close goals and body modal"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
          {/* Live BMI, BMR/TDEE & Smart Deficit Summary */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Current Weight
              </p>
              <p className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {currentWeightKg} kg
              </p>
              {sortedHistory.length > 1 && (
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {weightTrendDelta > 0
                    ? `+${weightTrendDelta} kg`
                    : `${weightTrendDelta} kg`}{' '}
                  trend
                </p>
              )}
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Live BMI
              </p>
              <p
                className={`mt-0.5 font-display text-xl font-bold tabular-nums ${bmiTextClass}`}
              >
                {bodyMetrics.bmi}
              </p>
              <p className={`text-[11px] font-semibold ${bmiTextClass}`}>
                {bodyMetrics.bmiCategory}
              </p>
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Suggested Deficit
              </p>
              <p className="mt-0.5 font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {bodyMetrics.suggestedCalories.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                TDEE {bodyMetrics.tdee} ({bodyMetrics.deficitDelta >= 0 ? `+${bodyMetrics.deficitDelta}` : bodyMetrics.deficitDelta})
              </p>
            </div>
          </div>

          {/* Log Weight with Date */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Log Weight
            </p>
            <form onSubmit={handleWeightSubmit} className="grid grid-cols-12 gap-2">
              <div className="col-span-4">
                <label
                  htmlFor="modal-weight-input"
                  className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Weight (kg)
                </label>
                <input
                  id="modal-weight-input"
                  type="number"
                  step="0.1"
                  min={30}
                  max={250}
                  value={weightInput}
                  onChange={(e) => setWeightInput(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-900 tabular-nums focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="col-span-5">
                <label
                  htmlFor="modal-weight-date"
                  className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400"
                >
                  Date
                </label>
                <input
                  id="modal-weight-date"
                  type="date"
                  value={weightDate}
                  onChange={(e) => setWeightDate(e.target.value)}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-900 tabular-nums focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div className="col-span-3 flex items-end">
                <button
                  type="submit"
                  className="h-11 w-full rounded-xl bg-[var(--accent-600)] px-3 text-xs font-semibold text-white transition-colors hover:bg-[var(--accent-700)]"
                >
                  Log
                </button>
              </div>
            </form>
          </div>

          {/* Height & Lifestyle Activity Level */}
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <label
                  htmlFor="modal-height-input"
                  className="block text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  Height (cm)
                </label>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Estimated BMR: {bodyMetrics.bmr.toLocaleString('en-IN')} kcal/day
                </p>
              </div>
              <input
                id="modal-height-input"
                type="number"
                min={110}
                max={230}
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
                onBlur={handleHeightCommit}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.currentTarget.blur();
                  }
                }}
                className="h-11 w-28 rounded-xl border border-slate-200 bg-slate-50 px-3 text-right text-sm font-semibold text-slate-900 tabular-nums focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Lifestyle Activity Level
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {ACTIVITY_LEVEL_CONFIG.map((act) => {
                  const active = bodyProfile.activityLevel === act.id;
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() =>
                        onUpdateBodySettings({ activityLevel: act.id })
                      }
                      className={`flex min-h-[52px] flex-col items-start justify-center rounded-2xl border px-3 py-2 text-left transition-all ${
                        active
                          ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-semibold">{act.label}</span>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400">
                        {act.multiplier}× BMR
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Calorie Target Override & Live Recalculated Macros */}
          <div className="rounded-2xl border border-slate-200/80 p-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Daily Food Calorie Target
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {bodyProfile.useSmartDeficit
                    ? 'Auto-synced with smart deficit'
                    : 'Manual override active (auto-recalculates macros)'}
                </p>
              </div>
              {!bodyProfile.useSmartDeficit && (
                <button
                  type="button"
                  onClick={() => onUpdateBodySettings({ useSmartDeficit: true })}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] hover:underline whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Use smart ({bodyMetrics.suggestedCalories})</span>
                </button>
              )}
            </div>

            <form
              onSubmit={handleManualCaloriesApply}
              className="mt-3 flex items-center gap-2"
            >
              <input
                type="number"
                min={800}
                max={6000}
                step={25}
                aria-label="Manual daily calorie target"
                value={manualCalInput}
                onChange={(e) => setManualCalInput(e.target.value)}
                className="h-11 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 font-display text-base font-bold text-slate-900 tabular-nums focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="submit"
                className="h-11 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 whitespace-nowrap"
              >
                Apply Override
              </button>
            </form>

            {/* Live Active Macro Targets Readout */}
            <div className="mt-3 grid grid-cols-4 gap-2 border-t border-slate-100 pt-3 text-center dark:border-slate-800">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Protein Target
                </p>
                <p className="text-sm font-bold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] tabular-nums">
                  {targets.protein}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Carbs Target
                </p>
                <p className="text-sm font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {targets.carbs}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Fat Target
                </p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {targets.fat}g
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Sugar Limit
                </p>
                <p className="text-sm font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {targets.sugar}g
                </p>
              </div>
            </div>

            {onOverrideSugarTarget && (
              <form
                onSubmit={handleManualSugarApply}
                className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-slate-800"
              >
                <label
                  htmlFor="modal-sugar-limit-input"
                  className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap"
                >
                  Daily Sugar Limit (g)
                </label>
                <input
                  id="modal-sugar-limit-input"
                  type="number"
                  min={10}
                  max={200}
                  step={1}
                  value={manualSugarInput}
                  onChange={(e) => setManualSugarInput(e.target.value)}
                  className="h-9 w-20 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-center text-xs font-bold text-slate-900 tabular-nums focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <button
                  type="submit"
                  className="ml-auto h-9 rounded-xl bg-slate-100 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
                >
                  Set Limit
                </button>
              </form>
            )}
          </div>

          {/* Weight History List */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
              Weight History ({sortedHistory.length})
            </p>
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 px-4 dark:divide-slate-800 dark:border-slate-800 max-h-44 overflow-y-auto">
              {sortedHistory.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <span className="text-slate-600 dark:text-slate-400">
                    {formatFullDateLabel(entry.dateKey)}
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {entry.weightKg} kg
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
