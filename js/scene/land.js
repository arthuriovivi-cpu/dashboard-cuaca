// Gunung, bukit, sawah, dan jalan di depan kampung.

import { css, hex, mix } from "./palette.js";
import { circle, fill, line, randomFrom } from "./shapes.js";

export function drawVolcano(ctx, air, { x, y, half, height, color, distance, sunX }) {
  const rim = half * 0.042;
  const peak = y - height;
  const slope = () => {
    ctx.moveTo(x - half, y);
    ctx.bezierCurveTo(
      x - half * 0.5,
      y - height * 0.08,
      x - half * 0.2,
      y - height * 0.62,
      x - rim,
      peak,
    );
    ctx.quadraticCurveTo(x - rim * 0.2, peak + height * 0.045, x + rim * 0.3, peak + height * 0.02);
    ctx.lineTo(x + rim, peak + height * 0.03);
    ctx.bezierCurveTo(
      x + half * 0.2,
      y - height * 0.6,
      x + half * 0.5,
      y - height * 0.08,
      x + half,
      y,
    );
    ctx.closePath();
  };
  const base = hex(color);
  const gradient = ctx.createLinearGradient(0, peak, 0, y);
  gradient.addColorStop(0, css(air.tint(base, distance)));
  gradient.addColorStop(1, css(air.tint(base, Math.min(1, distance + 0.34))));
  ctx.save();
  ctx.beginPath();
  slope();
  ctx.clip();
  ctx.fillStyle = gradient;
  ctx.fillRect(x - half, peak - 2, half * 2, height + 4);
  // Sisi yang membelakangi matahari lebih gelap.
  const away = sunX < x ? 1 : -1;
  fill(ctx, air.tint(mix(base, [12, 24, 44], 0.5), distance), 0.3, () => {
    ctx.moveTo(x + away * rim * 0.2, peak);
    ctx.bezierCurveTo(
      x + away * half * 0.1,
      y - height * 0.6,
      x - away * half * 0.03,
      y - height * 0.3,
      x + away * half * 0.12,
      y,
    );
    ctx.lineTo(x + away * half, y);
    ctx.lineTo(x + away * half, peak);
  });
  // Alur lereng
  for (const at of [-0.62, -0.36, -0.14, 0.2, 0.44, 0.7]) {
    line(ctx, air.tint(mix(base, [12, 24, 44], 0.55), distance), 0.22, 1.6, () => {
      ctx.moveTo(x + rim * at, peak + height * 0.05);
      ctx.bezierCurveTo(
        x + half * at * 0.2,
        y - height * 0.55,
        x + half * at * 0.42,
        y - height * 0.25,
        x + half * at * 0.8,
        y,
      );
    });
  }
  ctx.restore();
}

/** Garis bukit bergelombang. Mengembalikan fungsi tinggi supaya pohon bisa berdiri di atasnya. */
export function ridge(seed, y, size) {
  const random = randomFrom(seed);
  const waves = [
    [0.0021, 1],
    [0.0052, 0.46],
    [0.0117, 0.2],
  ].map(([length, height]) => [length, height, random() * 6.28]);
  return (x) =>
    y -
    size *
      waves.reduce(
        (sum, [length, height, phase]) => sum + height * Math.sin(x * length + phase),
        0,
      );
}

