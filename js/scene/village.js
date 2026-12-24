// Isi kampung: rumah, warung, pohon, tiang listrik, jemuran, dan motor lewat.
// Semua digambar dari bentuk sederhana. `s` adalah ukuran, `y` adalah tanah.

import { hex, mix } from "./palette.js";
import { box, circle, fill, glow, line, polygon } from "./shapes.js";

const BLACK = [18, 24, 34];
const WHITE = [255, 252, 244];
const LAMP = [255, 205, 112];
const darker = (color, amount) => mix(color, BLACK, amount);
const lighter = (color, amount) => mix(color, WHITE, amount);

export function house(ctx, air, x, y, s, options) {
  const { wall, roof, width = 112, height = 48, gable = false, porch = false, lit } = options;
  const [w, h] = [width * s, height * s];
  const left = x - w / 2;
  const top = y - h;
  const wallColor = hex(wall);
  const roofColor = hex(roof);

  box(ctx, air.tint(wallColor), left, top, w, h);
  box(ctx, air.tint(darker(wallColor, 0.35)), left, y - 6 * s, w, 6 * s);
  box(ctx, air.tint(darker(wallColor, 0.26)), left, top, w, 8 * s);

  const door = left + w * (porch ? 0.44 : 0.62);
  box(ctx, air.tint(hex("#7b4a2c")), door, y - 33 * s, 15 * s, 33 * s, 1 * s);
  circle(ctx, air.tint(hex("#e9c779")), door + 12 * s, y - 16 * s, 1.1 * s);
  const windows = porch ? [0.13, 0.74] : [0.14, 0.38];
  for (const at of windows) window_(ctx, air, left + w * at, y - 32 * s, s, lit);

  const over = 12 * s;
  const eave = top + 5 * s;
  const rise = (gable ? 40 : 34) * s;
  const [peakLeft, peakRight] = gable ? [0.5, 0.5] : [0.2, 0.8];
  const shape = [
    [left - over, eave],
    [left + w * peakLeft, eave - rise],
    [left + w * peakRight, eave - rise],
    [left + w + over, eave],
  ];
  if (gable) {
    polygon(ctx, air.tint(roofColor), shape);
    polygon(ctx, air.tint(darker(wallColor, 0.08)), [
      [left + 4 * s, eave],
      [x, eave - rise + 10 * s],
      [left + w - 4 * s, eave],
    ]);
    circle(ctx, air.tint(darker(wallColor, 0.45)), x, eave - 13 * s, 4 * s);
  } else {
    polygon(ctx, air.tint(roofColor), shape);
    // Barisan genteng
    for (let row = 1; row < 5; row += 1) {
      const t = row / 5;
      line(ctx, air.tint(darker(roofColor, 0.35)), 0.55, 1 * s, () => {
        ctx.moveTo(left - over + (w * peakLeft + over) * (1 - t), eave - rise * (1 - t));
        ctx.lineTo(left + w + over - (w * (1 - peakRight) + over) * (1 - t), eave - rise * (1 - t));
      });
    }
    box(
      ctx,
      air.tint(lighter(roofColor, 0.16)),
      left + w * peakLeft - 2 * s,
      eave - rise - 2 * s,
      w * (peakRight - peakLeft) + 4 * s,
      3.5 * s,
      1.5 * s,
    );
  }
  box(
    ctx,
    air.tint(darker(roofColor, 0.42)),
    left - over,
    eave - 1 * s,
    w + over * 2,
    3 * s,
    1 * s,
  );

  if (porch) {
    for (const at of [0.08, 0.36, 0.64, 0.92]) {
      box(
        ctx,
        air.tint(lighter(wallColor, 0.5)),
        left + w * at - 1.5 * s,
        top + 6 * s,
        3 * s,
        h - 6 * s,
      );
    }
    box(ctx, air.tint(darker(wallColor, 0.2)), left - 4 * s, y - 4 * s, w + 8 * s, 4 * s);
  }
}

function window_(ctx, air, x, y, s, lit) {
  box(ctx, air.tint(hex("#f7f1e4")), x - 1.5 * s, y - 1.5 * s, 19 * s, 17 * s, 1 * s);
  const glass = air.tint(hex("#55798c"));
  box(ctx, mix(glass, LAMP, lit), x, y, 16 * s, 14 * s);
  line(ctx, air.tint(hex("#f7f1e4")), 1, 1.5 * s, () => {
    ctx.moveTo(x + 8 * s, y);
    ctx.lineTo(x + 8 * s, y + 14 * s);
  });
  glow(ctx, LAMP, x + 8 * s, y + 7 * s, 34 * s, lit * 0.34);
}

