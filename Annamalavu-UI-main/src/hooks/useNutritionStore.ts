import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { findFoodById } from '../data/indianFoods';
import {
  buildInitialBodyProfile,
  buildInitialLogs,
  buildInitialWorkouts,
  DEFAULT_PREFERENCES,
  getInitialTargetsFromProfile,
  INITIAL_RECENT_FOOD_IDS,
  TRACKING_START_DATE_KEY,
} from '../data/initialState';
import {
  ActivityLevel,
  DailyNutritionTotals,
  DailyTargets,
  DayLog,
  FoodItem,
  LoggedFoodEntry,
  MealType,
  PersistedNutritionState,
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
  WORKOUT_ACTIVITIES,
} from '../utils/nutritionCalc';
import {
  applyThemeToDocument,
  buildDailyTotalsMap,
  clearAllStoredData,
  computeDailyNutritionTotals,
  CURRENT_STATE_VERSION,
  loadSelectedDateKey,
  mirrorStateToIndexedDB,
  readInitialRawFromLocalStorage,
  readStateFromIndexedDB,
  sanitizePersistedState,
  saveSelectedDateKey,
  STORAGE_KEY,
  writeStateToLocalStorage,
} from '../utils/storage';

function buildSeedState(todayKey: string): PersistedNutritionState {
  const bodyProfile = buildInitialBodyProfile(todayKey);
  const logsByDate = buildInitialLogs(todayKey);
  const workoutsByDate = buildInitialWorkouts(todayKey);

  return {
    version: CURRENT_STATE_VERSION,
    updatedAt: new Date().toISOString(),
    targets: getInitialTargetsFromProfile(bodyProfile),
    logsByDate,
    dailyTotalsByDate: buildDailyTotalsMap(
      logsByDate,
      workoutsByDate,
      findFoodById
    ),
    workoutsByDate,
    recentFoodIds: INITIAL_RECENT_FOOD_IDS,
    bodyProfile,
    preferences: DEFAULT_PREFERENCES,
  };
}

function getDefaultsForSanitizer(todayKey: string) {
  const bodyProfile = buildInitialBodyProfile(todayKey);
  return {
    bodyProfile,
    preferences: DEFAULT_PREFERENCES,
    seedLogs: buildInitialLogs(todayKey),
    seedWorkouts: buildInitialWorkouts(todayKey),
    recentFoodIds: INITIAL_RECENT_FOOD_IDS,
  };
}

function loadInitialState(todayKey: string): {
  initialState: PersistedNutritionState;
  loadedFromLocalStorage: boolean;
} {
  const raw = readInitialRawFromLocalStorage();
  if (raw) {
    const sanitized = sanitizePersistedState(
      raw,
      getDefaultsForSanitizer(todayKey),
      findFoodById
    );
    if (sanitized) {
      return { initialState: sanitized, loadedFromLocalStorage: true };
    }
  }

  return {
    initialState: buildSeedState(todayKey),
    loadedFromLocalStorage: false,
  };
}

