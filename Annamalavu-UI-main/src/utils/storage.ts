import {
  ActivityLevel,
  BodyProfile,
  DailyNutritionTotals,
  DailyTargets,
  DayLog,
  FoodItem,
  LoggedFoodEntry,
  MealType,
  PersistedNutritionState,
  ThemeMode,
  AccentScheme,
  UserPreferences,
  WorkoutEntry,
} from '../types/nutrition';
import { TRACKING_START_DATE_KEY } from '../data/initialState';
import {
  calculateBodyMetrics,
  createEmptyDayLog,
  recalculateDynamicMacros,
  sumDayMacros,
  sumDayMicronutrients,
} from './nutritionCalc';

export const STORAGE_KEY = 'annam_alavu_state_v1';
export const THEME_CACHE_KEY = 'annam_alavu_theme_v1';
export const SELECTED_DATE_SESSION_KEY = 'annam_alavu_selected_date';
export const LEGACY_STORAGE_KEYS = ['nutridesi_state_v3', 'nutridesi_state_v2'];
export const CURRENT_STATE_VERSION = 4;

const IDB_NAME = 'annam_alavu_db';
const IDB_STORE = 'app_state';
const IDB_KEY = 'primary_state';

const VALID_THEMES: ThemeMode[] = ['light', 'dark'];
const VALID_ACCENTS: AccentScheme[] = ['emerald', 'ocean', 'amber', 'violet'];
const VALID_ACTIVITIES: ActivityLevel[] = [
  'sedentary',
  'light',
  'moderate',
  'active',
];
const MEAL_KEYS: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks'];

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function finiteOr(val: unknown, fallback: number): number {
  const num = Number(val);
  return Number.isFinite(num) ? num : fallback;
}

function sanitizeDayLog(
  raw: unknown,
  stripSeeds = false,
  lookupFood?: (id: string) => FoodItem | undefined
): DayLog {
  const empty = createEmptyDayLog();
  if (!isRecord(raw)) return empty;

  for (const meal of MEAL_KEYS) {
    const arr = raw[meal];
    if (Array.isArray(arr)) {
      empty[meal] = arr
        .filter(
          (entry): entry is LoggedFoodEntry =>
            isRecord(entry) &&
            typeof entry.id === 'string' &&
            (!stripSeeds || !entry.id.startsWith('seed-')) &&
            typeof entry.foodId === 'string' &&
            typeof entry.foodName === 'string' &&
            isRecord(entry.macros)
        )
        .map((entry) => {
          if (typeof entry.macros.sugar === 'number') return entry;
          const food = lookupFood?.(entry.foodId);
          const sugarPer100 =
            food?.per100g.sugar_g ?? food?.per100g.sugar ?? food?.sugar_g ?? 0;
          const totalGrams = Number(entry.totalGrams) || 0;
          const inferredSugar = Number(
            Math.max(0, (sugarPer100 * totalGrams) / 100).toFixed(1)
          );
          return {
            ...entry,
            macros: {
              ...entry.macros,
              sugar: inferredSugar,
            },
          };
        });
    }
  }
  return empty;
}

export function computeDailyNutritionTotals(
  dateKey: string,
  dayLog: DayLog | undefined,
  workouts: WorkoutEntry[] | undefined,
  lookupFood: (id: string) => FoodItem | undefined
): DailyNutritionTotals {
  const macros = sumDayMacros(dayLog);
  const micros = sumDayMicronutrients(dayLog, lookupFood);
  const workoutBurnCalories = (workouts ?? []).reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.caloriesBurned || 0)),
    0
  );
  const mealCount = dayLog
    ? MEAL_KEYS.reduce((count, meal) => count + dayLog[meal].length, 0)
    : 0;

  return {
    dateKey,
    calories: macros.calories,
    protein: macros.protein,
    carbs: macros.carbs,
    fat: macros.fat,
    sugar: macros.sugar ?? 0,
    workoutBurnCalories,
    netCalories: macros.calories - workoutBurnCalories,
    mealCount,
    micros,
  };
}

export function buildDailyTotalsMap(
  logsByDate: Record<string, DayLog>,
  workoutsByDate: Record<string, WorkoutEntry[]>,
  lookupFood: (id: string) => FoodItem | undefined
): Record<string, DailyNutritionTotals> {
  const allDates = new Set<string>([
    ...Object.keys(logsByDate),
    ...Object.keys(workoutsByDate),
  ]);
  const result: Record<string, DailyNutritionTotals> = {};
  for (const dateKey of allDates) {
    result[dateKey] = computeDailyNutritionTotals(
      dateKey,
      logsByDate[dateKey],
      workoutsByDate[dateKey],
      lookupFood
    );
  }
  return result;
}

