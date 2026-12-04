import { test } from "node:test";
import assert from "node:assert/strict";
import { appendCrash, describeError, MAX_CRASHES } from "../crashLog";

test("describeError keeps the message and a short stack", () => {
  const error = new Error("Cannot read properties of undefined");
  const entry = describeError(error, true, "\n    in TodayPanel\n    in ExerciseScreen", "2026-12-04T10:00:00.000Z");
  assert.equal(entry.message, "Cannot read properties of undefined");
  assert.equal(entry.fatal, true);
  assert.match(entry.stack, /in TodayPanel/);
  assert.ok(entry.stack.split("\n").length <= 12);
});

test("describeError accepts things that are not Errors", () => {
  assert.equal(describeError("plain text", false).message, "plain text");
  assert.equal(describeError(undefined, false).message, "Unknown error");
});

test("the log keeps only the newest crashes and survives junk", () => {
  const entry = describeError(new Error("x"), false);
  let stored: string | null = "not json";
  for (let i = 0; i < MAX_CRASHES + 3; i += 1) stored = JSON.stringify(appendCrash(stored, entry));
  assert.equal(JSON.parse(stored!).length, MAX_CRASHES);
  assert.equal(appendCrash('{"a":1}', entry).length, 1);
});