/** Toren air di atas menara kecil. */
export function waterTank(ctx, air, x, y, s) {
  const steel = air.tint(hex("#6f7f88"));
  for (const dx of [-11, 11]) box(ctx, steel, x + dx * s - 1.5 * s, y - 74 * s, 3 * s, 74 * s);
  line(ctx, steel, 1, 1.6 * s, () => {
    ctx.moveTo(x - 11 * s, y - 8 * s);
    ctx.lineTo(x + 11 * s, y - 40 * s);
    ctx.lineTo(x - 11 * s, y - 70 * s);
  });
  const orange = hex("#e2752f");
  box(ctx, air.tint(orange), x - 14 * s, y - 104 * s, 28 * s, 31 * s, 4 * s);
  box(ctx, air.tint(darker(orange, 0.24)), x + 4 * s, y - 104 * s, 10 * s, 31 * s, 4 * s);
  for (const dy of [96, 88, 80]) {
    line(ctx, air.tint(darker(orange, 0.34)), 0.8, 1 * s, () => {
      ctx.moveTo(x - 14 * s, y - dy * s);
      ctx.lineTo(x + 14 * s, y - dy * s);
    });
  }
  box(ctx, air.tint(darker(orange, 0.3)), x - 6 * s, y - 108 * s, 12 * s, 5 * s, 2 * s);
}

export function warung(ctx, air, x, y, s, lit) {
  const w = 84 * s;
  const left = x - w / 2;
  const wood = hex("#a8693c");
  box(ctx, air.tint(darker(wood, 0.5)), left, y - 50 * s, w, 50 * s);
  box(
    ctx,
    mix(air.tint(hex("#4b3426")), LAMP, lit * 0.75),
    left + 4 * s,
    y - 42 * s,
    w - 8 * s,
    22 * s,
  );
  // Renteng saset dan stoples di atas meja
  const sachets = ["#d9483b", "#f2b32f", "#3a8f6a", "#e9e2d0", "#3b77b5", "#d9483b"];
  sachets.forEach((color, i) => {
    for (let row = 0; row < 3; row += 1) {
      box(
        ctx,
        air.tint(hex(color)),
        left + (9 + i * 12.4) * s,
        y - (41 - row * 4.4) * s,
        5.4 * s,
        3.6 * s,
        0.6 * s,
      );
    }
  });
  for (const at of [16, 28, 58]) {
    box(ctx, air.tint(hex("#cfe3e2")), left + at * s, y - 28 * s, 7 * s, 8 * s, 1.5 * s);
  }
  box(ctx, air.tint(wood), left - 2 * s, y - 21 * s, w + 4 * s, 21 * s, 1 * s);
  box(ctx, air.tint(lighter(wood, 0.25)), left - 4 * s, y - 23 * s, w + 8 * s, 4 * s, 1 * s);
  for (const at of [0.25, 0.5, 0.75]) {
    line(ctx, air.tint(darker(wood, 0.3)), 0.7, 1 * s, () => {
      ctx.moveTo(left + w * at, y - 18 * s);
      ctx.lineTo(left + w * at, y);
    });
  }
  // Terpal bergaris
  const stripes = 7;
  for (let i = 0; i < stripes; i += 1) {
    const color = hex(i % 2 ? "#f3ead8" : "#c9443a");
    const [a, b] = [i / stripes, (i + 1) / stripes];
    const [topLeft, topWidth] = [left - 2 * s, w + 4 * s];
    const [lowLeft, lowWidth] = [left - 11 * s, w + 22 * s];
    polygon(ctx, air.tint(color), [
      [topLeft + topWidth * a, y - 63 * s],
      [topLeft + topWidth * b, y - 63 * s],
      [lowLeft + lowWidth * b, y - 45 * s],
      [lowLeft + lowWidth * a, y - 45 * s],
    ]);
    circle(
      ctx,
      air.tint(darker(color, 0.1)),
      lowLeft + lowWidth * ((a + b) / 2),
      y - 45 * s,
      (lowWidth / stripes / 2) * 0.98,
    );
  }
  glow(ctx, LAMP, x, y - 32 * s, 70 * s, lit * 0.42);
}

