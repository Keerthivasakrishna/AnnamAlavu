import {
  DailyTargets,
  DayInsight,
  DayLog,
  FoodItem,
  LoggedFoodEntry,
  MacroValues,
  MealType,
  MicronutrientValues,
  WorkoutEntry,
} from '../types/nutrition';
import {
  MEAL_CONFIG,
  sumDayMacros,
  sumDayMicronutrients,
  sumMacros,
} from './nutritionCalc';

export interface MealShareSummary {
  id: MealType;
  label: string;
  calories: number;
  protein: number;
  count: number;
}

export interface DayMealInsightContext {
  dateKey?: string;
  dayLogs: DayLog;
  allEntries: LoggedFoodEntry[];
  totals: MacroValues;
  micros: MicronutrientValues;
  targets: DailyTargets;
  workouts: WorkoutEntry[];
  totalBurn: number;
  netCalories: number;
  mealShares: MealShareSummary[];
  lookupFood?: (id: string) => FoodItem | undefined;
}

/**
 * Synchronous rule signature for extensible heuristic checks.
 */
export type MealInsightRule = (
  ctx: DayMealInsightContext
) => DayInsight | DayInsight[] | null;

/**
 * Async-capable provider interface so a local mini AI model (e.g., WebLLM /
 * Gemini Nano) or remote scoring service can augment or replace rule insights
 * without changing any React components.
 */
export interface MealInsightProvider {
  id: string;
  generate(ctx: DayMealInsightContext): Promise<DayInsight[]> | DayInsight[];
}

export function buildDayMealInsightContext(
  dayLogs: DayLog,
  targets: DailyTargets,
  workouts: WorkoutEntry[] = [],
  lookupFood?: (id: string) => FoodItem | undefined,
  dateKey?: string
): DayMealInsightContext {
  const totals = sumDayMacros(dayLogs);
  const allEntries = [
    ...dayLogs.breakfast,
    ...dayLogs.lunch,
    ...dayLogs.dinner,
    ...dayLogs.snacks,
  ];
  const totalBurn = workouts.reduce(
    (sum, w) => sum + Math.max(0, w.caloriesBurned || 0),
    0
  );
  const netCalories = totals.calories - totalBurn;

  const micros: MicronutrientValues = lookupFood
    ? sumDayMicronutrients(dayLogs, lookupFood)
    : allEntries.reduce<MicronutrientValues>(
        (acc, e) => ({
          fiber: Number((acc.fiber + (e.micros?.fiber ?? 0)).toFixed(1)),
          sodium: acc.sodium + (e.micros?.sodium ?? 0),
          iron: Number((acc.iron + (e.micros?.iron ?? 0)).toFixed(1)),
          calcium: acc.calcium + (e.micros?.calcium ?? 0),
          potassium: acc.potassium + (e.micros?.potassium ?? 0),
          vitaminA: acc.vitaminA + (e.micros?.vitaminA ?? 0),
          vitaminC: Number(
            (acc.vitaminC + (e.micros?.vitaminC ?? 0)).toFixed(1)
          ),
          vitaminD: acc.vitaminD + (e.micros?.vitaminD ?? 0),
          vitaminB12: Number(
            (acc.vitaminB12 + (e.micros?.vitaminB12 ?? 0)).toFixed(2)
          ),
        }),
        {
          fiber: 0,
          sodium: 0,
          iron: 0,
          calcium: 0,
          potassium: 0,
          vitaminA: 0,
          vitaminC: 0,
          vitaminD: 0,
          vitaminB12: 0,
        }
      );

  const mealShares: MealShareSummary[] = MEAL_CONFIG.map((cfg) => {
    const m = sumMacros(dayLogs[cfg.id]);
    return {
      id: cfg.id,
      label: cfg.label,
      calories: m.calories,
      protein: m.protein,
      count: dayLogs[cfg.id].length,
    };
  });

  return {
    dateKey,
    dayLogs,
    allEntries,
    totals,
    micros,
    targets,
    workouts,
    totalBurn,
    netCalories,
    mealShares,
    lookupFood,
  };
}

