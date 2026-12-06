export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export type MeasurementType = 'flat' | 'bowl_liquid' | 'countable';

export type FlatSize = 'small' | 'medium' | 'large';
export type BowlLiquidUnit = 'katori' | 'large_bowl' | 'tbsp' | 'grams';
export type CountableUnit = 'piece' | 'grams';

export type OilLevel = 'none' | 'low' | 'standard' | 'extra';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active';

export type ThemeMode = 'light' | 'dark';
export type AccentScheme = 'emerald' | 'ocean' | 'amber' | 'violet';

export type AppTab = 'dashboard' | 'nutrition';
export type DailyNutritionSubTab = 'summary' | 'insights';

export type DefaultBowlUnitPref = 'katori' | 'large_bowl' | 'grams';
export type DefaultFlatSizePref = 'small' | 'medium' | 'large';
export type WeightUnitPref = 'kg' | 'lbs';

export interface DayInsight {
  id: string;
  category: string;
  title: string;
  metricLabel: string;
  summary: string;
  tone: 'positive' | 'caution' | 'neutral';
}

export type WorkoutActivity =
  | 'swimming'
  | 'jogging'
  | 'brisk_walk'
  | 'cycling'
  | 'strength_training'
  | 'yoga';

export type WorkoutIntensity = 'light' | 'moderate' | 'vigorous';

export interface WorkoutEntry {
  id: string;
  activity: WorkoutActivity;
  activityLabel: string;
  intensity: WorkoutIntensity;
  durationMinutes: number;
  met: number;
  caloriesBurned: number;
  loggedAt: string;
}

export type FoodCategory =
  | 'South Indian'
  | 'Breads & Rotis'
  | 'Rice & Grains'
  | 'Dals & Curries'
  | 'Breakfast & Snacks'
  | 'Dairy & Protein'
  | 'Beverages';

export interface MicronutrientValues {
  fiber: number; // g
  sodium: number; // mg
  iron: number; // mg
  calcium: number; // mg
  potassium: number; // mg
  vitaminA: number; // mcg
  vitaminC: number; // mg
  vitaminD: number; // IU
  vitaminB12: number; // mcg
}

export interface MacroValues {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FullNutritionValues extends MacroValues {
  micros: MicronutrientValues;
}

export interface FoodItem {
  id: string;
  name: string;
  aliases: string[];
  category: FoodCategory;
  measurementType: MeasurementType;
  per100g: MacroValues;
  microsPer100g?: Partial<MicronutrientValues>;
  standardServingLabel: string;
  standardServingGrams: number;
  flatGrams?: {
    small: number;
    medium: number;
    large: number;
  };
  bowlGrams?: {
    katori: number;
    largeBowl: number;
    tbsp: number;
  };
  pieceGrams?: number;
  pieceLabel?: string;
  oilProfile?: {
    showProminent: boolean;
    defaultLevel: OilLevel;
    baseOilGramsPerServing: number;
  };
}

export interface PortionSelection {
  unit: FlatSize | BowlLiquidUnit | CountableUnit;
  quantity: number;
  oilLevel?: OilLevel;
}

export interface LoggedFoodEntry {
  id: string;
  foodId: string;
  foodName: string;
  meal: MealType;
  portionLabel: string;
  totalGrams: number;
  oilLevel?: OilLevel;
  macros: MacroValues;
  micros?: MicronutrientValues;
  loggedAt: string;
}

export type DayLog = Record<MealType, LoggedFoodEntry[]>;

export interface DailyTargets {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface WeightEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD
  weightKg: number;
}

export interface BodyProfile {
  heightCm: number;
  activityLevel: ActivityLevel;
  useSmartDeficit: boolean;
  weightHistory: WeightEntry[];
}

export interface UserPreferences {
  name: string;
  theme: ThemeMode;
  accent: AccentScheme;
  defaultBowlUnit: DefaultBowlUnitPref;
  defaultFlatSize: DefaultFlatSizePref;
  weightUnit: WeightUnitPref;
  showMindfulTips: boolean;
  showMealMacroDetails: boolean;
}

export type AdherenceStatus = 'on_target' | 'off_target' | 'unlogged';

export interface HeatmapDay {
  dateKey: string;
  label: string;
  calories: number;
  target: number;
  status: AdherenceStatus;
  isToday: boolean;
}
