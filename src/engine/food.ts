// Open Food Facts parsing and portion maths. Pure, so it is unit tested.
import type { FoodItem } from "../types";

/** A product as returned by search/barcode lookup: macros are per 100 g. */
export type FoodSearchResult = {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fats: number;
};

/** Thrown when the food server answers with an error status (busy, down), as opposed to no connection. */
export class FoodServiceError extends Error {
  constructor(public status: number) {
    super(`Food database responded with ${status}`);
  }
}

/** User-facing message for a failed lookup. */
export const describeFoodLookupError = (error: unknown) =>
  error instanceof FoodServiceError
    ? "The food database is busy right now. Try again in a minute."
    : "Food lookup needs an internet connection. Check it and try again.";

export const PORTION_PRESETS_G = [50, 100, 150, 200, 300];

const OFF_BASE = "https://world.openfoodfacts.org";

export const buildFoodSearchUrl = (query: string) =>
  `${OFF_BASE}/cgi/search.pl?search_terms=${encodeURIComponent(query)}&json=1&page_size=10&lc=en` +
  "&tagtype_0=countries&tag_contains_0=contains&tag_0=india&fields=product_name,nutriments";

export const buildBarcodeUrl = (barcode: string) =>
  `${OFF_BASE}/api/v2/product/${encodeURIComponent(barcode)}.json?fields=product_name,nutriments`;

export const roundMacro = (value: unknown) => {
  const numeric = typeof value === "number" ? value : typeof value === "string" ? Number(value) : 0;
  if (!Number.isFinite(numeric)) return 0;
  return Math.round(numeric * 10) / 10;
};

export const normalizeFoodProduct = (product: unknown, index: number): FoodSearchResult | null => {
  if (!product || typeof product !== "object") return null;
  const candidate = product as { product_name?: unknown; nutriments?: Record<string, unknown> };
  const name = typeof candidate.product_name === "string" ? candidate.product_name.trim() : "";
  if (!name) return null;

  const nutriments = candidate.nutriments ?? {};
  return {
    id: `off-${name.replace(/\s+/g, "-").toLowerCase()}-${index}`,
    name,
    calories: roundMacro(nutriments["energy-kcal_100g"] ?? nutriments["energy-kcal"]),
    protein: roundMacro(nutriments.proteins_100g),
    carbs: roundMacro(nutriments.carbohydrates_100g),
    fats: roundMacro(nutriments.fat_100g)
  };
};

export const normalizeSearchResults = (payload: unknown, limit = 8): FoodSearchResult[] => {
  const products = (payload as { products?: unknown } | null)?.products;
  if (!Array.isArray(products)) return [];
  return products
    .map((item, index) => normalizeFoodProduct(item, index))
    .filter((item): item is FoodSearchResult => item !== null)
    .slice(0, limit);
};

export const normalizeBarcodeProduct = (payload: unknown, barcode: string): FoodSearchResult | null => {
  if (!payload || typeof payload !== "object") return null;
  const candidate = payload as { status?: unknown; product?: unknown };
  if (candidate.status !== 1 && candidate.status !== "1" && !candidate.product) return null;
  const normalized = normalizeFoodProduct(candidate.product, 0);
  return normalized ? { ...normalized, id: `barcode-${barcode}-${normalized.id}` } : null;
};

/** Parses a typed portion; returns null unless it is a sensible gram amount. */
export const parsePortionGrams = (raw: string): number | null => {
  const grams = Number(raw.trim());
  if (!Number.isFinite(grams) || grams <= 0 || grams > 2000) return null;
  return Math.round(grams);
};

/** Scales per-100 g values to the portion eaten and returns a loggable item. */
export const scaleFoodToPortion = (food: FoodSearchResult, grams: number): FoodItem => {
  const factor = grams / 100;
  return {
    id: food.id,
    name: `${food.name} (${grams} g)`,
    calories: Math.round(food.calories * factor),
    protein: roundMacro(food.protein * factor),
    carbs: roundMacro(food.carbs * factor),
    fats: roundMacro(food.fats * factor),
    tags: ["open food facts"]
  };
};