export function tree(ctx, air, x, y, s, sway, color = "#3f7d45") {
  const leaf = hex(color);
  const lean = sway * 3 * s;
  box(ctx, air.tint(hex("#6d4a33")), x - 3.5 * s, y - 42 * s, 7 * s, 42 * s, 2 * s);
  const blobs = [
    [-23, -56, 20],
    [22, -54, 21],
    [-11, -78, 22],
    [14, -80, 20],
    [0, -60, 25],
  ];
  for (const [dx, dy, r] of blobs) {
    circle(ctx, air.tint(darker(leaf, 0.2)), x + dx * s + lean, y + (dy + 4) * s, r * s);
  }
  for (const [dx, dy, r] of blobs) {
    circle(ctx, air.tint(leaf), x + (dx + 2) * s + lean * 1.2, y + (dy - 1) * s, r * 0.88 * s);
  }
  for (const [dx, dy, r] of [
    [10, -88, 9],
    [26, -62, 8],
    [-9, -86, 7],
  ]) {
    circle(ctx, air.tint(lighter(leaf, 0.2)), x + dx * s + lean * 1.4, y + dy * s, r * s, 0.8);
  }
}

export function palm(ctx, air, x, y, s, sway, lean = 14) {
  const top = { x: x + (lean + sway * 7) * s, y: y - 128 * s };
  const trunk = air.tint(hex("#8a6a4c"));
  fill(ctx, trunk, 1, () => {
    ctx.moveTo(x - 5 * s, y);
    ctx.quadraticCurveTo(x - 1 * s, y - 70 * s, top.x - 2.4 * s, top.y);
    ctx.lineTo(top.x + 2.4 * s, top.y);
    ctx.quadraticCurveTo(x + 7 * s, y - 66 * s, x + 5 * s, y);
  });
  const leaf = hex("#4c8c43");
  const fronds = [-172, -146, -118, -88, -60, -32, -6, 18, 198];
  fronds.forEach((degrees, i) => {
    const angle = ((degrees + sway * 6 + Math.sin(i * 2.3) * 4) * Math.PI) / 180;
    const length = (54 + (i % 3) * 6) * s;
    const tip = {
      x: top.x + Math.cos(angle) * length + sway * 9 * s,
      y: top.y + Math.sin(angle) * length * 0.62 + 22 * s,
    };
    const bend = {
      x: top.x + Math.cos(angle) * length * 0.55,
      y: top.y + Math.sin(angle) * length * 0.9 - 9 * s,
    };
    fill(ctx, air.tint(i % 2 ? leaf : darker(leaf, 0.2)), 1, () => {
      ctx.moveTo(top.x, top.y - 2 * s);
      ctx.quadraticCurveTo(bend.x, bend.y - 6 * s, tip.x, tip.y);
      ctx.quadraticCurveTo(bend.x, bend.y + 9 * s, top.x, top.y + 3 * s);
    });
  });
  for (const [dx, dy] of [
    [-4, 4],
    [4, 5],
    [0, 8],
  ]) {
    circle(ctx, air.tint(hex("#8c6b33")), top.x + dx * s, top.y + dy * s, 3.8 * s);
  }
}

export function banana(ctx, air, x, y, s, sway) {
  const leaf = hex("#6aa845");
  box(ctx, air.tint(hex("#a3b26a")), x - 3 * s, y - 34 * s, 6 * s, 34 * s, 2 * s);
  [-150, -118, -88, -58, -28].forEach((degrees, i) => {
    const angle = ((degrees + sway * 5) * Math.PI) / 180;
    const length = (38 + (i % 2) * 7) * s;
    const [tx, ty] = [x + Math.cos(angle) * length, y - 32 * s + Math.sin(angle) * length + 6 * s];
    const [nx, ny] = [-Math.sin(angle) * 8 * s, Math.cos(angle) * 8 * s];
    const [mx, my] = [(x + tx) / 2, (y - 32 * s + ty) / 2 - 5 * s];
    fill(ctx, air.tint(i % 2 ? leaf : darker(leaf, 0.16)), 1, () => {
      ctx.moveTo(x, y - 32 * s);
      ctx.quadraticCurveTo(mx + nx, my + ny, tx, ty);
      ctx.quadraticCurveTo(mx - nx, my - ny, x, y - 32 * s);
    });
    line(ctx, air.tint(lighter(leaf, 0.35)), 0.7, 1 * s, () => {
      ctx.moveTo(x, y - 32 * s);
      ctx.quadraticCurveTo(mx, my, tx, ty);
    });
  });
}