const caloriePacingRule: MealInsightRule = (ctx) => {
  const { totals, targets, totalBurn, netCalories } = ctx;
  const target = Math.max(targets.calories, 1);
  const ratio = totals.calories / target;

  if (ratio > 1.12) {
    const over = Math.round(totals.calories - target);
    return {
      id: 'calorie-pacing',
      category: 'Calorie Pacing',
      title: `${over} kcal above daily target`,
      metricLabel:
        totalBurn > 0
          ? `Net ${netCalories} / ${target} kcal`
          : `${totals.calories} / ${target} kcal`,
      summary:
        totalBurn > 0 && netCalories <= target * 1.05
          ? `Food intake is slightly over target, but ${totalBurn} kcal of logged movement brings your net balance back near goal.`
          : 'Try swapping fried snacks or extra ghee for lighter dal, sabzi, or buttermilk on upcoming meals.',
      tone: totalBurn > 0 && netCalories <= target * 1.05 ? 'neutral' : 'caution',
    };
  }

  if (ratio >= 0.8 && ratio <= 1.12) {
    return {
      id: 'calorie-pacing',
      category: 'Calorie Pacing',
      title: 'Right inside your daily calorie target',
      metricLabel: `${totals.calories} / ${target} kcal (${Math.round(ratio * 100)}%)`,
      summary:
        totalBurn > 0
          ? `Steady calorie adherence paired with ${totalBurn} kcal burned gives a net intake of ${netCalories} kcal.`
          : 'Your logged meals sit cleanly inside the target window for sustainable progress.',
      tone: 'positive',
    };
  }

  return null;
};

const proteinAdequacyRule: MealInsightRule = (ctx) => {
  const { totals, targets } = ctx;
  const proteinPct = Math.round(
    (totals.protein / Math.max(targets.protein, 1)) * 100
  );
  const proteinGap = Math.max(0, Math.round(targets.protein - totals.protein));

  if (proteinPct >= 85) {
    return {
      id: 'protein-adequacy',
      category: 'Protein Adequacy',
      title: 'Strong protein coverage for this day',
      metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
      summary:
        'You are hitting your lean-mass retention zone. Steady protein keeps satiety high and protects muscle during a deficit.',
      tone: 'positive',
    };
  }

  if (proteinPct >= 50) {
    return {
      id: 'protein-adequacy',
      category: 'Protein Adequacy',
      title: `About ${proteinGap}g protein remaining`,
      metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
      summary:
        'You are partway to your protein goal. Adding 1 katori dahi, 2 boiled eggs, paneer bhurji, or thick dal at your next meal helps close the gap.',
      tone: 'neutral',
    };
  }

  return {
    id: 'protein-adequacy',
    category: 'Protein Adequacy',
    title: 'Protein intake is light so far',
    metricLabel: `${Math.round(totals.protein)}g / ${targets.protein}g (${proteinPct}%)`,
    summary: `You still need ${proteinGap}g of protein to reach your goal. Prioritize protein-dense staples like moong sprouts, paneer tikka, chicken curry, or besan chilla.`,
    tone: 'caution',
  };
};

const carbFiberRule: MealInsightRule = (ctx) => {
  const { totals, micros } = ctx;
  const totalFiber = micros.fiber;
  const fiberTarget = 30;
  const carbToFiberRatio =
    totalFiber > 0 ? Number((totals.carbs / totalFiber).toFixed(1)) : 99;

  if (totalFiber >= 22 || (totalFiber >= 12 && carbToFiberRatio <= 10)) {
    return {
      id: 'carb-fiber',
      category: 'Carb & Fiber Balance',
      title: 'Well-buffered carbs with solid fiber',
      metricLabel: `${totalFiber}g fiber · ${Math.round(totals.carbs)}g carbs`,
      summary:
        'Your logged meals pair carbohydrates with meaningful fiber, slowing glucose absorption and preventing post-meal energy dips.',
      tone: 'positive',
    };
  }

  return {
    id: 'carb-fiber',
    category: 'Carb & Fiber Balance',
    title: 'Pair carbs with more fiber & greens',
    metricLabel: `${totalFiber}g / ${fiberTarget}g fiber goal`,
    summary:
      'Fiber is modest relative to carbs. Adding dry sabzi (bhindi, palak, gobi), tiffin sambar, or whole millets helps blunt glucose spikes.',
    tone: 'caution',
  };
};

