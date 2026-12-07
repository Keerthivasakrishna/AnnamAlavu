import { AlertTriangle, CheckCircle2, CircleAlert, MinusCircle, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HeatmapDay } from '../types/nutrition';
import { parseDateKey } from '../utils/nutritionCalc';

interface HeatmapModalProps {
  isOpen: boolean;
  days: HeatmapDay[];
  onClose: () => void;
}

interface MonthWeekColumn {
  weekLabel: string;
  rangeLabel: string;
  cells: (HeatmapDay | null)[];
}

interface MonthGroup {
  monthKey: string;
  monthLabel: string;
  weeks: MonthWeekColumn[];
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

  const monthGroups = useMemo<MonthGroup[]>(() => {
    if (days.length === 0) return [];

    const byMonth = new Map<string, HeatmapDay[]>();
    for (const day of days) {
      const monthKey = day.dateKey.slice(0, 7);
      const list = byMonth.get(monthKey) ?? [];
      list.push(day);
      byMonth.set(monthKey, list);
    }

    const groups: MonthGroup[] = [];

    for (const [monthKey, monthDays] of byMonth.entries()) {
      const sampleDate = parseDateKey(monthDays[0].dateKey);
      const monthLabel = sampleDate.toLocaleDateString('en-IN', {
        month: 'short',
        year: 'numeric',
      });

      const weeks: MonthWeekColumn[] = [];
      let currentCells: (HeatmapDay | null)[] = Array(7).fill(null);

      for (let i = 0; i < monthDays.length; i++) {
        const day = monthDays[i];
        const parsed = parseDateKey(day.dateKey);
        const weekdayIdx = (parsed.getDay() + 6) % 7; // Mon=0..Sun=6

        if (i > 0 && weekdayIdx === 0) {
          const firstValid = currentCells.find(Boolean);
          weeks.push({
            weekLabel: `W${weeks.length + 1}`,
            rangeLabel: firstValid
              ? parseDateKey(firstValid.dateKey).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                })
              : '',
            cells: currentCells,
          });
          currentCells = Array(7).fill(null);
        }

        currentCells[weekdayIdx] = day;
      }

      if (currentCells.some(Boolean)) {
        const firstValid = currentCells.find(Boolean);
        weeks.push({
          weekLabel: `W${weeks.length + 1}`,
          rangeLabel: firstValid
            ? parseDateKey(firstValid.dateKey).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
              })
            : '',
          cells: currentCells,
        });
      }

      groups.push({ monthKey, monthLabel, weeks });
    }

    return groups;
  }, [days]);

  if (!isOpen) return null;

  const activeDay = selectedDay ?? days[days.length - 1];

  const getStatusMeta = (day: HeatmapDay) => {
    if (day.status === 'on_target') {
      const under = day.target - day.calories;
      return {
        label:
          under > 0
            ? `Within Goal (${under} kcal under)`
            : 'Exact Goal Met',
        textClass: 'text-emerald-700 dark:text-emerald-400',
        Icon: CheckCircle2,
      };
    }
    if (day.status === 'slightly_over') {
      const over = day.calories - day.target;
      return {
        label: `Slightly Over (+${over} kcal, within +200)`,
        textClass: 'text-amber-700 dark:text-amber-400',
        Icon: CircleAlert,
      };
    }
    if (day.status === 'over_limit') {
      const over = day.calories - day.target;
      return {
        label: `Over Goal (+${over} kcal, above +200)`,
        textClass: 'text-rose-700 dark:text-rose-400',
        Icon: AlertTriangle,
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
              Consistency Heatmap
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Active tracking since 6 Dec 2026 · Relative to daily calorie goal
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
                Days ≤ goal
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
              <div className="inline-flex items-start gap-4">
                <div className="pt-8 grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-slate-400 dark:text-slate-500">
                  <span className="flex h-4 items-center sm:h-[18px]">Mon</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Tue</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Wed</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Thu</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Fri</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Sat</span>
                  <span className="flex h-4 items-center sm:h-[18px]">Sun</span>
                </div>

                {monthGroups.map((month) => (
                  <div key={month.monthKey} className="space-y-1.5">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {month.monthLabel}
                    </p>
                    <div className="inline-flex gap-2">
                      {month.weeks.map((week) => (
                        <div
                          key={`${month.monthKey}-${week.weekLabel}`}
                          className="flex flex-col items-center gap-1"
                        >
                          <span
                            title={week.rangeLabel}
                            className="text-[10px] font-medium text-slate-400 dark:text-slate-500 whitespace-nowrap"
                          >
                            {week.weekLabel}
                          </span>
                          <div className="grid grid-rows-7 gap-1.5">
                            {week.cells.map((day, dIdx) => {
                              if (!day) {
                                return (
                                  <div
                                    key={`empty-${month.monthKey}-${week.weekLabel}-${dIdx}`}
                                    className="h-4 w-4 sm:h-[18px] sm:w-[18px]"
                                  />
                                );
                              }

                              const isSelected = activeDay?.dateKey === day.dateKey;
                              const colorClass =
                                day.status === 'on_target'
                                  ? 'bg-emerald-500 hover:bg-emerald-600'
                                  : day.status === 'slightly_over'
                                    ? 'bg-amber-400 hover:bg-amber-500'
                                    : day.status === 'over_limit'
                                      ? 'bg-rose-500 hover:bg-rose-600'
                                      : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600';

                              return (
                                <button
                                  key={day.dateKey}
                                  type="button"
                                  onClick={() => setSelectedDay(day)}
                                  title={`${day.label}: ${
                                    day.status === 'unlogged'
                                      ? 'Unlogged'
                                      : `${day.calories} kcal`
                                  }`}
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
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px] bg-emerald-500" />
                <span>≤ Goal</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px] bg-amber-400" />
                <span>+1 to +200 kcal</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px] bg-rose-500" />
                <span>&gt; Goal + 200</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-[3px] bg-slate-200 dark:bg-slate-700" />
                <span>Unlogged</span>
              </span>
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
                  Goal {activeDay.target.toLocaleString('en-IN')} kcal
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
