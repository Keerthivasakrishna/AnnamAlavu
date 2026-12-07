import { CheckCircle2, CircleAlert, MinusCircle, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeatmapDay } from '../types/nutrition';
import { parseDateKey } from '../utils/nutritionCalc';

interface HeatmapModalProps {
  isOpen: boolean;
  days: HeatmapDay[];
  onClose: () => void;
}

export function HeatmapModal({ isOpen, days, onClose }: HeatmapModalProps) {
  const [selectedDay, setSelectedDay] = useState<HeatmapDay | null>(null);

  useEffect(() => {
    if (isOpen && days.length > 0) {
      setSelectedDay(days[days.length - 1]);
    }
  }, [isOpen, days]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const stats = useMemo(() => {
    const onTargetCount = days.filter((d) => d.status === 'on_target').length;
    const loggedDays = days.filter((d) => d.status !== 'unlogged');
    const avgCalories =
      loggedDays.length > 0
        ? Math.round(
            loggedDays.reduce((acc, d) => acc + d.calories, 0) /
              loggedDays.length
          )
        : 0;

    let streak = 0;
    for (let i = days.length - 1; i >= 0; i--) {
      if (days[i].status !== 'unlogged') {
        streak++;
      } else if (i === days.length - 1) {
        continue;
      } else {
        break;
      }
    }

    return { onTargetCount, loggedCount: loggedDays.length, avgCalories, streak };
  }, [days]);

  const weeks = useMemo(() => {
    if (days.length === 0) return [];
    const firstDate = parseDateKey(days[0].dateKey);
    const startWeekday = (firstDate.getDay() + 6) % 7;

    const padded: (HeatmapDay | null)[] = [
      ...Array<null>(startWeekday).fill(null),
      ...days,
    ];

    const cols: (HeatmapDay | null)[][] = [];
    for (let i = 0; i < padded.length; i += 7) {
      const slice = padded.slice(i, i + 7);
      while (slice.length < 7) slice.push(null);
      cols.push(slice);
    }
    return cols;
  }, [days]);

  if (!isOpen) return null;

  const activeDay = selectedDay ?? days[days.length - 1];

  const getStatusMeta = (day: HeatmapDay) => {
    if (day.status === 'on_target') {
      return {
        label: 'Within Target',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    }
    if (day.status === 'off_target') {
      const over = day.calories > day.target;
      return {
        label: over ? 'Over Target' : 'Under Target',
        textClass: 'text-amber-700 dark:text-amber-400',
        Icon: CircleAlert,
      };
    }
    return {
      label: 'Unlogged',
      textClass: 'text-slate-500 dark:text-slate-400',
      Icon: MinusCircle,
    };
  };

  const activeMeta = activeDay ? getStatusMeta(activeDay) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="heatmap-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-w-xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 px-6 pt-3 pb-2 sm:pt-5">
          <div>
            <h2
              id="heatmap-modal-title"
              className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
            >
              90-Day Consistency
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Daily calorie adherence · Includes today&apos;s live status
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close consistency heatmap"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-5">
          <div className="grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-800/70">
            <div>
              <p className="font-display text-xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {stats.onTargetCount}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                On-target days
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.streak}d
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active streak
              </p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {stats.avgCalories.toLocaleString('en-IN')}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Avg kcal/day
              </p>
            </div>
          </div>

          <div>
            <div className="overflow-x-auto pb-2 no-scrollbar">
              <div className="inline-flex gap-1.5">
                <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  <span className="flex h-4 items-center">Mon</span>
                  <span className="h-4" />
                  <span className="flex h-4 items-center">Wed</span>
                  <span className="h-4" />
                  <span className="flex h-4 items-center">Fri</span>
                  <span className="h-4" />
                  <span className="flex h-4 items-center">Sun</span>
                </div>

                {weeks.map((week, wIdx) => (
                  <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                    {week.map((day, dIdx) => {
                      if (!day) {
                        return (
                          <div
                            key={`empty-${wIdx}-${dIdx}`}
                            className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                          />
                        );
                      }

                      const isSelected = activeDay?.dateKey === day.dateKey;
                      const colorClass =
                        day.status === 'on_target'
                          ? 'bg-emerald-500 hover:bg-emerald-600'
                          : day.status === 'off_target'
                            ? 'bg-amber-400 hover:bg-amber-500'
                            : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600';

                      return (
                        <button
                          key={day.dateKey}
                          type="button"
                          onClick={() => setSelectedDay(day)}
                          title={`${day.label}: ${day.calories} kcal`}
                          aria-label={`${day.label}: ${
                            day.status === 'unlogged'
                              ? 'Unlogged'
                              : `${day.calories} calories`
                          }`}
                          className={`h-4 w-4 rounded-[4px] transition-transform sm:h-[18px] sm:w-[18px] ${colorClass} ${
                            isSelected
                              ? 'ring-2 ring-slate-900 ring-offset-1 scale-110 dark:ring-slate-100 dark:ring-offset-slate-900'
                              : ''
                          }`}
                        />
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[3px] bg-emerald-500" />
                  <span>Within target</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[3px] bg-amber-400" />
                  <span>Over / under</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-3 w-3 rounded-[3px] bg-slate-200 dark:bg-slate-700" />
                  <span>Unlogged</span>
                </span>
              </div>
            </div>
          </div>

          {activeDay && activeMeta && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 dark:border-slate-800 dark:bg-slate-800/50">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {activeDay.isToday ? `Today · ${activeDay.label}` : activeDay.label}
                </p>
                <div
                  className={`mt-0.5 flex items-center gap-1.5 text-xs font-medium ${activeMeta.textClass}`}
                >
                  <activeMeta.Icon className="h-3.5 w-3.5 shrink-0" />
                  <span>{activeMeta.label}</span>
                </div>
              </div>

              <div className="text-right tabular-nums shrink-0">
                <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                  {activeDay.status === 'unlogged'
                    ? '—'
                    : `${activeDay.calories.toLocaleString('en-IN')} kcal`}
                </p>
                <p className="text-xs text-slate-400">
                  Target {activeDay.target.toLocaleString('en-IN')} kcal
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