const mealOilShareRule: MealInsightRule = (ctx) => {
  const { totals, targets, mealShares, allEntries } = ctx;
  const topMeal = [...mealShares].sort((a, b) => b.calories - a.calories)[0];
  const topMealPct =
    totals.calories > 0
      ? Math.round((topMeal.calories / totals.calories) * 100)
      : 0;
  const fatPct = Math.round((totals.fat / Math.max(targets.fat, 1)) * 100);
  const extraOilCount = allEntries.filter(
    (e) => e.oilLevel === 'extra'
  ).length;

  return {
    id: 'meal-oil-share',
    category: 'Meal & Fat Distribution',
    title: `${topMeal.label} leads at ${topMealPct}% of intake`,
    metricLabel: `${topMeal.calories} kcal · Fats ${Math.round(totals.fat)}g / ${targets.fat}g`,
    summary:
      fatPct > 105 || extraOilCount > 0
        ? `Fat intake is at ${fatPct}% of your daily limit${extraOilCount > 0 ? ` (${extraOilCount} extra-oil/ghee item logged)` : ''}. Choosing Dry phulkas or Low Oil preparation balances total energy.`
        : `Fats sit cleanly at ${fatPct}% of target (${Math.round(totals.fat)}g), keeping cooking oils well controlled.`,
    tone: fatPct > 105 ? 'caution' : 'positive',
  };
};

const micronutrientSodiumRule: MealInsightRule = (ctx) => {
  const { micros } = ctx;
  if (micros.sodium > 2300) {
    return {
      id: 'sodium-watch',
      category: 'Sodium & Micros',
      title: 'Sodium is trending above daily limit',
      metricLabel: `${micros.sodium.toLocaleString('en-IN')} / 2,300 mg`,
      summary:
        'Logged dishes carry higher sodium (common with restaurant curries, pickles, or namkeen). Balance with potassium-rich foods like banana, coconut water, or palak.',
      tone: 'caution',
    };
  }

  if (micros.iron >= 12 || micros.calcium >= 600) {
    return {
      id: 'micronutrient-highlight',
      category: 'Micronutrient Density',
      title: 'Strong iron & calcium support today',
      metricLabel: `Fe ${micros.iron}mg · Ca ${micros.calcium}mg`,
      summary:
        'Your meal choices contribute solid iron and calcium density alongside daily macros.',
      tone: 'positive',
    };
  }

  return null;
};

const mealsAndMovementRule: MealInsightRule = (ctx) => {
  const { mealShares, targets, totals, totalBurn, netCalories } = ctx;
  const emptyMeals = mealShares
    .filter((m) => m.count === 0)
    .map((m) => m.label);

  if (emptyMeals.length > 0) {
    const remaining = Math.max(0, targets.calories - totals.calories);
    return {
      id: 'skipped-meals-activity',
      category: 'Meals & Movement',
      title: `${emptyMeals.join(' & ')} not logged yet`,
      metricLabel:
        totalBurn > 0
          ? `Net ${netCalories} kcal (−${totalBurn} burn)`
          : `${remaining} kcal budget left`,
      summary:
        totalBurn > 0
          ? `You have ${remaining} kcal remaining in your food goal plus ${totalBurn} kcal burned from movement. Keep ${emptyMeals[0].toLowerCase()} light and protein-rich.`
          : `You still have ${remaining} kcal available for ${emptyMeals.join(' and ').toLowerCase()} without exceeding your daily target.`,
      tone: 'neutral',
    };
  }

  return {
    id: 'meals-complete-activity',
    category: 'Meals & Movement',
    title: 'All four meal slots logged',
    metricLabel:
      totalBurn > 0
        ? `Eaten ${totals.calories} · Burn ${totalBurn} · Net ${netCalories}`
        : `${totals.calories} / ${targets.calories} kcal`,
    summary:
      totalBurn > 0
        ? `Consistent 4-meal structure paired with ${totalBurn} kcal of movement gives a net balance of ${netCalories} kcal for this day.`
        : 'All four daily meal windows are accounted for, helping keep evening hunger predictable.',
    tone: 'positive',
  };
};