export function sanitizePreferences(
  raw: unknown,
  defaults: UserPreferences,
  isPreV2 = false
): UserPreferences {
  if (!isRecord(raw)) return defaults;

  const theme = VALID_THEMES.includes(raw.theme as ThemeMode)
    ? (raw.theme as ThemeMode)
    : defaults.theme;
  const accent = VALID_ACCENTS.includes(raw.accent as AccentScheme)
    ? (raw.accent as AccentScheme)
    : defaults.accent;

  const defaultBowlUnit =
    raw.defaultBowlUnit === 'katori' ||
    raw.defaultBowlUnit === 'large_bowl' ||
    raw.defaultBowlUnit === 'grams'
      ? raw.defaultBowlUnit
      : defaults.defaultBowlUnit;

  const defaultFlatSize =
    raw.defaultFlatSize === 'small' ||
    raw.defaultFlatSize === 'medium' ||
    raw.defaultFlatSize === 'large'
      ? raw.defaultFlatSize
      : defaults.defaultFlatSize;

  const weightUnit =
    raw.weightUnit === 'kg' || raw.weightUnit === 'lbs'
      ? raw.weightUnit
      : defaults.weightUnit;

  return {
    name: typeof raw.name === 'string' ? raw.name.slice(0, 40) : defaults.name,
    theme,
    accent,
    defaultBowlUnit,
    defaultFlatSize,
    weightUnit,
    showMindfulTips: isPreV2
      ? false
      : typeof raw.showMindfulTips === 'boolean'
        ? raw.showMindfulTips
        : defaults.showMindfulTips,
    showMealMacroDetails:
      typeof raw.showMealMacroDetails === 'boolean'
        ? raw.showMealMacroDetails
        : defaults.showMealMacroDetails,
  };
}

function sanitizeBodyProfile(
  raw: unknown,
  fallback: BodyProfile,
  stripDummyHistory = false
): BodyProfile {
  if (!isRecord(raw)) return fallback;

  const heightCm = Math.max(
    110,
    Math.min(230, Math.round(finiteOr(raw.heightCm, fallback.heightCm)))
  );
  const activityLevel = VALID_ACTIVITIES.includes(
    raw.activityLevel as ActivityLevel
  )
    ? (raw.activityLevel as ActivityLevel)
    : fallback.activityLevel;
  const useSmartDeficit =
    typeof raw.useSmartDeficit === 'boolean'
      ? raw.useSmartDeficit
      : fallback.useSmartDeficit;

  const rawHistory = Array.isArray(raw.weightHistory) ? raw.weightHistory : [];
  const weightHistory = rawHistory
    .filter(
      (item): item is BodyProfile['weightHistory'][number] =>
        isRecord(item) &&
        typeof item.dateKey === 'string' &&
        item.dateKey >= TRACKING_START_DATE_KEY &&
        (!stripDummyHistory || !/^w-[1-4]$/.test(String(item.id ?? ''))) &&
        Number.isFinite(Number(item.weightKg))
    )
    .map((item, idx) => ({
      id: typeof item.id === 'string' ? item.id : `w-recovered-${idx}`,
      dateKey: item.dateKey,
      weightKg: Number(
        Math.max(30, Math.min(250, Number(item.weightKg))).toFixed(1)
      ),
    }));

  return {
    heightCm,
    activityLevel,
    useSmartDeficit,
    weightHistory: weightHistory.length > 0 ? weightHistory : fallback.weightHistory,
  };
}

function sanitizeTargets(
  raw: unknown,
  bodyProfile: BodyProfile
): DailyTargets {
  const sorted = [...bodyProfile.weightHistory].sort((a, b) =>
    a.dateKey.localeCompare(b.dateKey)
  );
  const latestWeight = sorted[sorted.length - 1]?.weightKg ?? 70;
  const metrics = calculateBodyMetrics(
    latestWeight,
    bodyProfile.heightCm,
    bodyProfile.activityLevel
  );
  const fallback = recalculateDynamicMacros(
    metrics.suggestedCalories,
    latestWeight,
    bodyProfile.activityLevel
  );

  if (!isRecord(raw)) return fallback;

  const calories = Math.max(
    800,
    Math.min(8000, Math.round(finiteOr(raw.calories, fallback.calories)))
  );
  const protein = Math.max(
    30,
    Math.min(400, Math.round(finiteOr(raw.protein, fallback.protein)))
  );
  const carbs = Math.max(
    30,
    Math.min(900, Math.round(finiteOr(raw.carbs, fallback.carbs)))
  );
  const fat = Math.max(
    20,
    Math.min(300, Math.round(finiteOr(raw.fat, fallback.fat)))
  );
  const sugar = Math.max(
    10,
    Math.min(200, Math.round(finiteOr(raw.sugar, fallback.sugar)))
  );

  return { calories, protein, carbs, fat, sugar };
}