export function pole(ctx, air, x, y, s) {
  const color = air.tint(hex("#6b5a4c"));
  box(ctx, color, x - 2 * s, y - 138 * s, 4 * s, 138 * s);
  box(ctx, color, x - 15 * s, y - 131 * s, 30 * s, 3 * s);
  for (const dx of [-13, -5, 5, 13]) {
    box(ctx, air.tint(hex("#e8e4da")), x + (dx - 1) * s, y - 135 * s, 2 * s, 4 * s);
  }
}

export function cable(ctx, air, from, to, y, s) {
  for (const [dx, sag] of [
    [-13, 17],
    [13, 22],
  ]) {
    line(ctx, air.tint(hex("#3b4450")), 0.75, 1 * s, () => {
      ctx.moveTo(from + dx * s, y - 134 * s);
      ctx.quadraticCurveTo(
        (from + to) / 2 + dx * s,
        y - (134 - sag * 2) * s,
        to + dx * s,
        y - 134 * s,
      );
    });
  }
}

export function streetLamp(ctx, air, x, y, s, lit) {
  const color = air.tint(hex("#4b5a63"));
  box(ctx, color, x - 1.5 * s, y - 86 * s, 3 * s, 86 * s);
  line(ctx, color, 1, 3 * s, () => {
    ctx.moveTo(x, y - 85 * s);
    ctx.quadraticCurveTo(x + 2 * s, y - 95 * s, x + 17 * s, y - 94 * s);
  });
  box(ctx, mix(air.tint(hex("#dfe6e6")), LAMP, lit), x + 10 * s, y - 95 * s, 15 * s, 5 * s, 2 * s);
  if (lit > 0.01) {
    fill(ctx, LAMP, lit * 0.12, () => {
      ctx.moveTo(x + 11 * s, y - 90 * s);
      ctx.lineTo(x + 24 * s, y - 90 * s);
      ctx.lineTo(x + 52 * s, y + 8 * s);
      ctx.lineTo(x - 18 * s, y + 8 * s);
    });
    glow(ctx, LAMP, x + 17 * s, y - 91 * s, 40 * s, lit * 0.55);
  }
}

/** Jemuran hanya digantung kalau kering dan terang. `hung` 0 = sudah diangkat. */
export function clothesline(ctx, air, x, y, s, { hung, wind, time }) {
  const [left, right] = [x - 56 * s, x + 56 * s];
  const wood = air.tint(hex("#9a7a4e"));
  for (const px of [left, right]) box(ctx, wood, px - 1.8 * s, y - 52 * s, 3.6 * s, 52 * s, 1 * s);
  const ropeY = (px) => y - 49 * s + Math.sin(((px - left) / (right - left)) * Math.PI) * 5 * s;
  line(ctx, air.tint(hex("#e8e2d2")), 0.9, 1.2 * s, () => {
    ctx.moveTo(left, y - 49 * s);
    ctx.quadraticCurveTo(x, y - 39 * s, right, y - 49 * s);
  });
  if (hung <= 0.01) return;
  const clothes = [
    ["shirt", "#d9483b", -40],
    ["towel", "#f4efe2", -19],
    ["shirt", "#f2b32f", 2],
    ["sarong", "#2f7d8c", 24],
    ["shirt", "#f4efe2", 43],
  ];
  ctx.save();
  ctx.globalAlpha = hung;
  clothes.forEach(([kind, color, at], i) => {
    ctx.save();
    ctx.translate(x + at * s, ropeY(x + at * s));
    ctx.transform(
      1,
      0,
      Math.sin(time * 2.1 + i * 0.9) * 0.05 * (0.4 + wind) + wind * 0.16,
      1,
      0,
      0,
    );
    const paint = air.tint(hex(color));
    if (kind === "shirt") {
      polygon(
        ctx,
        paint,
        [
          [-6, 0],
          [6, 0],
          [11, 6],
          [8, 10],
          [6, 8],
          [6, 24],
          [-6, 24],
          [-6, 8],
          [-8, 10],
          [-11, 6],
        ].map(([a, b]) => [a * s, b * s]),
      );
      circle(ctx, air.tint(darker(hex(color), 0.3)), 0, 0.5 * s, 2.4 * s);
    } else {
      const w = kind === "sarong" ? 17 : 13;
      box(ctx, paint, (-w / 2) * s, 0, w * s, (kind === "sarong" ? 28 : 20) * s);
      const stripes = kind === "sarong" ? [5, 11, 17, 23] : [15];
      for (const dy of stripes) {
        box(
          ctx,
          air.tint(hex(kind === "sarong" ? "#e6c77a" : "#3b77b5")),
          (-w / 2) * s,
          dy * s,
          w * s,
          1.6 * s,
        );
      }
    }
    ctx.restore();
  });
  ctx.restore();
}

