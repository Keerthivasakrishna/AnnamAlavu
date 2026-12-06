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

export function buildInitialWorkouts(
  todayKey: string
): Record<string, WorkoutEntry[]> {
  const yesterdayKey = shiftDateKey(todayKey, -1);

  return {
    [todayKey]: [
      {
        id: 'seed-w-today-1',
        activity: 'brisk_walk',
        activityLabel: 'Brisk Walk',
        intensity: 'moderate',
        durationMinutes: 30,
        met: 3.8,
        caloriesBurned: calculateWorkoutBurn(3.8, 70.2, 30),
        loggedAt: new Date().toISOString(),
      },
    ],
    [yesterdayKey]: [
      {
        id: 'seed-w-yest-1',
        activity: 'yoga',
        activityLabel: 'Yoga / Surya Namaskar',
        intensity: 'moderate',
        durationMinutes: 35,
        met: 3.5,
        caloriesBurned: calculateWorkoutBurn(3.5, 70.2, 35),
        loggedAt: new Date().toISOString(),
      },
    ],
  };
}

export const DEFAULT_TARGETS: DailyTargets = {
  calories: 1800,
  protein: 110,
  carbs: 200,
  fat: 55,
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
  const history: WeightEntry[] = [
    { id: 'w-1', dateKey: shiftDateKey(todayKey, -21), weightKg: 71.8 },
    { id: 'w-2', dateKey: shiftDateKey(todayKey, -14), weightKg: 71.2 },
    { id: 'w-3', dateKey: shiftDateKey(todayKey, -7), weightKg: 70.7 },
    { id: 'w-4', dateKey: todayKey, weightKg: 70.2 },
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
    targets: { calories: 1600, protein: 120, carbs: 165, fat: 50 },
  },
  {
    id: 'maintenance',
    label: 'Maintenance',
    description: 'Balanced Indian home diet for steady weight maintenance',
    targets: { calories: 2000, protein: 115, carbs: 235, fat: 65 },
  },
  {
    id: 'muscle',
    label: 'Muscle Gain',
    description: 'Calorie surplus paired with high protein intake',
    targets: { calories: 2450, protein: 160, carbs: 295, fat: 70 },
  },
];

export const INITIAL_RECENT_FOOD_IDS: string[] = [
  'phulka',
  'dal-tadka',
  'dahi-curd',
  'idli',
  'boiled-egg',
  'filter-coffee',
];

