import { useCallback, useEffect, useMemo, useState } from 'react';
import { findFoodById } from '../data/indianFoods';
import {
  buildInitialBodyProfile,
  buildInitialLogs,
  buildInitialWorkouts,
  DEFAULT_PREFERENCES,
  getInitialTargetsFromProfile,
  INITIAL_RECENT_FOOD_IDS,
} from '../data/initialState';
import {
  ActivityLevel,
  BodyProfile,
  DailyTargets,
  DayLog,
  FoodItem,
  LoggedFoodEntry,
  MealType,
  PortionSelection,
  UserPreferences,
  WorkoutActivity,
  WorkoutEntry,
  WorkoutIntensity,
} from '../types/nutrition';
import {
  build90DayHeatmap,
  calculateBodyMetrics,
  calculateWorkoutBurn,
  computeMacrosForGrams,
  computeMicronutrientsForGrams,
  computePortionGrams,
  createEmptyDayLog,
  formatDateKey,
  formatPortionLabel,
  getWorkoutMet,
  recalculateDynamicMacros,
  shiftDateKey,
  sumDayMacros,
  sumDayMicronutrients,
  WORKOUT_ACTIVITIES,
} from '../utils/nutritionCalc';

const STORAGE_KEY = 'annam_alavu_state_v1';
const LEGACY_STORAGE_KEYS = ['nutridesi_state_v3', 'nutridesi_state_v2'];

interface PersistedState {
  version?: number;
  targets: DailyTargets;
  logsByDate: Record<string, DayLog>;
  workoutsByDate: Record<string, WorkoutEntry[]>;
  recentFoodIds: string[];
  bodyProfile: BodyProfile;
  preferences: UserPreferences;
}

function loadInitialState(todayKey: string): PersistedState {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ||
      LEGACY_STORAGE_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        parsed.targets &&
        parsed.logsByDate &&
        Array.isArray(parsed.recentFoodIds) &&
        parsed.bodyProfile &&
        parsed.preferences
      ) {
        const isPreV2 = (parsed.version ?? 0) < 2;
        return {
          version: 2,
          targets: parsed.targets,
          logsByDate: parsed.logsByDate,
          workoutsByDate:
            parsed.workoutsByDate ?? buildInitialWorkouts(todayKey),
          recentFoodIds: parsed.recentFoodIds,
          bodyProfile: parsed.bodyProfile,
          preferences: {
            ...DEFAULT_PREFERENCES,
            ...parsed.preferences,
            ...(isPreV2 ? { showMindfulTips: false } : {}),
          },
        };
      }
    }
  } catch {
    // Fallback cleanly to initial seed state
  }

  const bodyProfile = buildInitialBodyProfile(todayKey);
  return {
    version: 2,
    targets: getInitialTargetsFromProfile(bodyProfile),
    logsByDate: buildInitialLogs(todayKey),
    workoutsByDate: buildInitialWorkouts(todayKey),
    recentFoodIds: INITIAL_RECENT_FOOD_IDS,
    bodyProfile,
    preferences: DEFAULT_PREFERENCES,
  };
}

