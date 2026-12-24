import test from "node:test";
import assert from "node:assert/strict";
import { chartData } from "../components/ui/app-1-utils/app-1-data.ts";

const days = Array.from({ length: 56 }, (_, index) => ({
  date: new Date(Date.UTC(2026, 0, index + 1)).toISOString().slice(0, 10),
  added: 0,
  advanced: 0,
}));

test("7-day series starts on the correct day and keeps empty days", () => {
  const week = chartData(days, 7);
  assert.equal(week.length, 7);
  assert.deepEqual(week[0], { label: "Feb 19", added: 0, advanced: 0 });
  assert.equal(week.at(-1).label, "Feb 25");
});

test("14-day series excludes older records and includes today", () => {
  const input = structuredClone(days);
  input[41].added = 9;
  input[42].added = 2;
  input[55].added = 3;
  const series = chartData(input, 14);
  assert.equal(series.length, 14);
  assert.equal(series.reduce((sum, point) => sum + point.added, 0), 5);
});

test("eight weekly buckets preserve both totals at week boundaries", () => {
  const input = structuredClone(days);
  Object.assign(input[6], { added: 5, advanced: 3 });
  Object.assign(input[7], { added: 4, advanced: 2 });
  input[55].added = 1;
  const series = chartData(input, 56);
  assert.equal(series.length, 8);
  assert.deepEqual(series[0], { label: "Jan 1", added: 5, advanced: 3 });
  assert.deepEqual(series[1], { label: "Jan 8", added: 4, advanced: 2 });
  assert.equal(series.at(-1).added, 1);
});
