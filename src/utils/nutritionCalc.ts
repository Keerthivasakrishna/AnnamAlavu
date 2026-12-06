import {
  ActivityLevel,
  AdherenceStatus,
  BowlLiquidUnit,
  CountableUnit,
  DailyTargets,
  DayInsight,
  DayLog,
  FlatSize,
  FoodCategory,
  FoodItem,
  HeatmapDay,
  LoggedFoodEntry,
  MacroValues,
  MealType,
  MicronutrientValues,
  OilLevel,
  PortionSelection,
  UserPreferences,
  WeightUnitPref,
  WorkoutActivity,
  WorkoutEntry,
  WorkoutIntensity,
} from '../types/nutrition';

export const WORKOUT_ACTIVITIES: {
  id: WorkoutActivity;
  label: string;
  mets: Record<WorkoutIntensity, number>;
}[] = [
  {
    id: 'brisk_walk',
    label: 'Brisk Walk',
    mets: { light: 3.0, moderate: 3.8, vigorous: 4.8 },
  },
  {
    id: 'jogging',
    label: 'Jogging',
    mets: { light: 6.0, moderate: 7.5, vigorous: 10.0 },
  },
  {
    id: 'cycling',
    label: 'Cycling',
    mets: { light: 4.0, moderate: 6.8, vigorous: 10.0 },
  },
  {
    id: 'swimming',
    label: 'Swimming',
    mets: { light: 4.8, moderate: 6.0, vigorous: 9.8 },
  },
  {
    id: 'strength_training',
    label: 'Strength Training',
    mets: { light: 3.5, moderate: 5.0, vigorous: 6.0 },
  },
  {
    id: 'yoga',
    label: 'Yoga / Surya Namaskar',
    mets: { light: 2.5, moderate: 3.5, vigorous: 4.5 },
  },
];

export const WORKOUT_INTENSITIES: {
  id: WorkoutIntensity;
  label: string;
}[] = [
  { id: 'light', label: 'Light' },
  { id: 'moderate', label: 'Moderate' },
  { id: 'vigorous', label: 'Vigorous' },
];

export function getWorkoutMet(
  activity: WorkoutActivity,
  intensity: WorkoutIntensity
): number {
  const found = WORKOUT_ACTIVITIES.find((a) => a.id === activity);
  return found ? found.mets[intensity] : 4.0;
}

export function calculateWorkoutBurn(
  met: number,
  weightKg: number,
  durationMinutes: number
): number {
  const safeWeight = Math.max(30, weightKg);
  const safeMinutes = Math.max(0, durationMinutes);
  return Math.round(((met * 3.5 * safeWeight) / 200) * safeMinutes);
}

export const MEAL_CONFIG: { id: MealType; label: string; hint: string }[] = [
  { id: 'breakfast', label: 'Breakfast', hint: 'Morning fuel & chai' },
  { id: 'lunch', label: 'Lunch', hint: 'Midday thali & grains' },
  { id: 'dinner', label: 'Dinner', hint: 'Light & balanced evening meal' },
  { id: 'snacks', label: 'Snacks', hint: 'Evening bites & protein' },
];

export const OIL_LEVEL_OPTIONS: {
  id: OilLevel;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'none', label: 'None / Dry', shortLabel: 'Dry' },
  { id: 'low', label: 'Low Oil', shortLabel: 'Low Oil' },
  { id: 'standard', label: 'Standard', shortLabel: 'Standard' },
  { id: 'extra', label: 'Extra Oil / Ghee', shortLabel: 'Extra Ghee' },
];

export const ACTIVITY_LEVEL_CONFIG: {
  id: ActivityLevel;
  label: string;
  multiplier: number;
  detail: string;
}[] = [
  {
    id: 'sedentary',
    label: 'Sedentary',
    multiplier: 1.2,
    detail: 'Desk work, minimal exercise',
  },
  {
    id: 'light',
    label: 'Light',
    multiplier: 1.375,
    detail: 'Light walks 1–3 days/week',
  },
  {
    id: 'moderate',
    label: 'Moderate',
    multiplier: 1.55,
    detail: 'Exercise 3–5 days/week',
  },
  {
    id: 'active',
    label: 'Active',
    multiplier: 1.725,
    detail: 'Daily training or physical job',
  },
];

