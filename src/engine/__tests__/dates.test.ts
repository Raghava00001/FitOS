import { test } from "node:test";
import assert from "node:assert/strict";
import { daysBetween, localDateKey, shiftDayKey, toLocalDayKey, weekStartKey } from "../dates";

test("localDateKey uses the local calendar day", () => {
  assert.equal(localDateKey(new Date(2026, 0, 5, 0, 30)), "2026-01-05");
  assert.equal(localDateKey(new Date(2026, 11, 31, 23, 59)), "2026-12-31");
});

test("toLocalDayKey keeps day keys and converts timestamps to the local day", () => {
  assert.equal(toLocalDayKey("2026-03-09"), "2026-03-09");
  const justAfterLocalMidnight = new Date(2026, 2, 9, 0, 15);
  assert.equal(toLocalDayKey(justAfterLocalMidnight.toISOString()), "2026-03-09");
});

test("daysBetween counts calendar days in either order", () => {
  assert.equal(daysBetween("2026-12-03", "2026-12-04"), 1);
  assert.equal(daysBetween("2026-12-04", "2026-12-01"), 3);
  assert.equal(daysBetween("2026-02-28", "2026-03-01"), 1);
  assert.equal(daysBetween("2026-12-31", "2027-01-01"), 1);
});

test("weekStartKey returns the Monday of the week", () => {
  assert.equal(weekStartKey("2026-12-04"), "2026-11-30"); // Friday -> Monday
  assert.equal(weekStartKey("2026-11-30"), "2026-11-30"); // Monday stays
  assert.equal(weekStartKey("2026-12-06"), "2026-11-30"); // Sunday belongs to the same week
});

test("shiftDayKey crosses month and year boundaries", () => {
  assert.equal(shiftDayKey("2026-03-01", -1), "2026-02-28");
  assert.equal(shiftDayKey("2026-12-31", 1), "2027-01-01");
});
