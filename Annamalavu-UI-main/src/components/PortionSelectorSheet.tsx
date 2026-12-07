import { ArrowLeft, Droplets, Minus, Plus, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  BowlLiquidUnit,
  CountableUnit,
  FlatSize,
  FlatUnit,
  FoodItem,
  MealType,
  OilLevel,
  PortionSelection,
  UserPreferences,
} from '../types/nutrition';
import {
  computeMacrosForGrams,
  computeOilDelta,
  computePortionGrams,
  getDefaultOilLevel,
  getDefaultPortion,
  MEAL_CONFIG,
  OIL_LEVEL_OPTIONS,
  supportsOilControl,
} from '../utils/nutritionCalc';

interface PortionSelectorSheetProps {
  food: FoodItem | null;
  meal: MealType | null;
  preferences?: Pick<UserPreferences, 'defaultFlatSize' | 'defaultBowlUnit'>;
  onBack: () => void;
  onClose: () => void;
  onConfirmAdd: (food: FoodItem, meal: MealType, selection: PortionSelection) => void;
}

export function PortionSelectorSheet({
  food,
  meal,
  preferences,
  onBack,
  onClose,
  onConfirmAdd,
}: PortionSelectorSheetProps) {
  const [selection, setSelection] = useState<PortionSelection>({
    unit: 'medium',
    quantity: 1,
    oilLevel: 'standard',
  });

  useEffect(() => {
    if (food) {
      setSelection(getDefaultPortion(food, preferences));
    }
  }, [food, preferences]);

  useEffect(() => {
    if (!food || !meal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [food, meal, onClose]);

  const mealLabel = useMemo(() => {
    return MEAL_CONFIG.find((m) => m.id === meal)?.label ?? 'Meal';
  }, [meal]);

  if (!food || !meal) return null;

  const showOilSelector = supportsOilControl(food);
  const currentOilLevel: OilLevel =
    selection.oilLevel ?? getDefaultOilLevel(food);

  const totalGrams = computePortionGrams(food, selection);
  const liveMacros = computeMacrosForGrams(food, totalGrams, currentOilLevel);
  const oilDelta = computeOilDelta(food, totalGrams, currentOilLevel);

  const isGramMode = selection.unit === 'grams';
  const stepAmount = isGramMode ? 10 : 0.5;
  const minQty = isGramMode ? 10 : 0.5;

  const handleStep = (delta: number) => {
    setSelection((prev) => {
      const next = Number((prev.quantity + delta).toFixed(1));
      return {
        ...prev,
        quantity: Math.max(minQty, next),
      };
    });
  };

  const handleUnitChange = (
    nextUnit: FlatUnit | BowlLiquidUnit | CountableUnit
  ) => {
    setSelection((prev) => {
      if (nextUnit === 'grams' && prev.unit !== 'grams') {
        const currentGrams = computePortionGrams(food, prev);
        return {
          ...prev,
          unit: 'grams',
          quantity: Math.max(10, currentGrams || food.standardServingGrams),
        };
      }
      if (nextUnit !== 'grams' && prev.unit === 'grams') {
        return {
          ...prev,
          unit: nextUnit,
          quantity: 1,
        };
      }
      return {
        ...prev,
        unit: nextUnit,
      };
    });
  };

  const flatSizes: { id: FlatUnit; label: string; sub: string }[] = [
    {
      id: 'small',
      label: 'Small',
      sub: `${food.flatGrams?.small ?? Math.round(food.standardServingGrams * 0.75)}g`,
    },
    {
      id: 'medium',
      label: 'Medium',
      sub: `${food.flatGrams?.medium ?? food.standardServingGrams}g`,
    },
    {
      id: 'large',
      label: 'Large',
      sub: `${food.flatGrams?.large ?? Math.round(food.standardServingGrams * 1.35)}g`,
    },
    {
      id: 'grams',
      label: 'Grams',
      sub: 'Exact weight',
    },
  ];

  const katoriGrams = food.bowlGrams?.katori ?? 150;
  const bowlUnits: { id: BowlLiquidUnit; label: string; sub: string }[] = [
    {
      id: 'katori',
      label: 'Katori',
      sub: `${katoriGrams}g`,
    },
    {
      id: 'small_bowl',
      label: 'Small Bowl',
      sub: `${food.bowlGrams?.smallBowl ?? Math.max(20, Math.round(katoriGrams * 0.75))}g`,
    },
    {
      id: 'medium_bowl',
      label: 'Medium Bowl',
      sub: `${food.bowlGrams?.mediumBowl ?? Math.max(35, Math.round(katoriGrams * 1.2))}g`,
    },
    {
      id: 'large_bowl',
      label: 'Large Bowl',
      sub: `${food.bowlGrams?.largeBowl ?? Math.max(50, Math.round(katoriGrams * 1.65))}g`,
    },
    ...(food.pieceGrams
      ? [
          {
            id: 'piece' as BowlLiquidUnit,
            label: food.pieceLabel ? `${food.pieceLabel}s` : 'Pieces',
            sub: `1 = ${food.pieceGrams}g`,
          },
        ]
      : [
          {
            id: 'tbsp' as BowlLiquidUnit,
            label: 'Tablespoon',
            sub: `${food.bowlGrams?.tbsp ?? 15}g`,
          },
        ]),
    {
      id: 'grams',
      label: 'Grams',
      sub: 'Exact weight',
    },
  ];

  const countableUnits: { id: CountableUnit; label: string; sub: string }[] = [
    {
      id: 'piece',
      label: food.pieceLabel ? `${food.pieceLabel}s` : 'Pieces',
      sub: `1 = ${food.pieceGrams ?? food.standardServingGrams}g`,
    },
    {
      id: 'grams',
      label: 'Grams',
      sub: 'Exact weight',
    },
  ];

  const isSmallPieceMode =
    selection.unit === 'piece' && (food.pieceGrams ?? 50) <= 10;
  const quickQuantities = isGramMode
    ? [50, 100, 150, 200]
    : isSmallPieceMode
      ? [1, 3, 5, 10, 15]
      : [0.5, 1, 1.5, 2, 3];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="portion-sheet-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-h-[88vh] sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 sm:px-5 sm:pt-5">
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to food search"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <h2
              id="portion-sheet-title"
              className="truncate font-display text-base font-bold text-slate-900 dark:text-slate-100 sm:text-lg"
            >
              {food.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {food.category}
              {food.foodCode ? (
                <>
                  <span aria-hidden="true"> · </span>
                  <span className="font-medium">{food.foodCode}</span>
                </>
              ) : null}
              <span aria-hidden="true"> · </span>
              <span className="tabular-nums">{totalGrams}g total</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close portion selector"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Live Macro Readout */}
          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/70">
            <div className="flex items-baseline justify-between border-b border-slate-200/70 pb-3 dark:border-slate-700/70">
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Total Energy
              </span>
              <div className="flex items-baseline gap-1 tabular-nums">
                <span className="font-display text-3xl font-bold text-slate-900 dark:text-slate-100">
                  {liveMacros.calories}
                </span>
                <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                  kcal
                </span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-4 gap-2 text-center">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Protein</p>
                <p className="mt-0.5 text-base font-bold text-[var(--accent-700)] dark:text-[var(--accent-text-dark)] tabular-nums">
                  {liveMacros.protein}g
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Carbs</p>
                <p className="mt-0.5 text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                  {liveMacros.carbs}g
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Fats</p>
                <p className="mt-0.5 text-base font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  {liveMacros.fat}g
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Sugar</p>
                <p className="mt-0.5 text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                  {liveMacros.sugar ?? 0}g
                </p>
              </div>
            </div>
          </div>

          {/* Smart Indian Measurement Selector */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              {food.measurementType === 'flat'
                ? 'Select Size'
                : 'Select Serving Unit'}
            </p>

            {food.measurementType === 'flat' && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {flatSizes.map((item) => {
                  const active = selection.unit === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleUnitChange(item.id)}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-all ${
                        active
                          ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-sm font-semibold whitespace-nowrap">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {food.measurementType === 'bowl_liquid' && (
              <div className="grid grid-cols-2 gap-2">
                {bowlUnits.map((item) => {
                  const active = selection.unit === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleUnitChange(item.id)}
                      className={`flex min-h-[54px] flex-col items-start justify-center rounded-2xl border px-3.5 py-2 text-left transition-all ${
                        active
                          ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-sm font-semibold whitespace-nowrap">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {food.measurementType === 'countable' && (
              <div className="grid grid-cols-2 gap-2">
                {countableUnits.map((item) => {
                  const active = selection.unit === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleUnitChange(item.id)}
                      className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border px-3 py-2 text-center transition-all ${
                        active
                          ? 'border-[var(--accent-600)] bg-[var(--accent-50)] text-[var(--accent-900)] dark:bg-[var(--accent-soft-dark)] dark:text-slate-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <span className="text-sm font-semibold whitespace-nowrap">
                        {item.label}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {item.sub}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Oil / Ghee Level Selector */}
          {showOilSelector && (
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Droplets className="h-3.5 w-3.5 text-amber-500" />
                  <span>Oil / Ghee Level</span>
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                  {oilDelta.calorieDelta === 0
                    ? 'Standard recipe'
                    : `${oilDelta.calorieDelta > 0 ? '+' : ''}${oilDelta.calorieDelta} kcal · ${oilDelta.fatDelta > 0 ? '+' : ''}${oilDelta.fatDelta}g fat`}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                {OIL_LEVEL_OPTIONS.map((opt) => {
                  const active = currentOilLevel === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        setSelection((prev) => ({ ...prev, oilLevel: opt.id }))
                      }
                      className={`flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition-all ${
                        active
                          ? 'border-amber-500 bg-amber-50 text-amber-950 dark:bg-amber-500/20 dark:text-amber-200'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <span className="text-xs font-semibold leading-tight">
                        {opt.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quantity Stepper */}
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
              Quantity {isGramMode ? '(grams)' : ''}
            </p>

            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-2 dark:border-slate-700 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => handleStep(-stepAmount)}
                disabled={selection.quantity <= minQty}
                aria-label="Decrease quantity"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200 disabled:opacity-40 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
              >
                <Minus className="h-5 w-5" />
              </button>

              {isGramMode ? (
                <div className="flex items-baseline justify-center gap-1">
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    step={5}
                    value={selection.quantity}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val >= 0) {
                        setSelection((prev) => ({ ...prev, quantity: val }));
                      }
                    }}
                    aria-label="Weight in grams"
                    className="w-24 bg-transparent text-center font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums focus:outline-none"
                  />
                  <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                    g
                  </span>
                </div>
              ) : (
                <span className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                  {Number.isInteger(selection.quantity)
                    ? selection.quantity
                    : selection.quantity.toFixed(1)}
                </span>
              )}

              <button
                type="button"
                onClick={() => handleStep(stepAmount)}
                aria-label="Increase quantity"
                className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[var(--accent-50)] text-[var(--accent-700)] transition-colors hover:bg-[var(--accent-100)] dark:bg-[var(--accent-soft-dark)] dark:text-[var(--accent-text-dark)]"
              >
                <Plus className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap gap-2">
              {quickQuantities.map((val) => {
                const isSelected = selection.quantity === val;
                return (
                  <button
                    key={val}
                    type="button"
                    onClick={() =>
                      setSelection((prev) => ({ ...prev, quantity: val }))
                    }
                    className={`min-h-[38px] rounded-xl px-3.5 text-xs font-semibold tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    {isGramMode
                      ? `${val}g`
                      : selection.unit === 'katori'
                        ? `${val} Katori`
                        : val}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Confirm CTA */}
        <div className="border-t border-slate-100 bg-white px-5 py-4 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() =>
              onConfirmAdd(food, meal, {
                ...selection,
                oilLevel: showOilSelector ? currentOilLevel : undefined,
              })
            }
            className="flex h-12 w-full items-center justify-center rounded-2xl bg-[var(--accent-600)] px-6 text-sm font-semibold text-white shadow-sm transition-all hover:bg-[var(--accent-700)] active:scale-[0.99]"
          >
            Add to {mealLabel} · {liveMacros.calories} kcal
          </button>
        </div>
      </div>
    </div>
  );
}