export const MICRONUTRIENT_RDA: {
  key: keyof MicronutrientValues;
  label: string;
  unit: string;
  target: number;
  isLimit?: boolean;
}[] = [
  { key: 'fiber', label: 'Dietary Fiber', unit: 'g', target: 30 },
  { key: 'sodium', label: 'Sodium', unit: 'mg', target: 2300, isLimit: true },
  { key: 'iron', label: 'Iron', unit: 'mg', target: 17 },
  { key: 'calcium', label: 'Calcium', unit: 'mg', target: 1000 },
  { key: 'potassium', label: 'Potassium', unit: 'mg', target: 3500 },
  { key: 'vitaminC', label: 'Vitamin C', unit: 'mg', target: 80 },
  { key: 'vitaminA', label: 'Vitamin A', unit: 'mcg', target: 840 },
  { key: 'vitaminD', label: 'Vitamin D', unit: 'IU', target: 600 },
  { key: 'vitaminB12', label: 'Vitamin B12', unit: 'mcg', target: 2.4 },
];

const CATEGORY_DEFAULT_MICROS_PER_100G: Record<FoodCategory, MicronutrientValues> = {
  'South Indian': {
    fiber: 2.4,
    sodium: 310,
    iron: 1.1,
    calcium: 28,
    potassium: 145,
    vitaminA: 18,
    vitaminC: 4,
    vitaminD: 0,
    vitaminB12: 0.05,
  },
  'Breads & Rotis': {
    fiber: 5.2,
    sodium: 210,
    iron: 2.3,
    calcium: 32,
    potassium: 185,
    vitaminA: 12,
    vitaminC: 0.5,
    vitaminD: 0,
    vitaminB12: 0,
  },
  'Rice & Grains': {
    fiber: 1.6,
    sodium: 240,
    iron: 0.9,
    calcium: 18,
    potassium: 110,
    vitaminA: 14,
    vitaminC: 2,
    vitaminD: 0,
    vitaminB12: 0.05,
  },
  'Dals & Curries': {
    fiber: 3.6,
    sodium: 360,
    iron: 1.9,
    calcium: 62,
    potassium: 240,
    vitaminA: 65,
    vitaminC: 9,
    vitaminD: 8,
    vitaminB12: 0.25,
  },
  'Breakfast & Snacks': {
    fiber: 3.1,
    sodium: 290,
    iron: 1.5,
    calcium: 35,
    potassium: 195,
    vitaminA: 24,
    vitaminC: 6,
    vitaminD: 0,
    vitaminB12: 0,
  },
  'Dairy & Protein': {
    fiber: 0.3,
    sodium: 195,
    iron: 1.2,
    calcium: 145,
    potassium: 175,
    vitaminA: 72,
    vitaminC: 1,
    vitaminD: 32,
    vitaminB12: 0.9,
  },
  Beverages: {
    fiber: 0.1,
    sodium: 65,
    iron: 0.2,
    calcium: 95,
    potassium: 135,
    vitaminA: 34,
    vitaminC: 1,
    vitaminD: 12,
    vitaminB12: 0.35,
  },
};

export function supportsOilControl(food: FoodItem): boolean {
  if (food.oilProfile) return food.oilProfile.showProminent;
  if (food.category === 'Beverages') return false;
  if (food.id === 'banana' || food.id === 'soaked-almonds') return false;
  return true;
}

export function getDefaultOilLevel(food: FoodItem): OilLevel {
  if (food.oilProfile) return food.oilProfile.defaultLevel;
  if (
    food.id === 'phulka' ||
    food.id === 'idli' ||
    food.id === 'steamed-basmati-rice' ||
    food.id === 'boiled-egg' ||
    food.id === 'dahi-curd' ||
    food.id === 'banana' ||
    food.id === 'soaked-almonds' ||
    food.category === 'Beverages'
  ) {
    return 'none';
  }
  return 'standard';
}