/** Motor bebek lewat. Saat hujan pengendaranya memakai jas hujan. */
export function scooter(ctx, air, x, y, s, { raincoat, lit }) {
  const tyre = air.tint(hex("#22272d"));
  for (const dx of [-17, 17]) {
    circle(ctx, tyre, x + dx * s, y - 8 * s, 8 * s);
    circle(ctx, air.tint(hex("#b9c2c6")), x + dx * s, y - 8 * s, 3.4 * s);
  }
  const body = air.tint(hex("#c9443a"));
  fill(ctx, body, 1, () => {
    ctx.moveTo(x - 25 * s, y - 20 * s);
    ctx.quadraticCurveTo(x - 14 * s, y - 27 * s, x - 1 * s, y - 20 * s);
    ctx.lineTo(x + 4 * s, y - 13 * s);
    ctx.lineTo(x + 9 * s, y - 13 * s);
    ctx.lineTo(x + 11 * s, y - 31 * s);
    ctx.lineTo(x + 16 * s, y - 32 * s);
    ctx.lineTo(x + 20 * s, y - 14 * s);
    ctx.lineTo(x + 13 * s, y - 9 * s);
    ctx.lineTo(x - 10 * s, y - 8 * s);
    ctx.closePath();
  });
  box(ctx, air.tint(hex("#2b3038")), x - 21 * s, y - 26 * s, 20 * s, 4 * s, 2 * s);
  line(ctx, tyre, 1, 2 * s, () => {
    ctx.moveTo(x + 13 * s, y - 31 * s);
    ctx.lineTo(x + 9 * s, y - 37 * s);
  });
  const shirt = air.tint(hex("#3b77b5"));
  const skin = air.tint(hex("#a9714b"));
  polygon(
    ctx,
    air.tint(hex("#2f3c4c")),
    [
      [-14, -25],
      [-3, -25],
      [6, -16],
      [5, -11],
      [0, -12],
      [-6, -19],
      [-14, -19],
    ].map(([a, b]) => [x + a * s, y + b * s]),
  );
  polygon(
    ctx,
    shirt,
    [
      [-14, -25],
      [-11, -45],
      [-3, -46],
      [-1, -25],
    ].map(([a, b]) => [x + a * s, y + b * s]),
  );
  line(ctx, skin, 1, 3.4 * s, () => {
    ctx.moveTo(x - 5 * s, y - 42 * s);
    ctx.lineTo(x + 1 * s, y - 35 * s);
    ctx.lineTo(x + 9 * s, y - 37 * s);
  });
  if (raincoat > 0.01) {
    fill(ctx, air.tint(hex("#f2b32f")), raincoat, () => {
      ctx.moveTo(x - 7 * s, y - 50 * s);
      ctx.quadraticCurveTo(x + 3 * s, y - 45 * s, x + 11 * s, y - 34 * s);
      ctx.lineTo(x + 8 * s, y - 15 * s);
      ctx.lineTo(x - 23 * s, y - 13 * s);
      ctx.quadraticCurveTo(x - 20 * s, y - 40 * s, x - 7 * s, y - 50 * s);
    });
  }
  circle(ctx, air.tint(hex("#f4efe2")), x - 5 * s, y - 53 * s, 7 * s);
  box(ctx, air.tint(hex("#2b3038")), x - 1 * s, y - 55 * s, 4 * s, 5 * s, 1 * s);
  glow(ctx, LAMP, x + 21 * s, y - 27 * s, 30 * s, lit * 0.7);
  if (lit > 0.01) {
    fill(ctx, LAMP, lit * 0.16, () => {
      ctx.moveTo(x + 17 * s, y - 29 * s);
      ctx.lineTo(x + 92 * s, y - 32 * s);
      ctx.lineTo(x + 92 * s, y + 2 * s);
      ctx.lineTo(x + 17 * s, y - 24 * s);
    });
  }
}
