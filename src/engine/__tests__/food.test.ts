import { test } from "node:test";
import assert from "node:assert/strict";
import {
  describeFoodLookupError,
  FoodServiceError,
  normalizeBarcodeProduct,
  normalizeFoodProduct,
  normalizeSearchResults,
  parsePortionGrams,
  roundMacro,
  scaleFoodToPortion,
} from "../food";

const paneer = { product_name: " Paneer ", nutriments: { "energy-kcal_100g": 265, proteins_100g: 18.3, carbohydrates_100g: 1.2, fat_100g: 20.8 } };

test("roundMacro handles numbers, numeric strings and junk", () => {
  assert.equal(roundMacro(18.34), 18.3);
  assert.equal(roundMacro("4.06"), 4.1);
  assert.equal(roundMacro("n/a"), 0);
  assert.equal(roundMacro(undefined), 0);
});

test("normalizeFoodProduct trims names and skips nameless products", () => {
  const food = normalizeFoodProduct(paneer, 2);
  assert.equal(food?.name, "Paneer");
  assert.equal(food?.calories, 265);
  assert.equal(normalizeFoodProduct({ nutriments: {} }, 0), null);
  assert.equal(normalizeFoodProduct(null, 0), null);
});

test("normalizeSearchResults filters bad entries and caps the list", () => {
  const products = [paneer, { product_name: "" }, null, ...Array.from({ length: 10 }, () => paneer)];
  assert.equal(normalizeSearchResults({ products }).length, 8);
  assert.deepEqual(normalizeSearchResults({}), []);
  assert.deepEqual(normalizeSearchResults(null), []);
});

test("normalizeBarcodeProduct requires a found product", () => {
  assert.equal(normalizeBarcodeProduct({ status: 0 }, "123"), null);
  assert.equal(normalizeBarcodeProduct({ status: 1, product: paneer }, "123")?.name, "Paneer");
});

test("scaleFoodToPortion scales per-100 g values to the portion eaten", () => {
  const food = normalizeFoodProduct(paneer, 0)!;
  const portion = scaleFoodToPortion(food, 150);
  assert.equal(portion.name, "Paneer (150 g)");
  assert.equal(portion.calories, 398);
  assert.equal(portion.protein, 27.5);
  assert.equal(portion.fats, 31.2);
});

test("parsePortionGrams accepts sensible gram amounts only", () => {
  assert.equal(parsePortionGrams("150"), 150);
  assert.equal(parsePortionGrams(" 72.6 "), 73);
  assert.equal(parsePortionGrams("0"), null);
  assert.equal(parsePortionGrams("abc"), null);
  assert.equal(parsePortionGrams("5000"), null);
});

test("describeFoodLookupError separates a busy server from no connection", () => {
  assert.match(describeFoodLookupError(new FoodServiceError(503)), /busy/);
  assert.match(describeFoodLookupError(new TypeError("Failed to fetch")), /internet connection/);
});