export function getDefaultPortion(
  food: FoodItem,
  preferences?: Pick<UserPreferences, 'defaultFlatSize' | 'defaultBowlUnit'>
): PortionSelection {
  const oilLevel = getDefaultOilLevel(food);
  if (food.measurementType === 'flat') {
    return {
      unit: preferences?.defaultFlatSize ?? 'medium',
      quantity: 1,
      oilLevel,
    };
  }
  if (food.measurementType === 'bowl_liquid') {
    const bowlUnit = preferences?.defaultBowlUnit ?? 'katori';
    return {
      unit: bowlUnit,
      quantity: bowlUnit === 'grams' ? food.standardServingGrams : 1,
      oilLevel,
    };
  }
  return { unit: 'piece', quantity: 1, oilLevel };
}

export function computePortionGrams(food: FoodItem, selection: PortionSelection): number {
  const qty = Math.max(0, selection.quantity);

  if (food.measurementType === 'flat') {
    const size = (selection.unit as FlatSize) || 'medium';
    const map = food.flatGrams ?? {
      small: Math.round(food.standardServingGrams * 0.75),
      medium: food.standardServingGrams,
      large: Math.round(food.standardServingGrams * 1.35),
    };
    return Math.round(map[size] * qty);
  }

  if (food.measurementType === 'bowl_liquid') {
    const unit = selection.unit as BowlLiquidUnit;
    const map = food.bowlGrams ?? {
      katori: 150,
      largeBowl: 250,
      tbsp: 15,
    };
    if (unit === 'katori') return Math.round(map.katori * qty);
    if (unit === 'large_bowl') return Math.round(map.largeBowl * qty);
    if (unit === 'tbsp') return Math.round(map.tbsp * qty);
    return Math.round(qty);
  }

  const unit = selection.unit as CountableUnit;
  if (unit === 'grams') return Math.round(qty);
  const pieceGrams = food.pieceGrams ?? food.standardServingGrams;
  return Math.round(pieceGrams * qty);
}

export function computeOilDelta(
  food: FoodItem,
  totalGrams: number,
  oilLevel: OilLevel
): { fatDelta: number; calorieDelta: number } {
  if (!supportsOilControl(food)) {
    return { fatDelta: 0, calorieDelta: 0 };
  }

  const servingRatio = totalGrams / Math.max(food.standardServingGrams, 1);
  const defaultLevel = getDefaultOilLevel(food);
  const baseOil =
    food.oilProfile?.baseOilGramsPerServing ??
    (food.measurementType === 'flat'
      ? 2.8
      : food.category === 'Dals & Curries'
        ? 4.0
        : 3.0);

  let rawFatDelta = 0;

  if (defaultLevel === 'none') {
    // Baseline food is dry/steamed; adding oil/ghee increases fat and calories
    if (oilLevel === 'none') rawFatDelta = 0;
    else if (oilLevel === 'low') rawFatDelta = 1.5 * servingRatio;
    else if (oilLevel === 'standard') rawFatDelta = 3.0 * servingRatio;
    else rawFatDelta = 5.0 * servingRatio;
  } else {
    // Baseline food already includes standard cooking oil
    if (oilLevel === 'none') rawFatDelta = -baseOil * servingRatio;
    else if (oilLevel === 'low') rawFatDelta = -(baseOil * 0.5) * servingRatio;
    else if (oilLevel === 'standard') rawFatDelta = 0;
    else rawFatDelta = 4.5 * servingRatio;
  }

  const fatDelta = Number(rawFatDelta.toFixed(1));
  const calorieDelta = Math.round(fatDelta * 9);
  return { fatDelta, calorieDelta };
}

export function computeMacrosForGrams(
  food: FoodItem,
  totalGrams: number,
  oilLevel?: OilLevel
): MacroValues {
  const factor = totalGrams / 100;
  const baseCalories = Math.round(food.per100g.calories * factor);
  const protein = Number((food.per100g.protein * factor).toFixed(1));
  const carbs = Number((food.per100g.carbs * factor).toFixed(1));
  const baseFat = Number((food.per100g.fat * factor).toFixed(1));

  if (!oilLevel || !supportsOilControl(food)) {
    return { calories: baseCalories, protein, carbs, fat: baseFat };
  }

  const { fatDelta, calorieDelta } = computeOilDelta(food, totalGrams, oilLevel);
  const adjustedFat = Math.max(0.1, Number((baseFat + fatDelta).toFixed(1)));
  const minSafeCalories = Math.round(protein * 4 + carbs * 4 + adjustedFat * 9);
  const adjustedCalories = Math.max(
    Math.min(minSafeCalories, baseCalories + calorieDelta),
    Math.max(5, baseCalories + calorieDelta)
  );

  return {
    calories: adjustedCalories,
    protein,
    carbs,
    fat: adjustedFat,
  };
}