const sugarIntakeRule: MealInsightRule = (ctx) => {
  const totalSugar = Number((ctx.totals.sugar ?? 0).toFixed(1));
  const sugarLimit = Math.max(ctx.targets.sugar || 36, 1);
  const sugarPct = Math.round((totalSugar / sugarLimit) * 100);

  const topSugaryEntry = [...ctx.allEntries]
    .filter((e) => (e.macros.sugar ?? 0) > 0)
    .sort((a, b) => (b.macros.sugar ?? 0) - (a.macros.sugar ?? 0))[0];

  const highSugarItemsCount = ctx.allEntries.filter(
    (e) => (e.macros.sugar ?? 0) >= 12
  ).length;

  if (totalSugar > sugarLimit) {
    const overG = Number((totalSugar - sugarLimit).toFixed(1));
    const topLabel = topSugaryEntry
      ? `${topSugaryEntry.foodName} (${topSugaryEntry.macros.sugar ?? 0}g)`
      : 'sweetened items';
    return {
      id: 'sugar-intake',
      category: 'Sugar Intake',
      title: `${overG}g above daily sugar limit`,
      metricLabel: `${totalSugar}g / ${sugarLimit}g (${sugarPct}%)`,
      summary: `Top sugar source today is ${topLabel}${highSugarItemsCount > 1 ? ` alongside ${highSugarItemsCount - 1} other high-sugar item(s)` : ''}. Swapping sweetened drinks or desserts for unsweetened chai, iced americano, or chaas curbs glucose spikes.`,
      tone: 'caution',
    };
  }

  if (highSugarItemsCount > 0 && sugarPct >= 75) {
    return {
      id: 'sugar-intake',
      category: 'Sugar Intake',
      title: 'Approaching daily sugar limit',
      metricLabel: `${totalSugar}g / ${sugarLimit}g (${sugarPct}%)`,
      summary: `${topSugaryEntry?.foodName ?? 'A logged sweet snack or drink'} accounts for much of today's sugar. Keep later snacks savory or protein-focused to stay under ${sugarLimit}g.`,
      tone: 'neutral',
    };
  }

  return {
    id: 'sugar-intake',
    category: 'Sugar Intake',
    title:
      totalSugar <= 15
        ? 'Low sugar load across meals'
        : 'Sugar intake well within daily limit',
    metricLabel: `${totalSugar}g / ${sugarLimit}g (${sugarPct}%)`,
    summary:
      totalSugar <= 15
        ? 'Minimal added/free sugars logged today, helping keep energy and cravings steady.'
        : `Total sugar stays comfortably under your ${sugarLimit}g target without sharp post-meal spikes.`,
    tone: 'positive',
  };
};

export const DEFAULT_MEAL_INSIGHT_RULES: MealInsightRule[] = [
  caloriePacingRule,
  proteinAdequacyRule,
  sugarIntakeRule,
  carbFiberRule,
  mealOilShareRule,
  micronutrientSodiumRule,
  mealsAndMovementRule,
];

/**
 * Generates insights reflecting the selected day's logged meals and workouts.
 * Supports injecting extra synchronous rules cleanly.
 */
export function generateDayMealInsights(
  dayLogs: DayLog,
  targets: DailyTargets,
  workouts: WorkoutEntry[] = [],
  lookupFood?: (id: string) => FoodItem | undefined,
  extraRules: MealInsightRule[] = [],
  dateKey?: string
): DayInsight[] {
  const ctx = buildDayMealInsightContext(
    dayLogs,
    targets,
    workouts,
    lookupFood,
    dateKey
  );

  if (ctx.allEntries.length === 0) {
    return [
      {
        id: 'empty-day',
        category: 'Daily Log',
        title: 'No meals logged for this day yet',
        metricLabel: `0 / ${targets.calories} kcal`,
        summary:
          'Log your breakfast, lunch, or snacks on the Dashboard to unlock calorie pacing, protein adequacy, fiber balance, and meal distribution insights.',
        tone: 'neutral',
      },
    ];
  }

  const insights: DayInsight[] = [];
  const seenIds = new Set<string>();
  const rules = [...DEFAULT_MEAL_INSIGHT_RULES, ...extraRules];

  for (const rule of rules) {
    const result = rule(ctx);
    if (!result) continue;
    const list = Array.isArray(result) ? result : [result];
    for (const item of list) {
      if (!seenIds.has(item.id)) {
        seenIds.add(item.id);
        insights.push(item);
      }
    }
  }

  return insights;
}

/**
 * Future-ready async hook for plugging in an on-device mini AI model or
 * cloud insight provider while keeping rule-based checks as instant fallback.
 */
export async function generateDayMealInsightsAsync(
  dayLogs: DayLog,
  targets: DailyTargets,
  workouts: WorkoutEntry[] = [],
  lookupFood?: (id: string) => FoodItem | undefined,
  provider?: MealInsightProvider,
  dateKey?: string
): Promise<DayInsight[]> {
  const baseline = generateDayMealInsights(
    dayLogs,
    targets,
    workouts,
    lookupFood,
    [],
    dateKey
  );
  if (!provider) return baseline;

  const ctx = buildDayMealInsightContext(
    dayLogs,
    targets,
    workouts,
    lookupFood,
    dateKey
  );
  if (ctx.allEntries.length === 0) return baseline;

  try {
    const aiInsights = await provider.generate(ctx);
    if (!Array.isArray(aiInsights) || aiInsights.length === 0) {
      return baseline;
    }
    const existingIds = new Set(aiInsights.map((i) => i.id));
    return [...aiInsights, ...baseline.filter((b) => !existingIds.has(b.id))];
  } catch {
    return baseline;
  }
}
