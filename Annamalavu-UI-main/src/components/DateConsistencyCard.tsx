import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { HeatmapDay } from '../types/nutrition';
import { formatDateHeading } from '../utils/nutritionCalc';

interface DateConsistencyCardProps {
  selectedDateKey: string;
  todayKey: string;
  minDateKey?: string;
  heatmapDays: HeatmapDay[];
  onTargetDaysLast30: number;
  onStepDate: (deltaDays: number) => void;
  onJumpToToday: () => void;
  onOpenHeatmap: () => void;
  className?: string;
}

export function DateConsistencyCard({
  selectedDateKey,
  todayKey,
  minDateKey,
  heatmapDays,
  onTargetDaysLast30,
  onStepDate,
  onJumpToToday,
  onOpenHeatmap,
  className = '',
}: DateConsistencyCardProps) {
  const isToday = selectedDateKey === todayKey;
  const isAtMinDate = Boolean(minDateKey && selectedDateKey <= minDateKey);

  return (
    <section
      aria-label="Date switcher and 90-day consistency"
      className={`overflow-hidden rounded-3xl bg-white shadow-[0_2px_16px_rgba(15,23,42,0.05)] dark:border dark:border-slate-800 dark:bg-slate-900 dark:shadow-none ${className}`}
    >
      {/* Top half: Day Switcher (< Today >) */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-2.5"
        role="group"
        aria-label="Date navigation"
      >
        <button
          type="button"
          onClick={() => onStepDate(-1)}
          disabled={isAtMinDate}
          aria-label="Previous day"
          title={isAtMinDate ? `Tracking starts ${minDateKey}` : 'Previous day'}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onJumpToToday}
          disabled={isToday}
          title={isToday ? 'Viewing today' : 'Jump back to today'}
          className="flex min-w-0 flex-1 flex-col items-center justify-center rounded-xl px-2 py-1 text-center transition-colors hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent dark:hover:bg-slate-800/60"
        >
          <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 sm:text-base">
            {formatDateHeading(selectedDateKey, todayKey)}
          </span>
          {!isToday && (
            <span className="text-[11px] font-medium text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]">
              Tap to jump to Today
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onStepDate(1)}
          aria-label="Next day"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Bottom half: Active Consistency & Heatmap trigger */}
      <button
        type="button"
        onClick={onOpenHeatmap}
        aria-label="Open consistency heatmap since December 6, 2026"
        className="flex w-full items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-left transition-colors hover:bg-slate-50/80 dark:border-slate-800 dark:hover:bg-slate-800/60"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-50)] text-[var(--accent-700)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)]">
            <CalendarDays className="h-[18px] w-[18px]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Consistency · Since 6 Dec
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {onTargetDaysLast30} of {Math.max(heatmapDays.length, 1)} days ≤ goal
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1" aria-hidden="true">
          {heatmapDays.slice(-7).map((day) => (
            <span
              key={day.dateKey}
              className={`h-3 w-3 rounded-[3px] ${
                day.status === 'on_target'
                  ? 'bg-emerald-500'
                  : day.status === 'slightly_over'
                    ? 'bg-amber-400'
                    : day.status === 'over_limit'
                      ? 'bg-rose-500'
                      : 'bg-slate-200 dark:bg-slate-700'
              }`}
            />
          ))}
        </div>
      </button>
    </section>
  );
}