export function computeMicronutrientsForGrams(
  food: FoodItem,
  totalGrams: number
): MicronutrientValues {
  const defaults = CATEGORY_DEFAULT_MICROS_PER_100G[food.category];
  const overrides = food.microsPer100g ?? {};
  const factor = totalGrams / 100;

  const val = (key: keyof MicronutrientValues, decimals: number) => {
    const per100 = overrides[key] ?? defaults[key];
    return Number((per100 * factor).toFixed(decimals));
  };

  return {
    fiber: val('fiber', 1),
    sodium: Math.round((overrides.sodium ?? defaults.sodium) * factor),
    iron: val('iron', 1),
    calcium: Math.round((overrides.calcium ?? defaults.calcium) * factor),
    potassium: Math.round((overrides.potassium ?? defaults.potassium) * factor),
    vitaminA: Math.round((overrides.vitaminA ?? defaults.vitaminA) * factor),
    vitaminC: val('vitaminC', 1),
    vitaminD: Math.round((overrides.vitaminD ?? defaults.vitaminD) * factor),
    vitaminB12: val('vitaminB12', 2),
  };
}

export function formatPortionLabel(
  food: FoodItem,
  selection: PortionSelection,
  totalGrams: number
): string {
  const qty = selection.quantity;
  const qtyStr = Number.isInteger(qty) ? `${qty}` : `${Number(qty.toFixed(1))}`;

  let base = `${totalGrams}g`;

  if (food.measurementType === 'flat') {
    const sizeMap: Record<FlatSize, string> = {
      small: 'Small',
      medium: 'Medium',
      large: 'Large',
    };
    const sizeLabel = sizeMap[(selection.unit as FlatSize) || 'medium'];
    base = `${qtyStr} ${sizeLabel} (${totalGrams}g)`;
  } else if (food.measurementType === 'bowl_liquid') {
    const unit = selection.unit as BowlLiquidUnit;
    if (unit === 'katori') {
      base = `${qtyStr} Katori · 150ml (${totalGrams}g)`;
    } else if (unit === 'large_bowl') {
      base = `${qtyStr} Large Bowl · 250ml (${totalGrams}g)`;
    } else if (unit === 'tbsp') {
      base = `${qtyStr} Tbsp (${totalGrams}g)`;
    }
  } else {
    const unit = selection.unit as CountableUnit;
    if (unit !== 'grams') {
      const pieceName = food.pieceLabel || 'Piece';
      const plural = qty === 1 ? pieceName : `${pieceName}s`;
      base = `${qtyStr} ${plural} (${totalGrams}g)`;
    }
  }

  if (selection.oilLevel && supportsOilControl(food)) {
    const defaultLevel = getDefaultOilLevel(food);
    if (selection.oilLevel !== defaultLevel) {
      const opt = OIL_LEVEL_OPTIONS.find((o) => o.id === selection.oilLevel);
      if (opt) {
        return `${base} · ${opt.shortLabel}`;
      }
    }
  }

  return base;
}