export function sanitizePersistedState(
  raw: unknown,
  defaults: {
    bodyProfile: BodyProfile;
    preferences: UserPreferences;
    seedLogs: Record<string, DayLog>;
    seedWorkouts: Record<string, WorkoutEntry[]>;
    recentFoodIds: string[];
  },
  lookupFood: (id: string) => FoodItem | undefined
): PersistedNutritionState | null {
  if (!isRecord(raw)) return null;

  const rawVersion = finiteOr(raw.version, 0);
  const isPreV2 = rawVersion < 2;
  const isPreV4 = rawVersion < 4;
  const bodyProfile = sanitizeBodyProfile(
    raw.bodyProfile,
    defaults.bodyProfile,
    isPreV4
  );
  const preferences = sanitizePreferences(
    raw.preferences,
    defaults.preferences,
    isPreV2
  );
  const targets = sanitizeTargets(raw.targets, bodyProfile);

  const logsByDate: Record<string, DayLog> = {};
  if (isRecord(raw.logsByDate)) {
    for (const [dateKey, dayVal] of Object.entries(raw.logsByDate)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
        dateKey >= TRACKING_START_DATE_KEY
      ) {
        const cleaned = sanitizeDayLog(dayVal, isPreV4, lookupFood);
        const hasEntries = MEAL_KEYS.some((m) => cleaned[m].length > 0);
        if (hasEntries) {
          logsByDate[dateKey] = cleaned;
        }
      }
    }
  } else {
    Object.assign(logsByDate, defaults.seedLogs);
  }

  const workoutsByDate: Record<string, WorkoutEntry[]> = {};
  if (isRecord(raw.workoutsByDate)) {
    for (const [dateKey, list] of Object.entries(raw.workoutsByDate)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
        dateKey >= TRACKING_START_DATE_KEY &&
        Array.isArray(list)
      ) {
        const filtered = list.filter(
          (w): w is WorkoutEntry =>
            isRecord(w) &&
            typeof w.id === 'string' &&
            (!isPreV4 || !w.id.startsWith('seed-')) &&
            typeof w.activity === 'string' &&
            Number.isFinite(Number(w.caloriesBurned))
        );
        if (filtered.length > 0) {
          workoutsByDate[dateKey] = filtered;
        }
      }
    }
  } else {
    Object.assign(workoutsByDate, defaults.seedWorkouts);
  }

  const recentFoodIds =
    !isPreV4 && Array.isArray(raw.recentFoodIds)
      ? raw.recentFoodIds.filter((id): id is string => typeof id === 'string')
      : defaults.recentFoodIds;

  const dailyTotalsByDate = buildDailyTotalsMap(
    logsByDate,
    workoutsByDate,
    lookupFood
  );

  return {
    version: CURRENT_STATE_VERSION,
    updatedAt:
      typeof raw.updatedAt === 'string'
        ? raw.updatedAt
        : new Date().toISOString(),
    targets,
    logsByDate,
    dailyTotalsByDate,
    workoutsByDate,
    recentFoodIds,
    bodyProfile,
    preferences,
  };
}

export function applyThemeToDocument(preferences: Pick<UserPreferences, 'theme' | 'accent'>): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (preferences.theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-accent', preferences.accent);
}

export function writeThemeCache(preferences: Pick<UserPreferences, 'theme' | 'accent'>): void {
  try {
    localStorage.setItem(
      THEME_CACHE_KEY,
      JSON.stringify({ theme: preferences.theme, accent: preferences.accent })
    );
  } catch {
    // Ignore quota errors
  }
}

export function readInitialRawFromLocalStorage(): unknown | null {
  try {
    const primary = localStorage.getItem(STORAGE_KEY);
    if (primary) return JSON.parse(primary);

    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      const legacy = localStorage.getItem(legacyKey);
      if (legacy) return JSON.parse(legacy);
    }
  } catch {
    // Ignore parse/storage errors
  }
  return null;
}

export function writeStateToLocalStorage(state: PersistedNutritionState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    writeThemeCache(state.preferences);
    return true;
  } catch {
    return false;
  }
}

function openStateDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function mirrorStateToIndexedDB(
  state: PersistedNutritionState
): Promise<void> {
  const db = await openStateDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(state, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Non-fatal fallback mirror
  } finally {
    db.close();
  }
}

export async function readStateFromIndexedDB(): Promise<unknown | null> {
  const db = await openStateDb();
  if (!db) return null;
  try {
    return await new Promise<unknown | null>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

export async function clearAllStoredData(): Promise<void> {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(THEME_CACHE_KEY);
    for (const legacyKey of LEGACY_STORAGE_KEYS) {
      localStorage.removeItem(legacyKey);
    }
  } catch {
    // Ignore storage errors
  }

  try {
    sessionStorage.removeItem(SELECTED_DATE_SESSION_KEY);
  } catch {
    // Ignore sessionStorage errors
  }

  const db = await openStateDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // Non-fatal
  } finally {
    db.close();
  }
}

export function loadSelectedDateKey(todayKey: string): string {
  const safeToday =
    todayKey >= TRACKING_START_DATE_KEY ? todayKey : TRACKING_START_DATE_KEY;
  try {
    const saved = sessionStorage.getItem(SELECTED_DATE_SESSION_KEY);
    if (
      saved &&
      /^\d{4}-\d{2}-\d{2}$/.test(saved) &&
      saved >= TRACKING_START_DATE_KEY
    ) {
      return saved;
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
  return safeToday;
}

export function saveSelectedDateKey(dateKey: string): void {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
      sessionStorage.setItem(SELECTED_DATE_SESSION_KEY, dateKey);
    }
  } catch {
    // Ignore sessionStorage restrictions
  }
}
