import { ChevronRight, Clock, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FOOD_CATEGORIES,
  INDIAN_FOODS,
  searchIndianFoods,
} from '../data/indianFoods';
import { FoodCategory, FoodItem, MealType } from '../types/nutrition';
import {
  computeMacrosForGrams,
  getDefaultOilLevel,
  MEAL_CONFIG,
} from '../utils/nutritionCalc';

interface SearchFoodModalProps {
  meal: MealType | null;
  recentFoods: FoodItem[];
  onClose: () => void;
  onSelectFood: (food: FoodItem) => void;
}

const PAGE_SIZE = 60;

export function SearchFoodModal({
  meal,
  recentFoods,
  onClose,
  onSelectFood,
}: SearchFoodModalProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    FoodCategory | 'All'
  >('All');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (meal) {
      setQuery('');
      setSelectedCategory('All');
      setVisibleLimit(PAGE_SIZE);
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
      return () => window.clearTimeout(timer);
    }
  }, [meal]);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [query, selectedCategory]);

  useEffect(() => {
    if (!meal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [meal, onClose]);

  const mealLabel = useMemo(() => {
    return MEAL_CONFIG.find((m) => m.id === meal)?.label ?? 'Meal';
  }, [meal]);

  const filteredFoods = useMemo(() => {
    return searchIndianFoods(query, selectedCategory);
  }, [query, selectedCategory]);

  if (!meal) return null;

  const isSearching = query.trim().length > 0 || selectedCategory !== 'All';
  const displayedFoods = filteredFoods.slice(0, visibleLimit);
  const hasMore = filteredFoods.length > visibleLimit;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="search-food-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl dark:bg-slate-900 dark:border dark:border-slate-800 sm:max-h-[82vh] sm:max-w-lg sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-center pt-3 sm:hidden">
          <div className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-slate-700" />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 pt-3 pb-3 sm:pt-5">
          <h2
            id="search-food-title"
            className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            Add to {mealLabel}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close food search"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-2.5">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dosa, roti, french fries, paneer wrap, latte..."
              aria-label={`Search foods to add to ${mealLabel}`}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 pr-11 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[var(--accent-500)] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
                aria-label="Clear search"
                className="absolute right-1 flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {/* Category filter chips */}
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto px-5 pb-3">
          {(['All', ...FOOD_CATEGORIES] as const).map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex-1 overflow-y-auto px-5 pb-6">
          {!isSearching ? (
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Recent Foods</span>
                </div>
                {recentFoods.length > 0 ? (
                  <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentFoods.map((food) => (
                      <FoodResultRow
                        key={food.id}
                        food={food}
                        onSelect={onSelectFood}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="py-4 text-sm text-slate-400">
                    Foods you log will appear here for quick 1-tap selection.
                  </p>
                )}
              </div>

              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <span>All Foods &amp; Ingredients</span>
                  <span className="tabular-nums text-slate-400">
                    {INDIAN_FOODS.length.toLocaleString()} items
                  </span>
                </div>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayedFoods.map((food) => (
                    <FoodResultRow
                      key={food.id}
                      food={food}
                      onSelect={onSelectFood}
                    />
                  ))}
                </ul>
                {hasMore && (
                  <ShowMoreButton
                    remaining={filteredFoods.length - visibleLimit}
                    onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                  />
                )}
              </div>
            </div>
          ) : filteredFoods.length > 0 ? (
            <div>
              <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {filteredFoods.length.toLocaleString()}{' '}
                {filteredFoods.length === 1 ? 'item' : 'items'} found
              </p>
              <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                {displayedFoods.map((food) => (
                  <FoodResultRow
                    key={food.id}
                    food={food}
                    onSelect={onSelectFood}
                  />
                ))}
              </ul>
              {hasMore && (
                <ShowMoreButton
                  remaining={filteredFoods.length - visibleLimit}
                  onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                />
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No matching foods found
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Try searching by dish, snack, or regional name like roti, fries, paneer wrap, dal, or latte.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ShowMoreButton({
  remaining,
  onClick,
}: {
  remaining: number;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="mt-3 flex h-11 w-full items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
    >
      Show more ({Math.min(PAGE_SIZE, remaining)} of {remaining.toLocaleString()} remaining)
    </button>
  );
}

function FoodResultRow({
  food,
  onSelect,
}: {
  food: FoodItem;
  onSelect: (food: FoodItem) => void;
}) {
  const stdMacros = computeMacrosForGrams(
    food,
    food.standardServingGrams,
    getDefaultOilLevel(food)
  );

  const sourceBadge =
    food.source === 'ifct_2017'
      ? 'IFCT'
      : food.source === 'anuvaad_indb'
        ? 'INDB'
        : food.source === 'cafe_fast_food'
          ? 'CAFE'
          : null;

  return (
    <li>
      <button
        type="button"
        onClick={() => onSelect(food)}
        className="flex min-h-[60px] w-full items-center justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50/80 active:bg-slate-100/70 dark:hover:bg-slate-800/60"
      >
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {food.name}
            </p>
            {sourceBadge && (
              <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {sourceBadge}
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            {food.category}
            <span aria-hidden="true"> · </span>
            {food.standardServingLabel}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {stdMacros.calories} kcal
          </span>
          <ChevronRight className="h-4 w-4 text-slate-400" />
        </div>
      </button>
    </li>
  );
}