export function buildInitialLogs(todayKey: string): Record<string, DayLog> {
  const yesterdayKey = shiftDateKey(todayKey, -1);
  const twoDaysAgoKey = shiftDateKey(todayKey, -2);

  return {
    [todayKey]: {
      breakfast: [
        {
          id: 'seed-today-1',
          foodId: 'idli',
          foodName: 'Idli (Steamed Rice Cake)',
          meal: 'breakfast',
          portionLabel: '3 Idlis (150g)',
          totalGrams: 150,
          macros: { calories: 203, protein: 6.2, carbs: 41.4, fat: 0.9 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-2',
          foodId: 'sambar',
          foodName: 'Tiffin Sambar',
          meal: 'breakfast',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 96, protein: 4.2, carbs: 14.1, fat: 2.6 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-3',
          foodId: 'filter-coffee',
          foodName: 'South Indian Filter Coffee (With Milk)',
          meal: 'breakfast',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 87, protein: 3.2, carbs: 11.1, fat: 3.3 },
          loggedAt: new Date().toISOString(),
        },
      ],
      lunch: [
        {
          id: 'seed-today-4',
          foodId: 'phulka',
          foodName: 'Phulka (Dry Without Ghee)',
          meal: 'lunch',
          portionLabel: '2 Medium (70g)',
          totalGrams: 70,
          macros: { calories: 162, protein: 5.8, carbs: 32.8, fat: 1.0 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-5',
          foodId: 'dal-tadka',
          foodName: 'Dal Tadka (Yellow Toor Dal)',
          meal: 'lunch',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 168, protein: 8.1, carbs: 21.3, fat: 5.7 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-6',
          foodId: 'steamed-basmati-rice',
          foodName: 'Steamed Basmati Rice',
          meal: 'lunch',
          portionLabel: '1 Katori · 150ml (140g)',
          totalGrams: 140,
          macros: { calories: 182, protein: 3.8, carbs: 39.5, fat: 0.4 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-7',
          foodId: 'dahi-curd',
          foodName: 'Dahi (Fresh Curd / Yogurt)',
          meal: 'lunch',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 96, protein: 5.3, carbs: 7.2, fat: 5.1 },
          loggedAt: new Date().toISOString(),
        },
      ],
      snacks: [
        {
          id: 'seed-today-8',
          foodId: 'boiled-egg',
          foodName: 'Boiled Egg (Whole)',
          meal: 'snacks',
          portionLabel: '2 Eggs (100g)',
          totalGrams: 100,
          macros: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-today-9',
          foodId: 'roasted-makhana',
          foodName: 'Roasted Makhana (Fox Nuts)',
          meal: 'snacks',
          portionLabel: '1 Katori · 150ml (25g)',
          totalGrams: 25,
          macros: { calories: 96, protein: 2.4, carbs: 18.6, fat: 1.2 },
          loggedAt: new Date().toISOString(),
        },
      ],
      dinner: [],
    },
    [yesterdayKey]: {
      breakfast: [
        {
          id: 'seed-yest-1',
          foodId: 'kanda-poha',
          foodName: 'Poha (Kanda Batata Poha)',
          meal: 'breakfast',
          portionLabel: '1.5 Katori · 150ml (210g)',
          totalGrams: 210,
          macros: { calories: 307, protein: 6.5, carbs: 53.3, fat: 7.6 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-yest-2',
          foodId: 'boiled-egg',
          foodName: 'Boiled Egg (Whole)',
          meal: 'breakfast',
          portionLabel: '2 Eggs (100g)',
          totalGrams: 100,
          macros: { calories: 155, protein: 12.6, carbs: 1.1, fat: 10.6 },
          loggedAt: new Date().toISOString(),
        },
      ],
      lunch: [
        {
          id: 'seed-yest-3',
          foodId: 'chapati-roti',
          foodName: 'Chapati / Roti (Whole Wheat)',
          meal: 'lunch',
          portionLabel: '2 Medium (80g)',
          totalGrams: 80,
          macros: { calories: 204, protein: 6.5, carbs: 37.8, fat: 3.0 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-yest-4',
          foodId: 'chicken-curry',
          foodName: 'Home-Style Chicken Curry',
          meal: 'lunch',
          portionLabel: '1 Large Bowl · 250ml (265g)',
          totalGrams: 265,
          macros: { calories: 429, protein: 39.2, carbs: 13.8, fat: 24.1 },
          loggedAt: new Date().toISOString(),
        },
      ],
      snacks: [
        {
          id: 'seed-yest-5',
          foodId: 'masala-chai',
          foodName: 'Masala Chai (With Milk & Sugar)',
          meal: 'snacks',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 84, protein: 2.7, carbs: 11.7, fat: 2.9 },
          loggedAt: new Date().toISOString(),
        },
      ],
      dinner: [
        {
          id: 'seed-yest-6',
          foodId: 'besan-chilla',
          foodName: 'Besan Chilla (Gram Flour)',
          meal: 'dinner',
          portionLabel: '2 Medium (180g)',
          totalGrams: 180,
          macros: { calories: 320, protein: 16.0, carbs: 38.5, fat: 11.2 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-yest-7',
          foodId: 'dahi-curd',
          foodName: 'Dahi (Fresh Curd / Yogurt)',
          meal: 'dinner',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 96, protein: 5.3, carbs: 7.2, fat: 5.1 },
          loggedAt: new Date().toISOString(),
        },
      ],
    },
    [twoDaysAgoKey]: {
      breakfast: [
        {
          id: 'seed-2d-1',
          foodId: 'masala-dosa',
          foodName: 'Masala Dosa',
          meal: 'breakfast',
          portionLabel: '1 Medium (180g)',
          totalGrams: 180,
          macros: { calories: 353, protein: 8.1, carbs: 53.6, fat: 11.5 },
          loggedAt: new Date().toISOString(),
        },
      ],
      lunch: [
        {
          id: 'seed-2d-2',
          foodId: 'rajma-masala',
          foodName: 'Rajma Masala (Kidney Beans)',
          meal: 'lunch',
          portionLabel: '1 Large Bowl · 250ml (260g)',
          totalGrams: 260,
          macros: { calories: 315, protein: 15.3, carbs: 45.5, fat: 8.1 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-2d-3',
          foodId: 'steamed-basmati-rice',
          foodName: 'Steamed Basmati Rice',
          meal: 'lunch',
          portionLabel: '1 Large Bowl · 250ml (235g)',
          totalGrams: 235,
          macros: { calories: 306, protein: 6.3, carbs: 66.3, fat: 0.7 },
          loggedAt: new Date().toISOString(),
        },
      ],
      snacks: [
        {
          id: 'seed-2d-4',
          foodId: 'samosa',
          foodName: 'Punjabi Aloo Samosa',
          meal: 'snacks',
          portionLabel: '2 Samosas (190g)',
          totalGrams: 190,
          macros: { calories: 524, protein: 9.1, carbs: 61.8, fat: 27.0 },
          loggedAt: new Date().toISOString(),
        },
      ],
      dinner: [
        {
          id: 'seed-2d-5',
          foodId: 'moong-dal-khichdi',
          foodName: 'Moong Dal Khichdi',
          meal: 'dinner',
          portionLabel: '1 Large Bowl · 250ml (260g)',
          totalGrams: 260,
          macros: { calories: 322, protein: 12.0, carbs: 52.3, fat: 7.3 },
          loggedAt: new Date().toISOString(),
        },
        {
          id: 'seed-2d-6',
          foodId: 'dahi-curd',
          foodName: 'Dahi (Fresh Curd / Yogurt)',
          meal: 'dinner',
          portionLabel: '1 Katori · 150ml (150g)',
          totalGrams: 150,
          macros: { calories: 96, protein: 5.3, carbs: 7.2, fat: 5.1 },
          loggedAt: new Date().toISOString(),
        },
      ],
    },
  };
}
