/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Check, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { CalorieMacroSummary } from './components/CalorieMacroSummary';
import { DailyNutritionView } from './components/DailyNutritionView';
import { DateConsistencyCard } from './components/DateConsistencyCard';
import { GoalsBodyModal } from './components/GoalsBodyModal';
import { Header } from './components/Header';
import { HeatmapModal } from './components/HeatmapModal';
import { MealSectionCard } from './components/MealSectionCard';
import { PortionSelectorSheet } from './components/PortionSelectorSheet';
import { SearchFoodModal } from './components/SearchFoodModal';
import { SettingsModal } from './components/SettingsModal';
import { WorkoutLoggerModal } from './components/WorkoutLoggerModal';
import { WorkoutSectionCard } from './components/WorkoutSectionCard';
import { useNutritionStore } from './hooks/useNutritionStore';
import {
  AppTab,
  FoodItem,
  MealType,
  PortionSelection,
  WorkoutActivity,
  WorkoutIntensity,
} from './types/nutrition';
import {
  formatFullDateLabel,
  getGreetingAndAdvice,
  MEAL_CONFIG,
  WORKOUT_ACTIVITIES,
} from './utils/nutritionCalc';

export default function App() {
  const {
    todayKey,
    trackingStartDateKey,
    selectedDateKey,
    stepDate,
    jumpToToday,
    targets,
    currentDayLog,
    currentDayWorkouts,
    dayTotals,
    workoutBurnCalories,
    netCalories,
    dayMicronutrients,
    recentFoods,
    heatmapDays,
    bodyProfile,
    currentWeightKg,
    bodyMetrics,
    preferences,
    lastSavedAt,
    addFoodEntry,
    removeFoodEntry,
    addWorkoutEntry,
    removeWorkoutEntry,
    logWeight,
    updateBodySettings,
    overrideCalorieTarget,
    overrideSugarTarget,
    updatePreferences,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  } = useNutritionStore();

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [tipOffset, setTipOffset] = useState(0);
  const [activeMealForSearch, setActiveMealForSearch] =
    useState<MealType | null>(null);
  const [selectedFoodForPortion, setSelectedFoodForPortion] = useState<{
    food: FoodItem;
    meal: MealType;
  } | null>(null);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [isGoalsBodyOpen, setIsGoalsBodyOpen] = useState(false);
  const [isHeatmapOpen, setIsHeatmapOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 2400);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const handleOpenSearch = (meal: MealType) => {
    setSelectedFoodForPortion(null);
    setActiveMealForSearch(meal);
  };

  const handleSelectFood = (food: FoodItem) => {
    if (!activeMealForSearch) return;
    setSelectedFoodForPortion({ food, meal: activeMealForSearch });
    setActiveMealForSearch(null);
  };

  const handleBackToSearch = () => {
    if (!selectedFoodForPortion) return;
    const meal = selectedFoodForPortion.meal;
    setSelectedFoodForPortion(null);
    setActiveMealForSearch(meal);
  };

  const handleConfirmAddFood = (
    food: FoodItem,
    meal: MealType,
    selection: PortionSelection
  ) => {
    addFoodEntry(food, meal, selection);
    const mealLabel =
      MEAL_CONFIG.find((m) => m.id === meal)?.label ?? 'Meal';
    setSelectedFoodForPortion(null);
    setActiveMealForSearch(null);
    setToastMessage(`Added ${food.name} to ${mealLabel}`);
  };

  const handleLogWorkout = (
    activity: WorkoutActivity,
    intensity: WorkoutIntensity,
    durationMinutes: number
  ) => {
    addWorkoutEntry(activity, intensity, durationMinutes);
    const label =
      WORKOUT_ACTIVITIES.find((a) => a.id === activity)?.label ?? 'Workout';
    setToastMessage(`Logged ${durationMinutes} min ${label}`);
  };

  const onTargetDaysLast30 = heatmapDays
    .slice(-30)
    .filter((d) => d.status === 'on_target').length;

  const { greeting, mealContext, tip } = getGreetingAndAdvice(
    preferences.name,
    new Date().getHours(),
    tipOffset
  );

  return (
    <div
      id="top"
      className="min-h-screen overflow-x-hidden bg-[#F8FAFC] text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100"
    >
      <Header
        onJumpToToday={jumpToToday}
        onOpenGoalsBody={() => setIsGoalsBodyOpen(true)}
        onOpenHeatmap={() => setIsHeatmapOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <main className="mx-auto max-w-5xl px-4 pt-5 pb-12 sm:px-6 lg:py-8">
        {/* Top Row: Personalized Greeting & Navigation Tabs */}
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {greeting}
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {formatFullDateLabel(selectedDateKey)}
              <span aria-hidden="true"> · </span>
              <span>{mealContext}</span>
            </p>
          </div>

          <nav
            aria-label="Primary view switcher"
            className="inline-flex w-full rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-900 dark:border dark:border-slate-800 sm:w-auto shrink-0"
          >
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`min-h-[40px] flex-1 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:flex-none ${
                activeTab === 'dashboard'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('nutrition')}
              className={`min-h-[40px] flex-1 rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap sm:flex-none ${
                activeTab === 'nutrition'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              Daily Nutrition
            </button>
          </nav>
        </div>

        {/* Concise Mindful Eating Tip */}
        {preferences.showMindfulTips && (
          <div className="mb-5 flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] dark:bg-slate-900 dark:shadow-none dark:border dark:border-slate-800">
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <span className="font-semibold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)]">
                Mindful tip:{' '}
              </span>
              {tip}
            </p>
            <button
              type="button"
              onClick={() => setTipOffset((prev) => prev + 1)}
              aria-label="Next mindful eating tip"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 shrink-0"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {activeTab === 'dashboard' ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start lg:gap-6">
            {/* Left Column: Calorie & Macro Summary + Date Switcher & 90-Day Consistency */}
            <div className="space-y-4 lg:sticky lg:top-20 lg:col-span-5">
              <CalorieMacroSummary
                consumed={dayTotals}
                workoutBurnCalories={workoutBurnCalories}
                netCalories={netCalories}
                targets={targets}
                onEditGoals={() => setIsGoalsBodyOpen(true)}
              />

              <DateConsistencyCard
                selectedDateKey={selectedDateKey}
                todayKey={todayKey}
                minDateKey={trackingStartDateKey}
                heatmapDays={heatmapDays}
                onTargetDaysLast30={onTargetDaysLast30}
                onStepDate={stepDate}
                onJumpToToday={jumpToToday}
                onOpenHeatmap={() => setIsHeatmapOpen(true)}
              />
            </div>

            {/* Right Column: 4 Meal Sections + Workouts & Movement */}
            <div className="space-y-4 lg:col-span-7">
              {MEAL_CONFIG.map((mealCfg) => (
                <MealSectionCard
                  key={mealCfg.id}
                  meal={mealCfg.id}
                  label={mealCfg.label}
                  entries={currentDayLog[mealCfg.id]}
                  showMacroDetails={preferences.showMealMacroDetails}
                  onAddFood={handleOpenSearch}
                  onRemoveEntry={removeFoodEntry}
                />
              ))}

              <WorkoutSectionCard
                workouts={currentDayWorkouts}
                totalBurnCalories={workoutBurnCalories}
                onOpenLogger={() => setIsWorkoutModalOpen(true)}
                onRemoveWorkout={removeWorkoutEntry}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <DateConsistencyCard
              selectedDateKey={selectedDateKey}
              todayKey={todayKey}
              minDateKey={trackingStartDateKey}
              heatmapDays={heatmapDays}
              onTargetDaysLast30={onTargetDaysLast30}
              onStepDate={stepDate}
              onJumpToToday={jumpToToday}
              onOpenHeatmap={() => setIsHeatmapOpen(true)}
              className="sm:max-w-md"
            />

            <DailyNutritionView
              selectedDateKey={selectedDateKey}
              todayKey={todayKey}
              currentDayLog={currentDayLog}
              currentDayWorkouts={currentDayWorkouts}
              dayTotals={dayTotals}
              targets={targets}
              dayMicronutrients={dayMicronutrients}
              bodyMetrics={bodyMetrics}
              currentWeightKg={currentWeightKg}
            />
          </div>
        )}
      </main>

      {/* Modals & Sheets */}
      <SearchFoodModal
        meal={activeMealForSearch}
        recentFoods={recentFoods}
        onClose={() => setActiveMealForSearch(null)}
        onSelectFood={handleSelectFood}
      />

      <PortionSelectorSheet
        food={selectedFoodForPortion?.food ?? null}
        meal={selectedFoodForPortion?.meal ?? null}
        preferences={preferences}
        onBack={handleBackToSearch}
        onClose={() => setSelectedFoodForPortion(null)}
        onConfirmAdd={handleConfirmAddFood}
      />

      <WorkoutLoggerModal
        isOpen={isWorkoutModalOpen}
        currentWeightKg={currentWeightKg}
        onClose={() => setIsWorkoutModalOpen(false)}
        onLogWorkout={handleLogWorkout}
      />

      <GoalsBodyModal
        isOpen={isGoalsBodyOpen}
        todayKey={todayKey}
        selectedDateKey={selectedDateKey}
        bodyProfile={bodyProfile}
        currentWeightKg={currentWeightKg}
        targets={targets}
        bodyMetrics={bodyMetrics}
        onClose={() => setIsGoalsBodyOpen(false)}
        onLogWeight={(w, date) => {
          logWeight(w, date);
          setToastMessage(`Logged ${w} kg & updated targets`);
        }}
        onUpdateBodySettings={updateBodySettings}
        onOverrideCalorieTarget={(kcal) => {
          overrideCalorieTarget(kcal);
          setToastMessage(`Target set to ${kcal} kcal & macros updated`);
        }}
        onOverrideSugarTarget={(sugarG) => {
          overrideSugarTarget(sugarG);
          setToastMessage(`Daily sugar limit set to ${sugarG}g`);
        }}
      />

      <HeatmapModal
        isOpen={isHeatmapOpen}
        days={heatmapDays}
        onClose={() => setIsHeatmapOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        preferences={preferences}
        lastSavedAt={lastSavedAt}
        onClose={() => setIsSettingsOpen(false)}
        onUpdatePreferences={(next) => {
          updatePreferences(next);
          if (next.name !== undefined) {
            setToastMessage('Settings saved');
          }
        }}
        onExportBackup={exportBackupJson}
        onImportBackup={(json) => {
          const ok = importBackupJson(json);
          if (ok) setToastMessage('Backup restored');
          return ok;
        }}
        onResetAllData={() => {
          resetAllData();
          setToastMessage('All data cleared & reset');
        }}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-slate-900 px-4 py-3 text-xs font-semibold text-white shadow-lg dark:bg-slate-100 dark:text-slate-900"
        >
          <Check className="h-4 w-4 text-emerald-400 dark:text-emerald-600 shrink-0" />
          <span className="whitespace-nowrap">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