export function drawHill(
  ctx,
  air,
  { w, h, s },
  top,
  { color, distance, trees = 0, terraces = false, seed = 3 },
) {
  const base = hex(color);
  const outline = () => {
    ctx.moveTo(-10, h);
    for (let x = -10; x <= w + 12; x += 12) ctx.lineTo(x, top(x));
    ctx.lineTo(w + 12, h);
    ctx.closePath();
  };
  if (trees) {
    const random = randomFrom(seed);
    for (let x = -10; x < w + 10; x += trees * s) {
      const r = (4 + random() * 8) * s;
      circle(
        ctx,
        air.tint(mix(base, [16, 40, 38], 0.28), distance),
        x + random() * 5 * s,
        top(x) - r * 0.35,
        r,
      );
    }
  }
  fill(ctx, air.tint(base, distance), 1, outline);
  if (!terraces) return;
  // Sawah terasering: garis-garis yang mengikuti bentuk bukit.
  ctx.save();
  ctx.beginPath();
  outline();
  ctx.clip();
  for (let step = 1; step < 9; step += 1) {
    const offset = step * 11 * s;
    fill(ctx, air.tint(step % 2 ? hex("#a9c75f") : hex("#6fa94f"), distance), 0.55, () => {
      ctx.moveTo(-10, h);
      for (let x = -10; x <= w + 12; x += 12) {
        ctx.lineTo(x, top(x) + offset + Math.sin(x * 0.012 + step) * 4 * s);
      }
      ctx.lineTo(w + 12, h);
    });
    line(ctx, air.tint(hex("#4c7f3d"), distance), 0.4, 1, () => {
      for (let x = -10; x <= w + 12; x += 12) {
        const py = top(x) + offset + Math.sin(x * 0.012 + step) * 4 * s;
        if (x < 0) ctx.moveTo(x, py);
        else ctx.lineTo(x, py);
      }
    });
  }
  ctx.restore();
}

export function drawGround(ctx, air, { w, h, s, ground }, wet, clock) {
  const road = ground + 19 * s;
  fill(ctx, air.tint(hex("#5f9a4a")), 1, () => ctx.rect(0, ground - 5 * s, w, h - ground + 5 * s));
  fill(ctx, air.tint(hex("#4b8240")), 1, () => ctx.rect(0, ground + 11 * s, w, 8 * s));
  const random = randomFrom(91);
  for (let x = 0; x < w; x += 15 * s) {
    const at = x + random() * 10 * s;
    line(ctx, air.tint(hex("#7db45c")), 0.9, 1.4 * s, () => {
      ctx.moveTo(at, ground + 11 * s);
      ctx.lineTo(at - 2 * s, ground + (5 - random() * 4) * s);
      ctx.moveTo(at + 2 * s, ground + 11 * s);
      ctx.lineTo(at + 5 * s, ground + (6 - random() * 3) * s);
    });
  }
  const asphalt = mix(hex("#69747b"), hex("#3f4a54"), wet * 0.8);
  fill(ctx, air.tint(asphalt), 1, () => ctx.rect(0, road, w, h - road));
  fill(ctx, air.tint(hex("#c9cdc8")), 0.9, () => ctx.rect(0, road, w, 3 * s));
  for (let x = 24 * s; x < w; x += 92 * s) {
    fill(ctx, air.tint(hex("#eceae0")), 0.75, () => ctx.rect(x, road + 27 * s, 42 * s, 3 * s));
  }
  if (wet < 0.02) return;
  // Genangan memantulkan warna langit dan beriak.
  const puddles = [0.08, 0.27, 0.45, 0.63, 0.79, 0.93];
  puddles.forEach((at, i) => {
    const [x, y] = [at * w, road + (13 + (i % 3) * 13) * s];
    fill(ctx, mix(air.sky[1], [255, 255, 255], 0.12), 0.5 * wet, () =>
      ctx.ellipse(x, y, (36 + (i % 3) * 12) * s, 4.6 * s, 0, 0, Math.PI * 2),
    );
    for (let ring = 0; ring < 2; ring += 1) {
      const age = (clock * 0.9 + i * 0.37 + ring * 0.5) % 1;
      line(ctx, [235, 243, 248], 0.55 * wet * (1 - age), 1, () =>
        ctx.ellipse(
          x + (i % 2 ? 9 : -8) * s,
          y,
          (3 + age * 15) * s,
          (0.9 + age * 3) * s,
          0,
          0,
          Math.PI * 2,
        ),
      );
    }
  });
}
