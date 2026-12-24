// Hujan, salju, dan kabut.

import { css, mixNumber } from "./palette.js";
import { fill, randomFrom } from "./shapes.js";

export function createDrops(count) {
  const random = randomFrom(51);
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random(),
    near: random(),
    speed: 0.85 + random() * 0.4,
  }));
}

/** `amount` 0 sampai 1. Lebih deras berarti lebih banyak, lebih panjang, dan lebih cepat. */
export function drawRain(ctx, { w, h, s, shade }, drops, { amount, wind, clock }) {
  if (amount < 0.01) return;
  const slant = 0.06 + wind * 0.34;
  const shown = Math.floor(
    drops.length * Math.min(1, 0.16 + amount * 0.84) * Math.min(1, w / 1100 + 0.35),
  );
  for (const near of [false, true]) {
    // Tetes di depan tulisan dibuat samar supaya hurufnya tidak terganggu.
    const [clear, faint] = [new Path2D(), new Path2D()];
    for (let i = 0; i < shown; i += 1) {
      const drop = drops[i];
      if (drop.near > 0.55 !== near) continue;
      const length = (near ? 19 : 11) * s * mixNumber(0.6, 1.45, amount);
      const y = ((drop.y + clock * drop.speed * (near ? 1.5 : 1.1)) % 1) * (h + 60) - 40;
      const x = ((((drop.x * (w + 200) + y * slant) % (w + 200)) + w + 200) % (w + 200)) - 100;
      const path = x < shade.right && y < shade.bottom ? faint : clear;
      path.moveTo(x, y);
      path.lineTo(x + slant * length, y + length);
    }
    ctx.lineWidth = near ? 1.5 : 1;
    ctx.strokeStyle = near ? "rgb(226 238 248 / 0.62)" : "rgb(205 222 238 / 0.36)";
    ctx.stroke(clear);
    ctx.strokeStyle = near ? "rgb(226 238 248 / 0.16)" : "rgb(205 222 238 / 0.1)";
    ctx.stroke(faint);
  }
}

export function drawSnow(ctx, { w, h, s, shade }, drops, { amount, wind, clock }) {
  if (amount < 0.01) return;
  const shown = Math.floor(drops.length * (0.2 + amount * 0.5));
  const [clear, faint] = [new Path2D(), new Path2D()];
  for (let i = 0; i < shown; i += 1) {
    const drop = drops[i];
    const y = ((drop.y + clock * drop.speed * 0.09) % 1) * (h + 30) - 15;
    const x = (((drop.x + Math.sin(clock * 0.7 + i) * 0.008 + y * wind * 0.0004) % 1) + 1) % 1;
    const r = (1.1 + drop.near * 2) * s;
    const path = x * w < shade.right && y < shade.bottom ? faint : clear;
    path.moveTo(x * w + r, y);
    path.arc(x * w, y, r, 0, Math.PI * 2);
  }
  ctx.fillStyle = "rgb(255 255 255 / 0.85)";
  ctx.fill(clear);
  ctx.fillStyle = "rgb(255 255 255 / 0.12)";
  ctx.fill(faint);
}

/** Udara berkabut: gunung dan bukit di kejauhan memudar. */
export function drawHaze(ctx, { w, ground }, air, amount) {
  if (amount < 0.01) return;
  const color = air.tint([226, 232, 236], 0.4);
  const gradient = ctx.createLinearGradient(0, ground * 0.2, 0, ground);
  gradient.addColorStop(0, css(color, 0));
  gradient.addColorStop(0.7, css(color, amount * 0.72));
  gradient.addColorStop(1, css(color, amount * 0.5));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, ground);
}

/** Lapisan kabut yang bergeser pelan, dari bawah tulisan sampai ke atap rumah. */
export function drawFog(ctx, { w, s, ground, shade }, air, amount, clock) {
  if (amount < 0.01) return;
  const bands = 4;
  const half = 40 * s;
  const top = Math.min(shade.bottom + half, ground - half);
  for (let band = 0; band < bands; band += 1) {
    const y = mixNumber(top, ground, band / (bands - 1));
    const x = Math.sin(clock * 0.09 + band * 1.7) * 60 * s;
    const gradient = ctx.createLinearGradient(0, y - half, 0, y + half);
    const color = air.tint([222, 230, 235], 0.2);
    gradient.addColorStop(0, css(color, 0));
    gradient.addColorStop(0.5, css(color, amount * 0.5));
    gradient.addColorStop(1, css(color, 0));
    ctx.fillStyle = gradient;
    ctx.fillRect(x - 80 * s, y - half, w + 160 * s, half * 2);
  }
}

/** Cahaya kilat yang memutihkan langit sebentar. */
export function drawFlash(ctx, { w, h }, strength) {
  if (strength > 0.01) fill(ctx, [214, 226, 255], strength * 0.2, () => ctx.rect(0, 0, w, h));
}