export function useNutritionStore() {
  const todayKey = useMemo(() => formatDateKey(new Date()), []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(todayKey);

  const [state, setState] = useState<PersistedState>(() =>
    loadInitialState(todayKey)
  );

  useEffect(() => {
    const root = document.documentElement;
    if (state.preferences.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', state.preferences.accent);
  }, [state.preferences.theme, state.preferences.accent]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const currentDayLog: DayLog = useMemo(() => {
    return state.logsByDate[selectedDateKey] ?? createEmptyDayLog();
  }, [state.logsByDate, selectedDateKey]);

  const currentDayWorkouts: WorkoutEntry[] = useMemo(() => {
    return state.workoutsByDate[selectedDateKey] ?? [];
  }, [state.workoutsByDate, selectedDateKey]);

  const dayTotals = useMemo(() => sumDayMacros(currentDayLog), [currentDayLog]);

  const workoutBurnCalories = useMemo(() => {
    return currentDayWorkouts.reduce(
      (sum, item) => sum + item.caloriesBurned,
      0
    );
  }, [currentDayWorkouts]);

  const netCalories = useMemo(() => {
    return dayTotals.calories - workoutBurnCalories;
  }, [dayTotals.calories, workoutBurnCalories]);

  const dayMicronutrients = useMemo(
    () => sumDayMicronutrients(currentDayLog, findFoodById),
    [currentDayLog]
  );

  const recentFoods: FoodItem[] = useMemo(() => {
    return state.recentFoodIds
      .map((id) => findFoodById(id))
      .filter((item): item is FoodItem => Boolean(item))
      .slice(0, 6);
  }, [state.recentFoodIds]);

  const heatmapDays = useMemo(() => {
    return build90DayHeatmap(todayKey, state.targets.calories, state.logsByDate);
  }, [todayKey, state.targets.calories, state.logsByDate]);

  const currentWeightKg = useMemo(() => {
    const sorted = [...state.bodyProfile.weightHistory].sort((a, b) =>
      a.dateKey.localeCompare(b.dateKey)
    );
    return sorted[sorted.length - 1]?.weightKg ?? 70;
  }, [state.bodyProfile.weightHistory]);

  const bodyMetrics = useMemo(() => {
    return calculateBodyMetrics(
      currentWeightKg,
      state.bodyProfile.heightCm,
      state.bodyProfile.activityLevel
    );
  }, [
    currentWeightKg,
    state.bodyProfile.heightCm,
    state.bodyProfile.activityLevel,
  ]);

  const stepDate = useCallback((deltaDays: number) => {
    setSelectedDateKey((prev) => shiftDateKey(prev, deltaDays));
  }, []);

  const jumpToToday = useCallback(() => {
    setSelectedDateKey(todayKey);
  }, [todayKey]);

  const addFoodEntry = useCallback(
    (food: FoodItem, meal: MealType, selection: PortionSelection) => {
      const totalGrams = computePortionGrams(food, selection);
      const macros = computeMacrosForGrams(
        food,
        totalGrams,
        selection.oilLevel
      );
      const micros = computeMicronutrientsForGrams(food, totalGrams);
      const portionLabel = formatPortionLabel(food, selection, totalGrams);

      const newEntry: LoggedFoodEntry = {
        id: `entry-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        foodId: food.id,
        foodName: food.name,
        meal,
        portionLabel,
        totalGrams,
        oilLevel: selection.oilLevel,
        macros,
        micros,
        loggedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const existingDay =
          prev.logsByDate[selectedDateKey] ?? createEmptyDayLog();
        const updatedDay: DayLog = {
          ...existingDay,
          [meal]: [...existingDay[meal], newEntry],
        };

        const updatedRecent = [
          food.id,
          ...prev.recentFoodIds.filter((id) => id !== food.id),
        ].slice(0, 6);

        return {
          ...prev,
          logsByDate: {
            ...prev.logsByDate,
            [selectedDateKey]: updatedDay,
          },
          recentFoodIds: updatedRecent,
        };
      });
    },
    [selectedDateKey]
  );

  const removeFoodEntry = useCallback(
    (meal: MealType, entryId: string) => {
      setState((prev) => {
        const existingDay = prev.logsByDate[selectedDateKey];
        if (!existingDay) return prev;

        const updatedDay: DayLog = {
          ...existingDay,
          [meal]: existingDay[meal].filter((entry) => entry.id !== entryId),
        };

        return {
          ...prev,
          logsByDate: {
            ...prev.logsByDate,
            [selectedDateKey]: updatedDay,
          },
        };
      });
    },
    [selectedDateKey]
  );

  const addWorkoutEntry = useCallback(
    (
      activity: WorkoutActivity,
      intensity: WorkoutIntensity,
      durationMinutes: number
    ) => {
      const cleanMinutes = Math.max(1, Math.round(durationMinutes));
      const met = getWorkoutMet(activity, intensity);
      const activityLabel =
        WORKOUT_ACTIVITIES.find((a) => a.id === activity)?.label ?? activity;
      const caloriesBurned = calculateWorkoutBurn(
        met,
        currentWeightKg,
        cleanMinutes
      );

      const entry: WorkoutEntry = {
        id: `workout-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        activity,
        activityLabel,
        intensity,
        durationMinutes: cleanMinutes,
        met,
        caloriesBurned,
        loggedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const existing = prev.workoutsByDate[selectedDateKey] ?? [];
        return {
          ...prev,
          workoutsByDate: {
            ...prev.workoutsByDate,
            [selectedDateKey]: [...existing, entry],
          },
        };
      });
    },
    [selectedDateKey, currentWeightKg]
  );

  const removeWorkoutEntry = useCallback(
    (workoutId: string) => {
      setState((prev) => {
        const existing = prev.workoutsByDate[selectedDateKey] ?? [];
        return {
          ...prev,
          workoutsByDate: {
            ...prev.workoutsByDate,
            [selectedDateKey]: existing.filter((w) => w.id !== workoutId),
          },
        };
      });
    },
    [selectedDateKey]
  );

  const logWeight = useCallback((weightKg: number, dateKey: string) => {
    const cleanWeight = Number(Math.max(30, Math.min(250, weightKg)).toFixed(1));

    setState((prev) => {
      const filtered = prev.bodyProfile.weightHistory.filter(
        (w) => w.dateKey !== dateKey
      );
      const nextHistory = [
        ...filtered,
        { id: `w-${Date.now()}`, dateKey, weightKg: cleanWeight },
      ].sort((a, b) => a.dateKey.localeCompare(b.dateKey));

      const latestWeight =
        nextHistory[nextHistory.length - 1]?.weightKg ?? cleanWeight;
      const nextMetrics = calculateBodyMetrics(
        latestWeight,
        prev.bodyProfile.heightCm,
        prev.bodyProfile.activityLevel
      );

      const nextCalories = prev.bodyProfile.useSmartDeficit
        ? nextMetrics.suggestedCalories
        : prev.targets.calories;

      const nextTargets = recalculateDynamicMacros(
        nextCalories,
        latestWeight,
        prev.bodyProfile.activityLevel
      );

      return {
        ...prev,
        bodyProfile: {
          ...prev.bodyProfile,
          weightHistory: nextHistory,
        },
        targets: nextTargets,
      };
    });
  }, []);

  const updateBodySettings = useCallback(
    (updates: {
      heightCm?: number;
      activityLevel?: ActivityLevel;
      useSmartDeficit?: boolean;
    }) => {
      setState((prev) => {
        const nextHeight = updates.heightCm ?? prev.bodyProfile.heightCm;
        const nextActivity =
          updates.activityLevel ?? prev.bodyProfile.activityLevel;
        const nextUseSmart =
          updates.useSmartDeficit ?? prev.bodyProfile.useSmartDeficit;

        const sorted = [...prev.bodyProfile.weightHistory].sort((a, b) =>
          a.dateKey.localeCompare(b.dateKey)
        );
        const latestWeight = sorted[sorted.length - 1]?.weightKg ?? 70;

        const nextMetrics = calculateBodyMetrics(
          latestWeight,
          nextHeight,
          nextActivity
        );

        const nextCalories = nextUseSmart
          ? nextMetrics.suggestedCalories
          : prev.targets.calories;

        const nextTargets = recalculateDynamicMacros(
          nextCalories,
          latestWeight,
          nextActivity
        );

        return {
          ...prev,
          bodyProfile: {
            ...prev.bodyProfile,
            heightCm: nextHeight,
            activityLevel: nextActivity,
            useSmartDeficit: nextUseSmart,
          },
          targets: nextTargets,
        };
      });
    },
    []
  );

  const overrideCalorieTarget = useCallback((calories: number) => {
    const cleanCalories = Math.max(800, Math.round(calories));
    setState((prev) => {
      const sorted = [...prev.bodyProfile.weightHistory].sort((a, b) =>
        a.dateKey.localeCompare(b.dateKey)
      );
      const latestWeight = sorted[sorted.length - 1]?.weightKg ?? 70;

      const nextTargets = recalculateDynamicMacros(
        cleanCalories,
        latestWeight,
        prev.bodyProfile.activityLevel
      );

      return {
        ...prev,
        bodyProfile: {
          ...prev.bodyProfile,
          useSmartDeficit: false,
        },
        targets: nextTargets,
      };
    });
  }, []);

  const updateTargets = useCallback((nextTargets: DailyTargets) => {
    setState((prev) => ({
      ...prev,
      bodyProfile: {
        ...prev.bodyProfile,
        useSmartDeficit: false,
      },
      targets: nextTargets,
    }));
  }, []);

  const updatePreferences = useCallback((nextPrefs: Partial<UserPreferences>) => {
    setState((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        ...nextPrefs,
      },
    }));
  }, []);

  return {
    todayKey,
    selectedDateKey,
    setSelectedDateKey,
    stepDate,
    jumpToToday,
    targets: state.targets,
    currentDayLog,
    currentDayWorkouts,
    dayTotals,
    workoutBurnCalories,
    netCalories,
    dayMicronutrients,
    recentFoods,
    heatmapDays,
    bodyProfile: state.bodyProfile,
    currentWeightKg,
    bodyMetrics,
    preferences: state.preferences,
    addFoodEntry,
    removeFoodEntry,
    addWorkoutEntry,
    removeWorkoutEntry,
    logWeight,
    updateBodySettings,
    overrideCalorieTarget,
    updateTargets,
    updatePreferences,
  };
}
