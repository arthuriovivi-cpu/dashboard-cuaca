import assert from "node:assert/strict";
import { test } from "node:test";
import { atmosphere, sunHeight } from "../js/scene/palette.js";
import { skyProgress } from "../js/scene/scene.js";
import { moonPhase } from "../js/scene/sky.js";

const near = (actual, expected, tolerance) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} seharusnya sekitar ${expected}`);

test("tinggi matahari", () => {
  assert.equal(sunHeight(6, 6, 18), 0);
  assert.equal(sunHeight(12, 6, 18), 1);
  near(sunHeight(0, 6, 18), -1, 1e-9);
  assert.ok(sunHeight(12, 0, 24) > 0, "siang terus di dekat kutub");
  assert.ok(sunHeight(12, 12, 12) < 0, "malam terus di dekat kutub");
});

test("matahari dan bulan bergantian di lintasannya", () => {
  assert.deepEqual(skyProgress({ time: 12, rise: 6, set: 18 }), { isDay: true, value: 0.5 });
  assert.deepEqual(skyProgress({ time: 21, rise: 6, set: 18 }), { isDay: false, value: 0.25 });
  assert.deepEqual(skyProgress({ time: 3, rise: 6, set: 18 }), { isDay: false, value: 0.75 });
});

test("fase bulan cocok dengan kalender 2026", () => {
  near(moonPhase(Date.UTC(2026, 11, 24, 1, 28)), 0.5, 0.02); // purnama 24 Desember
  const newMoon = moonPhase(Date.UTC(2026, 7, 12, 17, 37)); // gerhana matahari 12 Agustus
  near(Math.min(newMoon, 1 - newMoon), 0, 0.02);
});

test("warna selalu masuk akal dari tengah malam sampai siang", () => {
  for (let height = -1; height <= 1; height += 0.05) {
    for (const overcast of [0, 0.5, 1]) {
      const air = atmosphere(height, { overcast, grey: overcast, storm: overcast });
      for (const value of [...air.sky.flat(), ...air.tint([255, 255, 255])]) {
        assert.ok(value >= 0 && value <= 255, `${value} di tinggi ${height}`);
      }
    }
  }
});
