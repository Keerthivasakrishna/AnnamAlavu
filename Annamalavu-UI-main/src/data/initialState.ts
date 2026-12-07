import {
  BodyProfile,
  DailyTargets,
  DayLog,
  UserPreferences,
  WeightEntry,
  WorkoutEntry,
} from '../types/nutrition';
import {
  calculateBodyMetrics,
  calculateWorkoutBurn,
  recalculateDynamicMacros,
  shiftDateKey,
} from '../utils/nutritionCalc';

export const TRACKING_START_DATE_KEY = '2026-12-06';

export function buildInitialWorkouts(
  _todayKey?: string
): Record<string, WorkoutEntry[]> {
  return {};
}

export const DEFAULT_TARGETS: DailyTargets = {
  calories: 1800,
  protein: 110,
  carbs: 200,
  fat: 55,
  sugar: 36,
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  name: '',
  theme: 'light',
  accent: 'emerald',
  defaultBowlUnit: 'katori',
  defaultFlatSize: 'medium',
  weightUnit: 'kg',
  showMindfulTips: false,
  showMealMacroDetails: true,
};

export function buildInitialBodyProfile(todayKey: string): BodyProfile {
  const startDate =
    todayKey >= TRACKING_START_DATE_KEY ? TRACKING_START_DATE_KEY : todayKey;
  const history: WeightEntry[] = [
    { id: 'w-init', dateKey: startDate, weightKg: 70.0 },
  ];

  return {
    heightCm: 172,
    activityLevel: 'light',
    useSmartDeficit: true,
    weightHistory: history,
  };
}

export function getInitialTargetsFromProfile(profile: BodyProfile): DailyTargets {
  const latestWeight =
    profile.weightHistory[profile.weightHistory.length - 1]?.weightKg ?? 70;
  const metrics = calculateBodyMetrics(
    latestWeight,
    profile.heightCm,
    profile.activityLevel
  );
  return recalculateDynamicMacros(
    metrics.suggestedCalories,
    latestWeight,
    profile.activityLevel
  );
}

export const GOAL_PRESETS: {
  id: string;
  label: string;
  description: string;
  targets: DailyTargets;
}[] = [
  {
    id: 'deficit',
    label: 'Weight Loss Deficit',
    description: 'Sustainable 400 kcal deficit with higher protein retention',
    targets: { calories: 1600, protein: 120, carbs: 165, fat: 50, sugar: 32 },
  },
  {
    id: 'maintenance',
    label: 'Maintenance',
    description: 'Balanced Indian home diet for steady weight maintenance',
    targets: { calories: 2000, protein: 115, carbs: 235, fat: 65, sugar: 40 },
  },
  {
    id: 'muscle',
    label: 'Muscle Gain',
    description: 'Calorie surplus paired with high protein intake',
    targets: { calories: 2450, protein: 160, carbs: 295, fat: 70, sugar: 49 },
  },
];

export const INITIAL_RECENT_FOOD_IDS: string[] = [];

export function buildInitialLogs(_todayKey?: string): Record<string, DayLog> {
  return {};
}