export function sumMacros(entries: LoggedFoodEntry[]): MacroValues {
  return entries.reduce<MacroValues>(
    (acc, entry) => ({
      calories: acc.calories + entry.macros.calories,
      protein: Number((acc.protein + entry.macros.protein).toFixed(1)),
      carbs: Number((acc.carbs + entry.macros.carbs).toFixed(1)),
      fat: Number((acc.fat + entry.macros.fat).toFixed(1)),
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );
}

export function sumDayMacros(dayLog: DayLog | undefined): MacroValues {
  if (!dayLog) {
    return { calories: 0, protein: 0, carbs: 0, fat: 0 };
  }
  const allEntries = [
    ...dayLog.breakfast,
    ...dayLog.lunch,
    ...dayLog.dinner,
    ...dayLog.snacks,
  ];
  return sumMacros(allEntries);
}

export function getEntryMicronutrients(
  entry: LoggedFoodEntry,
  lookupFood: (id: string) => FoodItem | undefined
): MicronutrientValues {
  if (entry.micros) return entry.micros;
  const food = lookupFood(entry.foodId);
  if (food) {
    return computeMicronutrientsForGrams(food, entry.totalGrams);
  }
  return {
    fiber: 0,
    sodium: 0,
    iron: 0,
    calcium: 0,
    potassium: 0,
    vitaminA: 0,
    vitaminC: 0,
    vitaminD: 0,
    vitaminB12: 0,
  };
}

export function sumDayMicronutrients(
  dayLog: DayLog | undefined,
  lookupFood: (id: string) => FoodItem | undefined
): MicronutrientValues {
  const zero: MicronutrientValues = {
    fiber: 0,
    sodium: 0,
    iron: 0,
    calcium: 0,
    potassium: 0,
    vitaminA: 0,
    vitaminC: 0,
    vitaminD: 0,
    vitaminB12: 0,
  };
  if (!dayLog) return zero;

  const allEntries = [
    ...dayLog.breakfast,
    ...dayLog.lunch,
    ...dayLog.dinner,
    ...dayLog.snacks,
  ];

  return allEntries.reduce<MicronutrientValues>((acc, entry) => {
    const m = getEntryMicronutrients(entry, lookupFood);
    return {
      fiber: Number((acc.fiber + m.fiber).toFixed(1)),
      sodium: acc.sodium + m.sodium,
      iron: Number((acc.iron + m.iron).toFixed(1)),
      calcium: acc.calcium + m.calcium,
      potassium: acc.potassium + m.potassium,
      vitaminA: acc.vitaminA + m.vitaminA,
      vitaminC: Number((acc.vitaminC + m.vitaminC).toFixed(1)),
      vitaminD: acc.vitaminD + m.vitaminD,
      vitaminB12: Number((acc.vitaminB12 + m.vitaminB12).toFixed(2)),
    };
  }, zero);
}

export function calculateBodyMetrics(
  weightKg: number,
  heightCm: number,
  activityLevel: ActivityLevel
): {
  bmi: number;
  bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese';
  bmr: number;
  tdee: number;
  deficitDelta: number;
  suggestedCalories: number;
} {
  const safeWeight = Math.max(30, weightKg);
  const safeHeight = Math.max(110, heightCm);
  const heightM = safeHeight / 100;
  const bmi = Number((safeWeight / (heightM * heightM)).toFixed(1));

  let bmiCategory: 'Underweight' | 'Normal' | 'Overweight' | 'Obese' = 'Normal';
  if (bmi < 18.5) bmiCategory = 'Underweight';
  else if (bmi < 25) bmiCategory = 'Normal';
  else if (bmi < 30) bmiCategory = 'Overweight';
  else bmiCategory = 'Obese';

  // Neutral Mifflin-St Jeor baseline
  const bmr = Math.round(10 * safeWeight + 6.25 * safeHeight - 145);
  const activity =
    ACTIVITY_LEVEL_CONFIG.find((a) => a.id === activityLevel) ??
    ACTIVITY_LEVEL_CONFIG[1];
  const tdee = Math.round(bmr * activity.multiplier);

  let deficitDelta = -200;
  if (bmi < 18.5) deficitDelta = 250;
  else if (bmi < 23) deficitDelta = -150;
  else if (bmi < 25) deficitDelta = -300;
  else if (bmi < 30) deficitDelta = -450;
  else deficitDelta = -550;

  const suggestedCalories = Math.max(
    1200,
    Math.round((tdee + deficitDelta) / 10) * 10
  );

  return {
    bmi,
    bmiCategory,
    bmr,
    tdee,
    deficitDelta,
    suggestedCalories,
  };
}

export function recalculateDynamicMacros(
  calorieTarget: number,
  weightKg: number,
  activityLevel: ActivityLevel
): DailyTargets {
  const safeCalories = Math.max(800, Math.round(calorieTarget));
  const safeWeight = Math.max(35, weightKg);

  const proteinFactorMap: Record<ActivityLevel, number> = {
    sedentary: 1.3,
    light: 1.5,
    moderate: 1.7,
    active: 1.9,
  };

  const targetProteinByWeight = Math.round(
    safeWeight * proteinFactorMap[activityLevel]
  );
  const maxProteinByCalories = Math.floor((safeCalories * 0.36) / 4);
  const protein = Math.max(
    45,
    Math.min(targetProteinByWeight, maxProteinByCalories)
  );

  const fat = Math.max(30, Math.round((safeCalories * 0.27) / 9));
  const remainingForCarbs = Math.max(200, safeCalories - protein * 4 - fat * 9);
  const carbs = Math.max(50, Math.round(remainingForCarbs / 4));

  return {
    calories: safeCalories,
    protein,
    carbs,
    fat,
  };
}

export const MINDFUL_EATING_TIPS: string[] = [
  'Eat mindfully without rushing — put down your phone and savor each bite.',
  'Pause halfway through your plate for 30 seconds to notice natural fullness.',
  'Start your meal with fiber-rich sabzi or salad before moving to rice and rotis.',
  'Drink a glass of water 15 minutes before eating to support steady digestion.',
  'Keep portions balanced rather than skipping meals — consistency beats restriction.',
  'Chew slowly and aim for 15–20 minutes per meal so satiety signals catch up.',
];

export function getGreetingAndAdvice(
  name: string,
  hour: number,
  tipIndexOffset = 0
): {
  greeting: string;
  mealContext: string;
  tip: string;
} {
  const trimmed = name.trim();
  let timeGreeting = 'Good evening';
  let mealContext = 'Wind down with a light, protein-rich dinner.';
  let baseTipIdx = 2;

  if (hour >= 5 && hour < 12) {
    timeGreeting = 'Good morning';
    mealContext = 'Time for a nourishing breakfast to steady your energy.';
    baseTipIdx = 0;
  } else if (hour >= 12 && hour < 17) {
    timeGreeting = 'Good afternoon';
    mealContext = 'Fuel your afternoon lunch with balanced dal, veggies, and grains.';
    baseTipIdx = 1;
  } else if (hour >= 17 && hour < 20) {
    timeGreeting = 'Good evening';
    mealContext = 'Keep evening snacks mindful and prep for a calm dinner.';
    baseTipIdx = 3;
  }

  const greeting = trimmed ? `${timeGreeting}, ${trimmed}` : timeGreeting;
  const tip =
    MINDFUL_EATING_TIPS[
      (baseTipIdx + tipIndexOffset) % MINDFUL_EATING_TIPS.length
    ];

  return { greeting, mealContext, tip };
}

export function createEmptyDayLog(): DayLog {
  return {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };
}

export function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + deltaDays);
  return formatDateKey(date);
}