export function useNutritionStore() {
  const todayKey = useMemo(() => {
    const raw = formatDateKey(new Date());
    return raw >= TRACKING_START_DATE_KEY ? raw : TRACKING_START_DATE_KEY;
  }, []);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    loadSelectedDateKey(todayKey)
  );

  const initialLoad = useMemo(() => loadInitialState(todayKey), [todayKey]);
  const [state, setState] = useState<PersistedNutritionState>(
    initialLoad.initialState
  );
  const latestStateRef = useRef<PersistedNutritionState>(state);
  latestStateRef.current = state;

  // Persist selected date within session so reloads stay on the same day
  useEffect(() => {
    saveSelectedDateKey(selectedDateKey);
  }, [selectedDateKey]);

  // Recover from IndexedDB backup if localStorage was wiped externally
  useEffect(() => {
    if (initialLoad.loadedFromLocalStorage) return;
    let active = true;

    readStateFromIndexedDB().then((idbRaw) => {
      if (!active || !idbRaw) return;
      const recovered = sanitizePersistedState(
        idbRaw,
        getDefaultsForSanitizer(todayKey),
        findFoodById
      );
      if (recovered) {
        setState(recovered);
        writeStateToLocalStorage(recovered);
      }
    });

    return () => {
      active = false;
    };
  }, [initialLoad.loadedFromLocalStorage, todayKey]);

  // Apply dark/light theme and accent scheme immediately on change
  useEffect(() => {
    applyThemeToDocument(state.preferences);
  }, [state.preferences.theme, state.preferences.accent]);

  // Save reliably to localStorage + IndexedDB on every state mutation
  useEffect(() => {
    writeStateToLocalStorage(state);
    void mirrorStateToIndexedDB(state);
  }, [state]);

  // Flush latest state on tab hide/close and sync changes from other tabs
  useEffect(() => {
    const flushNow = () => {
      writeStateToLocalStorage(latestStateRef.current);
    };

    const handleStorageSync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        const synced = sanitizePersistedState(
          parsed,
          getDefaultsForSanitizer(todayKey),
          findFoodById
        );
        if (synced) {
          setState(synced);
        }
      } catch {
        // Ignore malformed external updates
      }
    };

    window.addEventListener('pagehide', flushNow);
    window.addEventListener('beforeunload', flushNow);
    window.addEventListener('storage', handleStorageSync);

    return () => {
      window.removeEventListener('pagehide', flushNow);
      window.removeEventListener('beforeunload', flushNow);
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [todayKey]);

  const currentDayLog: DayLog = useMemo(() => {
    return state.logsByDate[selectedDateKey] ?? createEmptyDayLog();
  }, [state.logsByDate, selectedDateKey]);

  const currentDayWorkouts: WorkoutEntry[] = useMemo(() => {
    return state.workoutsByDate[selectedDateKey] ?? [];
  }, [state.workoutsByDate, selectedDateKey]);

  const currentDayTotalsRecord: DailyNutritionTotals = useMemo(() => {
    return (
      state.dailyTotalsByDate[selectedDateKey] ??
      computeDailyNutritionTotals(
        selectedDateKey,
        currentDayLog,
        currentDayWorkouts,
        findFoodById
      )
    );
  }, [
    state.dailyTotalsByDate,
    selectedDateKey,
    currentDayLog,
    currentDayWorkouts,
  ]);

  const dayTotals = useMemo(
    () => ({
      calories: currentDayTotalsRecord.calories,
      protein: currentDayTotalsRecord.protein,
      carbs: currentDayTotalsRecord.carbs,
      fat: currentDayTotalsRecord.fat,
      sugar: currentDayTotalsRecord.sugar,
    }),
    [currentDayTotalsRecord]
  );

  const workoutBurnCalories = currentDayTotalsRecord.workoutBurnCalories;
  const netCalories = currentDayTotalsRecord.netCalories;
  const dayMicronutrients = currentDayTotalsRecord.micros;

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
    setSelectedDateKey((prev) => {
      const next = shiftDateKey(prev, deltaDays);
      return next < TRACKING_START_DATE_KEY ? TRACKING_START_DATE_KEY : next;
    });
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
        const dayWorkouts = prev.workoutsByDate[selectedDateKey] ?? [];
        const updatedTotals = computeDailyNutritionTotals(
          selectedDateKey,
          updatedDay,
          dayWorkouts,
          findFoodById
        );

        const updatedRecent = [
          food.id,
          ...prev.recentFoodIds.filter((id) => id !== food.id),
        ].slice(0, 6);

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          logsByDate: {
            ...prev.logsByDate,
            [selectedDateKey]: updatedDay,
          },
          dailyTotalsByDate: {
            ...prev.dailyTotalsByDate,
            [selectedDateKey]: updatedTotals,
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
        const dayWorkouts = prev.workoutsByDate[selectedDateKey] ?? [];
        const updatedTotals = computeDailyNutritionTotals(
          selectedDateKey,
          updatedDay,
          dayWorkouts,
          findFoodById
        );

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          logsByDate: {
            ...prev.logsByDate,
            [selectedDateKey]: updatedDay,
          },
          dailyTotalsByDate: {
            ...prev.dailyTotalsByDate,
            [selectedDateKey]: updatedTotals,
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
        const updatedWorkouts = [...existing, entry];
        const dayLog = prev.logsByDate[selectedDateKey];
        const updatedTotals = computeDailyNutritionTotals(
          selectedDateKey,
          dayLog,
          updatedWorkouts,
          findFoodById
        );

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          workoutsByDate: {
            ...prev.workoutsByDate,
            [selectedDateKey]: updatedWorkouts,
          },
          dailyTotalsByDate: {
            ...prev.dailyTotalsByDate,
            [selectedDateKey]: updatedTotals,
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
        const updatedWorkouts = existing.filter((w) => w.id !== workoutId);
        const dayLog = prev.logsByDate[selectedDateKey];
        const updatedTotals = computeDailyNutritionTotals(
          selectedDateKey,
          dayLog,
          updatedWorkouts,
          findFoodById
        );

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          workoutsByDate: {
            ...prev.workoutsByDate,
            [selectedDateKey]: updatedWorkouts,
          },
          dailyTotalsByDate: {
            ...prev.dailyTotalsByDate,
            [selectedDateKey]: updatedTotals,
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
        prev.bodyProfile.activityLevel,
        prev.targets.sugar
      );

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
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
          nextActivity,
          prev.targets.sugar
        );

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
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
        prev.bodyProfile.activityLevel,
        prev.targets.sugar
      );

      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        bodyProfile: {
          ...prev.bodyProfile,
          useSmartDeficit: false,
        },
        targets: nextTargets,
      };
    });
  }, []);

  const overrideSugarTarget = useCallback((sugarGrams: number) => {
    const cleanSugar = Math.max(10, Math.min(200, Math.round(sugarGrams)));
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      targets: {
        ...prev.targets,
        sugar: cleanSugar,
      },
    }));
  }, []);

  const updateTargets = useCallback((nextTargets: DailyTargets) => {
    setState((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      bodyProfile: {
        ...prev.bodyProfile,
        useSmartDeficit: false,
      },
      targets: nextTargets,
    }));
  }, []);

  const updatePreferences = useCallback(
    (nextPrefs: Partial<UserPreferences>) => {
      setState((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        preferences: {
          ...prev.preferences,
          ...nextPrefs,
        },
      }));
    },
    []
  );

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(latestStateRef.current, null, 2);
  }, []);

  const importBackupJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText);
        const sanitized = sanitizePersistedState(
          parsed,
          getDefaultsForSanitizer(todayKey),
          findFoodById
        );
        if (!sanitized) return false;
        setState(sanitized);
        writeStateToLocalStorage(sanitized);
        void mirrorStateToIndexedDB(sanitized);
        return true;
      } catch {
        return false;
      }
    },
    [todayKey]
  );

  const resetAllData = useCallback(() => {
    const fresh = buildSeedState(todayKey);
    setState(fresh);
    setSelectedDateKey(todayKey);
    void clearAllStoredData().then(() => {
      writeStateToLocalStorage(fresh);
      void mirrorStateToIndexedDB(fresh);
    });
  }, [todayKey]);

  return {
    todayKey,
    trackingStartDateKey: TRACKING_START_DATE_KEY,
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
    dailyTotalsByDate: state.dailyTotalsByDate,
    recentFoods,
    heatmapDays,
    bodyProfile: state.bodyProfile,
    currentWeightKg,
    bodyMetrics,
    preferences: state.preferences,
    lastSavedAt: state.updatedAt,
    addFoodEntry,
    removeFoodEntry,
    addWorkoutEntry,
    removeWorkoutEntry,
    logWeight,
    updateBodySettings,
    overrideCalorieTarget,
    overrideSugarTarget,
    updateTargets,
    updatePreferences,
    exportBackupJson,
    importBackupJson,
    resetAllData,
  };
}
