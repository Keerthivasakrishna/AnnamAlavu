import { Plus, Trash2 } from 'lucide-react';
import { WorkoutEntry } from '../types/nutrition';

interface WorkoutSectionCardProps {
  workouts: WorkoutEntry[];
  totalBurnCalories: number;
  onOpenLogger: () => void;
  onRemoveWorkout: (id: string) => void;
}

export function WorkoutSectionCard({
  workouts,
  totalBurnCalories,
  onOpenLogger,
  onRemoveWorkout,
}: WorkoutSectionCardProps) {
  const totalMinutes = workouts.reduce((sum, w) => sum + w.durationMinutes, 0);
  const hasWorkouts = workouts.length > 0;

  return (
    <section
      aria-label="Workouts and activity"
      className="rounded-2xl bg-white p-5 shadow-[0_2px_12px_rgba(15,23,42,0.04)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Workouts &amp; Movement
          </h3>
          {hasWorkouts ? (
            <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
              <span className="font-semibold text-amber-600 dark:text-amber-400">
                {totalBurnCalories} kcal burned
              </span>
              <span aria-hidden="true"> · </span>
              <span>{totalMinutes} min total</span>
              <span aria-hidden="true"> · </span>
              <span>Separate from food target</span>
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500 tabular-nums">
              0 kcal burned — No workouts logged
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenLogger}
          className="flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[var(--accent-50)] px-3.5 py-2 text-sm font-semibold text-[var(--accent-700)] transition-colors hover:bg-[var(--accent-100)] active:scale-[0.98] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Log Workout</span>
        </button>
      </div>

      {hasWorkouts && (
        <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
          {workouts.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-3.5 last:pb-0.5"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {entry.activityLabel}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400 capitalize tabular-nums">
                  {entry.intensity}
                  <span aria-hidden="true"> · </span>
                  {entry.durationMinutes} min
                  <span aria-hidden="true"> · </span>
                  MET {entry.met}
                </p>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <span className="text-sm font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                  −{entry.caloriesBurned} kcal
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveWorkout(entry.id)}
                  aria-label={`Remove ${entry.activityLabel}`}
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