export function formatDateHeading(dateKey: string, todayKey: string): string {
  if (dateKey === todayKey) return 'Today';
  const yesterdayKey = shiftDateKey(todayKey, -1);
  if (dateKey === yesterdayKey) return 'Yesterday';
  const tomorrowKey = shiftDateKey(todayKey, 1);
  if (dateKey === tomorrowKey) return 'Tomorrow';

  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

export function formatFullDateLabel(dateKey: string): string {
  const d = parseDateKey(dateKey);
  return d.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function evaluateAdherence(calories: number, target: number): AdherenceStatus {
  if (calories <= 0) return 'unlogged';
  const ratio = calories / Math.max(target, 1);
  if (ratio >= 0.8 && ratio <= 1.08) return 'on_target';
  return 'off_target';
}

export function build90DayHeatmap(
  todayKey: string,
  targetCalories: number,
  logsByDate: Record<string, DayLog>
): HeatmapDay[] {
  const days: HeatmapDay[] = [];

  for (let offset = -89; offset <= 0; offset++) {
    const key = shiftDateKey(todayKey, offset);
    const isToday = offset === 0;
    const liveLog = logsByDate[key];

    let calories = 0;
    if (liveLog) {
      calories = sumDayMacros(liveLog).calories;
    } else if (!isToday) {
      const seed = Math.abs(offset * 37 + 19) % 100;
      if (seed < 14) {
        calories = 0;
      } else if (seed < 74) {
        const variance = 0.87 + ((seed * 13) % 16) / 100;
        calories = Math.round(targetCalories * variance);
      } else if (seed < 90) {
        const over = 1.12 + ((seed * 7) % 18) / 100;
        calories = Math.round(targetCalories * over);
      } else {
        calories = Math.round(targetCalories * 0.62);
      }
    }

    days.push({
      dateKey: key,
      label: formatFullDateLabel(key),
      calories,
      target: targetCalories,
      status: evaluateAdherence(calories, targetCalories),
      isToday,
    });
  }

  return days;
}

export function formatWeightDisplay(
  weightKg: number,
  unit: WeightUnitPref = 'kg'
): string {
  if (unit === 'lbs') {
    const lbs = Number((weightKg * 2.20462).toFixed(1));
    return `${lbs} lbs`;
  }
  return `${weightKg} kg`;
}

/**
 * Modular rule-based day meal & workout insight generator.
 * Structured cleanly so extra heuristic rules or a mini Antigravity AI model
 * can be plugged in later without changing UI components.
 */
export function generateDayMealInsights(
  dayLogs: DayLog,
  targets: DailyTargets,
  workouts: WorkoutEntry[] = [],
  lookupFood?: (id: string) => FoodItem | undefined
): DayInsight[] {
  const insights: DayInsight[] = [];
  const totals = sumDayMacros(dayLogs);
  const allEntries = [
    ...dayLogs.breakfast,
    ...dayLogs.lunch,
    ...dayLogs.dinner,
    ...dayLogs.snacks,
  ];

  const totalBurn = workouts.reduce((sum, w) => sum + w.caloriesBurned, 0);

  if (allEntries.length === 0) {
    return [
      {
        id: 'empty-day',
        category: 'Daily Log',
        title: 'No meals logged for this day yet',
        metricLabel: `0 / ${targets.calories} kcal`,
        summary:
          'Log your breakfast, lunch, or snacks on the Dashboard to unlock protein adequacy, fiber balance, and meal distribution insights.',
        tone: 'neutral',
      },
    ];
  }

  // 1. Protein Adequacy
  const proteinPct = Math.round(
    (totals.protein / Math.max(targets.protein, 1)) * 100
  );
  const proteinGap = Math.max(0, Math.round(targets.protein - totals.protein));
  if (proteinPct >= 85) {
    insights.push({
      id: 'protein-adequacy',
      category: 'Protein Adequacy',
      title: 'Strong protein coverage today',
      metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
      summary:
        'You are hitting your lean-mass retention zone for the day. Steady protein keeps satiety high and protects muscle during a deficit.',
      tone: 'positive',
    });
  } else if (proteinPct >= 50) {
    insights.push({
      id: 'protein-adequacy',
      category: 'Protein Adequacy',
      title: `About ${proteinGap}g protein remaining`,
      metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
      summary:
        'You are on track partway through the day. Adding 1 katori dahi, 2 boiled eggs, paneer bhurji, or dal at your next meal will close the gap.',
      tone: 'neutral',
    });
  } else {
    insights.push({
      id: 'protein-adequacy',
      category: 'Protein Adequacy',
      title: 'Protein intake is light so far',
      metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
      summary:
        `You still need ${proteinGap}g of protein to reach your goal. Prioritize protein-dense Indian staples like sprouts chaat, paneer tikka, chicken curry, or besan chilla.`,
      tone: 'caution',
    });
  }

  // 2. Carb & Fiber Balance
  let totalFiber = 0;
  if (lookupFood) {
    totalFiber = sumDayMicronutrients(dayLogs, lookupFood).fiber;
  } else {
    totalFiber = Number(
      allEntries
        .reduce((acc, e) => acc + (e.micros?.fiber ?? 0), 0)
        .toFixed(1)
    );
  }
  const fiberTarget = 30;
  const carbToFiberRatio =
    totalFiber > 0 ? Number((totals.carbs / totalFiber).toFixed(1)) : 99;

  if (totalFiber >= 22 || (totalFiber >= 12 && carbToFiberRatio <= 10)) {
    insights.push({
      id: 'carb-fiber',
      category: 'Carb & Fiber Balance',
      title: 'Well-buffered carbs with solid fiber',
      metricLabel: `${totalFiber}g fiber · ${Math.round(totals.carbs)}g carbs`,
      summary:
        'Your meals include meaningful fiber alongside carbohydrates, which slows glucose absorption and prevents sharp post-meal energy dips.',
      tone: 'positive',
    });
  } else {
    insights.push({
      id: 'carb-fiber',
      category: 'Carb & Fiber Balance',
      title: 'Pair carbs with more fiber & greens',
      metricLabel: `${totalFiber}g / ${fiberTarget}g fiber goal`,
      summary:
        'Fiber is currently modest relative to carbs. Adding dry sabzi (bhindi, aloo gobi), tiffin sambar, or moong sprouts helps blunt glucose spikes.',
      tone: 'caution',
    });
  }

  // 3. Meal Calorie Share & Oil/Fat Balance
  const mealShares = MEAL_CONFIG.map((cfg) => ({
    id: cfg.id,
    label: cfg.label,
    calories: sumMacros(dayLogs[cfg.id]).calories,
    count: dayLogs[cfg.id].length,
  }));
  const topMeal = [...mealShares].sort((a, b) => b.calories - a.calories)[0];
  const topMealPct =
    totals.calories > 0
      ? Math.round((topMeal.calories / totals.calories) * 100)
      : 0;
  const fatPct = Math.round((totals.fat / Math.max(targets.fat, 1)) * 100);
  const extraOilCount = allEntries.filter(
    (e) => e.oilLevel === 'extra'
  ).length;

  insights.push({
    id: 'meal-oil-share',
    category: 'Meal & Fat Distribution',
    title: `${topMeal.label} leads today at ${topMealPct}% of intake`,
    metricLabel: `${topMeal.calories} kcal · Fats ${Math.round(totals.fat)}g / ${targets.fat}g`,
    summary:
      fatPct > 105 || extraOilCount > 0
        ? `Fat intake is at ${fatPct}% of your daily limit${extraOilCount > 0 ? ` (${extraOilCount} extra-oil/ghee item logged)` : ''}. Opting for Dry phulkas or Low Oil preparation on later meals keeps calories balanced.`
        : `Fats sit cleanly at ${fatPct}% of target (${Math.round(totals.fat)}g), leaving comfortable room for balanced evening cooking.`,
    tone: fatPct > 105 ? 'caution' : 'positive',
  });

  // 4. Skipped Meals & Workout Net Summary
  const emptyMeals = mealShares.filter((m) => m.count === 0).map((m) => m.label);
  const netCalories = totals.calories - totalBurn;

  if (emptyMeals.length > 0) {
    insights.push({
      id: 'skipped-meals-activity',
      category: 'Meals & Movement',
      title: `${emptyMeals.join(' & ')} not logged yet`,
      metricLabel:
        totalBurn > 0
          ? `Net ${netCalories} kcal (−${totalBurn} burn)`
          : `${Math.max(0, targets.calories - totals.calories)} kcal food budget left`,
      summary:
        totalBurn > 0
          ? `You have ${Math.max(0, targets.calories - totals.calories)} kcal remaining in your food goal plus ${totalBurn} kcal burned from movement. Keep ${emptyMeals[0].toLowerCase()} light and protein-rich.`
          : `You still have ${Math.max(0, targets.calories - totals.calories)} kcal available for ${emptyMeals.join(' and ').toLowerCase()} without exceeding your daily target.`,
      tone: 'neutral',
    });
  } else {
    insights.push({
      id: 'meals-complete-activity',
      category: 'Meals & Movement',
      title: 'All four meal slots logged today',
      metricLabel:
        totalBurn > 0
          ? `Eaten ${totals.calories} · Burn ${totalBurn} · Net ${netCalories}`
          : `${totals.calories} / ${targets.calories} kcal`,
      summary:
        totalBurn > 0
          ? `Consistent 4-meal structure paired with ${totalBurn} kcal of movement gives a net balance of ${netCalories} kcal for the day.`
          : 'All four daily meal windows are accounted for, helping keep evening hunger predictable.',
      tone: 'positive',
    });
  }

  return insights;
}

