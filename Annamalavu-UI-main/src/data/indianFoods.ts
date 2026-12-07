import dataset from './indianFoodsDataset.json';
import { FoodCategory, FoodItem, FoodSource } from '../types/nutrition';

interface FoodDatasetPayload {
  schemaVersion: string;
  generatedAt: string;
  sources: {
    curated: number;
    cafe_fast_food?: number;
    anuvaad_indb: number;
    ifct_2017: number;
    total: number;
  };
  foods: FoodItem[];
}

const typedDataset = dataset as FoodDatasetPayload;

export const FOOD_DATASET_META = typedDataset.sources;
export const INDIAN_FOODS: FoodItem[] = typedDataset.foods;

export const FOOD_CATEGORIES: FoodCategory[] = [
  'South Indian',
  'Breads & Rotis',
  'Rice & Grains',
  'Dals & Curries',
  'Breakfast & Snacks',
  'Wraps, Burgers & Fast Food',
  'Dairy & Protein',
  'Beverages',
  'Sweets & Desserts',
  'Fruits & Vegetables',
  'Meat, Fish & Eggs',
  'Ingredients & Spices',
];

const FOOD_BY_ID = new Map<string, FoodItem>(
  INDIAN_FOODS.map((item) => [item.id, item])
);

const SEARCH_INDEX = INDIAN_FOODS.map((food) => ({
  food,
  nameLower: food.name.toLowerCase(),
  searchable: [
    food.name,
    food.category,
    food.foodCode ?? '',
    food.servingUnitName ?? '',
    ...food.aliases,
  ]
    .join(' ')
    .toLowerCase(),
  sourcePriority:
    food.source === 'curated'
      ? 0
      : food.source === 'cafe_fast_food'
        ? 0
        : food.source === 'anuvaad_indb'
          ? 1
          : 2,
}));

export function findFoodById(foodId: string): FoodItem | undefined {
  return FOOD_BY_ID.get(foodId);
}

export function searchIndianFoods(
  query: string,
  category?: FoodCategory | 'All',
  source?: FoodSource | 'All'
): FoodItem[] {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized ? normalized.split(/\s+/).filter(Boolean) : [];

  const matches = SEARCH_INDEX.filter((entry) => {
    if (category && category !== 'All' && entry.food.category !== category) {
      return false;
    }
    if (source && source !== 'All' && entry.food.source !== source) {
      return false;
    }
    if (tokens.length === 0) return true;
    return tokens.every((token) => entry.searchable.includes(token));
  });

  if (tokens.length === 0) {
    return matches.map((m) => m.food);
  }

  return matches
    .sort((a, b) => {
      const aExact = a.nameLower === normalized ? 0 : 1;
      const bExact = b.nameLower === normalized ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;

      const aStarts = a.nameLower.startsWith(normalized) ? 0 : 1;
      const bStarts = b.nameLower.startsWith(normalized) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;

      const aIncludes = a.nameLower.includes(normalized) ? 0 : 1;
      const bIncludes = b.nameLower.includes(normalized) ? 0 : 1;
      if (aIncludes !== bIncludes) return aIncludes - bIncludes;

      if (a.sourcePriority !== b.sourcePriority) {
        return a.sourcePriority - b.sourcePriority;
      }
      return a.nameLower.length - b.nameLower.length;
    })
    .map((m) => m.food);
}
