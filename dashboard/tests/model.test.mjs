import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { score, features } from "../src/forest.ts";
const read = (p) => JSON.parse(readFileSync(p, "utf-8"));
const { dates, regions } = read("public/days.json"),
  trees = read("public/forest.json"),
  ref = read("tests/reference.json");
test("56 districts, one geometry per district and 58 consecutive test dates", () => {
  assert.equal(regions.length, 56);
  assert.equal(new Set(regions.map((r) => r.name)).size, 56);
  assert.equal(dates.length, 58);
  assert.equal(trees.length, 100);
  const { areas } = read("public/map.json");
  assert.equal(areas.length, 56);
  areas.forEach(([d, x, y]) =>
    assert.ok(d.startsWith("M") && Number.isFinite(x + y)),
  );
  dates.forEach((d, i) =>
    assert.equal(Date.parse(d), Date.parse(dates[0]) + i * 86400000),
  );
});
test("3,248 probability scores match the Python pipeline and the published confusion matrix", () => {
  const cm = [0, 0, 0, 0];
  regions.forEach((r, i) =>
    dates.forEach((d, t) => {
      const s = score(trees, i, r.counts.slice(t, t + 8), d, r.std[t]);
      assert.ok(
        Math.abs(s - ref[i][t]) < 1e-10,
        JSON.stringify([i, t, s, ref[i][t]]),
      );
      cm[r.actual[t] * 2 + Number(s > 0.5)]++;
    }),
  );
  assert.deepEqual(cm, [389, 1053, 15, 1791]);
});
test("correct lag, window, sample variance and date features", () => {
  assert.deepEqual(features([0, 1, 2, 3, 4, 5, 6, 7], "2026-09-27"), [
    7,
    1,
    6,
    5,
    4,
    0,
    6,
    4,
    7,
    Math.sqrt(28 / 6),
    9,
    270,
  ]);
  assert.throws(() => features([1, 2, 3], "2026-09-27"));
});
