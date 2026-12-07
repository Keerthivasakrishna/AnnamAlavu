import { Flame, Minus, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { WorkoutActivity, WorkoutIntensity } from '../types/nutrition';
import {
  calculateWorkoutBurn,
  getWorkoutMet,
  WORKOUT_ACTIVITIES,
  WORKOUT_INTENSITIES,
} from '../utils/nutritionCalc';

interface WorkoutLoggerModalProps {
  isOpen: boolean;
  currentWeightKg: number;
  onClose: () => void;
  onLogWorkout: (
    activity: WorkoutActivity,
    intensity: WorkoutIntensity,
    durationMinutes: number
  ) => void;
}

export function WorkoutLoggerModal({
  isOpen,
  currentWeightKg,
  onClose,
  onLogWorkout,
}: WorkoutLoggerModalProps) {
  const [activity, setActivity] = useState<WorkoutActivity>('brisk_walk');
  const [intensity, setIntensity] = useState<WorkoutIntensity>('moderate');
  const [duration, setDuration] = useState<number>(30);

  useEffect(() => {
    if (isOpen) {
      setActivity('brisk_walk');
      setIntensity('moderate');
      setDuration(30);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const met = getWorkoutMet(activity, intensity);
  const estimatedBurn = calculateWorkoutBurn(met, currentWeightKg, duration);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (duration > 0) {
      onLogWorkout(activity, intensity, duration);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="workout-logger-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pt-3 pb-2 sm:pt-5">
          <div>
            <h2
              id="workout-logger-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              Log Workout
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              MET burn estimate using your {currentWeightKg} kg body weight
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close workout logger"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
            {/* Live Estimated Burn Card */}
            <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300 shrink-0">
                  <Flame className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    Estimated Burn
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    MET {met} · {currentWeightKg} kg · {duration} min
                  </p>
                </div>
              </div>

              <div className="text-right tabular-nums shrink-0">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100">
                  {estimatedBurn}
                </span>
                <span className="ml-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  kcal
                </span>
              </div>
            </div>

            {/* Activity Selector */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Activity
              </p>
              <div className="grid grid-cols-2 gap-2">
                {WORKOUT_ACTIVITIES.map((item) => {
                  const active = activity === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivity(item.id)}
                      className={`flex min-h-[48px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition-all ${
                        active
                          ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-snug">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        MET {item.mets[intensity]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Intensity Selector */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Intensity
              </p>
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
                {WORKOUT_INTENSITIES.map((lvl) => {
                  const active = intensity === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => setIntensity(lvl.id)}
                      className={`min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                    >
                      {lvl.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Duration in Minutes */}
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                Duration (minutes)
              </p>

              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setDuration((d) => Math.max(5, d - 5))}
                  disabled={duration <= 5}
                  aria-label="Decrease duration"
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200"
                >
                  <Minus className="h-5 w-5" />
                </button>

                <div className="flex items-baseline gap-1">
                  <input
                    type="number"
                    min={1}
                    max={480}
                    value={duration}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val >= 0) {
                        setDuration(val);
                      }
                    }}
                    aria-label="Workout duration in minutes"
                    className="w-20 bg-transparent text-center font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none"
                  />
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    min
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setDuration((d) => Math.min(480, d + 5))}
                  aria-label="Increase duration"
                  className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[var(--accent-50)] text-[var(--accent-700)] transition-colors hover:bg-[var(--accent-100)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)]"
                >
                  <Plus className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2">
                {[15, 30, 45, 60, 75].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setDuration(mins)}
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold tabular-nums transition-colors ${
                      duration === mins
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {mins} min
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
            <button
              type="submit"
              disabled={duration <= 0}
              className="flex h-12 w-full items-center justify-center rounded-2xl bg-[var(--accent-600)] px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-700)] disabled:opacity-50"
            >
              Log Workout · {estimatedBurn} kcal burned
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
