// Letak semua benda di pemandangan: satu susunan untuk layar lebar, satu untuk HP.

import { drawHill, drawVolcano, ridge } from "./land.js";
import * as village from "./village.js";

export function placeMountains(ctx, layout, air, sunX) {
  const { w, s, ground: y, wide } = layout;
  drawVolcano(ctx, air, {
    x: w * (wide ? 0.52 : 0.1),
    y,
    half: Math.min(w * 0.34, 380 * s) * (wide ? 1 : 1.3),
    height: 128 * s,
    color: "#567c8e",
    distance: 0.44,
    sunX,
  });
  drawVolcano(ctx, air, {
    x: w * (wide ? 0.73 : 0.68),
    y,
    half: Math.min(w * 0.5, 620 * s) * (wide ? 1 : 1.35),
    height: 236 * s,
    color: "#4d7391",
    distance: 0.3,
    sunX,
  });
  drawHill(ctx, air, layout, ridge(12, y - 66 * s, 15 * s), {
    color: "#4f8b63",
    distance: 0.26,
    trees: 9,
    seed: 8,
  });
  drawHill(ctx, air, layout, ridge(31, y - 38 * s, 12 * s), {
    color: "#5b9a51",
    distance: 0.1,
    trees: 13,
    terraces: true,
    seed: 4,
  });
}

/**
 * Kampungnya. `dusk` 0 sampai 1 menyalakan lampu, `asleep` memadamkan sebagian
 * jendela, `laundry` 0 sampai 1 menampilkan jemuran.
 */
export function placeVillage(ctx, layout, air, state) {
  const place = layout.wide ? placeWide : placePhone;
  place(ctx, layout, air, state);
}

const lamp = ({ dusk, asleep }, sleeps) => (sleeps && asleep ? dusk * 0.25 : dusk);

function placeWide(ctx, { w, s, ground: y }, air, state) {
  const { sway, wind, clock, dusk, laundry } = state;
  const at = (x) => x * w;
  // Sisi kiri dibiarkan rendah karena di atasnya ada tulisan.
  const poles = [0.485, 0.69, 0.9, 1.11].map(at);
  village.tree(ctx, air, at(0.128), y, s * 0.92, sway(1), "#437f48");
  village.tree(ctx, air, at(0.29), y, s * 0.86, sway(4), "#3b7748");
  village.tree(ctx, air, at(0.46), y, s * 0.9, sway(2.2), "#3b7748");
  village.tree(ctx, air, at(0.985), y, s * 1.25, sway(3.1), "#437f48");
  village.palm(ctx, air, at(0.585), y, s * 1.12, sway(0.4), -14);
  village.palm(ctx, air, at(0.872), y, s * 1.24, sway(1.7), 16);
  village.waterTank(ctx, air, at(0.425), y, s * 0.9);
  village.house(ctx, air, at(0.068), y, s, {
    wall: "#f0dcb8",
    roof: "#b4512f",
    lit: lamp(state, true),
  });
  village.house(ctx, air, at(0.205), y, s, {
    wall: "#bcdcd9",
    roof: "#96432b",
    width: 92,
    gable: true,
    lit: lamp(state, false),
  });
  village.house(ctx, air, at(0.365), y, s, {
    wall: "#f1c9a8",
    roof: "#a84a2c",
    width: 128,
    porch: true,
    lit: lamp(state, true),
  });
  village.warung(ctx, air, at(0.53), y, s, dusk);
  village.house(ctx, air, at(0.655), y, s * 1.06, {
    wall: "#f4ead2",
    roof: "#b4512f",
    width: 138,
    porch: true,
    lit: lamp(state, false),
  });
  village.house(ctx, air, at(0.94), y, s, {
    wall: "#cfe0be",
    roof: "#96432b",
    width: 100,
    gable: true,
    lit: lamp(state, true),
  });
  village.banana(ctx, air, at(0.262), y, s * 0.95, sway(2.8));
  village.banana(ctx, air, at(0.722), y, s * 1.1, sway(0.9));
  poles.forEach((x, i) => {
    village.pole(ctx, air, x, y + 4 * s, s);
    if (i) village.cable(ctx, air, poles[i - 1], x, y + 4 * s, s);
  });
  village.clothesline(ctx, air, at(0.795), y + 6 * s, s * 1.08, {
    hung: laundry,
    wind,
    time: clock,
  });
  for (const x of [0.165, 0.45, 0.7, 0.905]) {
    village.streetLamp(ctx, air, at(x), y + 14 * s, s * (x < 0.3 ? 0.8 : 1), dusk);
  }
}

function placePhone(ctx, { w, s, ground: y }, air, state) {
  const { sway, wind, clock, dusk, laundry } = state;
  const at = (x) => x * w;
  const poles = [-0.2, 0.68, 1.4].map(at);
  village.tree(ctx, air, at(0.02), y, s * 1.1, sway(1), "#437f48");
  village.palm(ctx, air, at(0.97), y, s * 0.9, sway(1.7), -10);
  village.house(ctx, air, at(0.2), y, s, {
    wall: "#f0dcb8",
    roof: "#b4512f",
    width: 104,
    lit: lamp(state, true),
  });
  village.warung(ctx, air, at(0.53), y, s * 0.92, dusk);
  village.banana(ctx, air, at(0.385), y, s, sway(2.8));
  poles.forEach((x, i) => {
    village.pole(ctx, air, x, y + 4 * s, s * 0.84);
    if (i) village.cable(ctx, air, poles[i - 1], x, y + 4 * s, s * 0.84);
  });
  village.clothesline(ctx, air, at(0.825), y + 6 * s, s * 0.92, {
    hung: laundry,
    wind,
    time: clock,
  });
  village.streetLamp(ctx, air, at(0.33), y + 14 * s, s, dusk);
}
