import { Plus, Trash2 } from 'lucide-react';
import { LoggedFoodEntry, MealType } from '../types/nutrition';
import { sumMacros } from '../utils/nutritionCalc';

interface MealSectionCardProps {
  meal: MealType;
  label: string;
  entries: LoggedFoodEntry[];
  showMacroDetails?: boolean;
  onAddFood: (meal: MealType) => void;
  onRemoveEntry: (meal: MealType, entryId: string) => void;
}

export function MealSectionCard({
  meal,
  label,
  entries,
  showMacroDetails = true,
  onAddFood,
  onRemoveEntry,
}: MealSectionCardProps) {
  const subtotal = sumMacros(entries);
  const hasEntries = entries.length > 0;

  return (
    <section
      aria-label={`${label} meal section`}
      className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] transition-shadow dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {label}
          </h3>
          {hasEntries ? (
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-semibold text-slate-700 dark:text-slate-200">
                {subtotal.calories} kcal
              </span>
              {showMacroDetails && (
                <>
                  <span aria-hidden="true"> · </span>
                  <span>P {Math.round(subtotal.protein)}g</span>
                  <span aria-hidden="true"> · </span>
                  <span>C {Math.round(subtotal.carbs)}g</span>
                  <span aria-hidden="true"> · </span>
                  <span>F {Math.round(subtotal.fat)}g</span>
                  <span aria-hidden="true"> · </span>
                  <span>S {Math.round(subtotal.sugar ?? 0)}g</span>
                </>
              )}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              0 kcal — No items logged
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={() => onAddFood(meal)}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-50)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-700)] transition-colors hover:bg-[var(--accent-100)] active:scale-[0.98] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Add</span>
        </button>
      </div>

      {hasEntries && (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-3.5 last:pb-0.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {entry.foodName}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {entry.portionLabel}
                  {showMacroDetails && (
                    <>
                      <span aria-hidden="true"> · </span>
                      <span>P {entry.macros.protein}g</span>
                      <span aria-hidden="true"> · </span>
                      <span>C {entry.macros.carbs}g</span>
                      <span aria-hidden="true"> · </span>
                      <span>F {entry.macros.fat}g</span>
                      <span aria-hidden="true"> · </span>
                      <span>S {entry.macros.sugar ?? 0}g</span>
                    </>
                  )}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {entry.macros.calories} kcal
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveEntry(meal, entry.id)}
                  aria-label={`Remove ${entry.foodName} from ${label}`}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-500/15 dark:hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
