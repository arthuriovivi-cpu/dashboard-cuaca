// Alat gambar kecil yang dipakai semua bagian pemandangan.

import { css } from "./palette.js";

/** Angka acak yang selalu sama untuk benih yang sama, supaya gambarnya tidak berubah-ubah. */
export function randomFrom(seed) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

export function fill(ctx, color, alpha, draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.fillStyle = Array.isArray(color) ? css(color, alpha) : color;
  ctx.fill();
}

export function line(ctx, color, alpha, width, draw) {
  ctx.beginPath();
  draw(ctx);
  ctx.strokeStyle = css(color, alpha);
  ctx.lineWidth = width;
  ctx.stroke();
}

export function box(ctx, color, x, y, width, height, radius = 0, alpha = 1) {
  fill(ctx, color, alpha, () => ctx.roundRect(x, y, width, height, radius));
}

export function polygon(ctx, color, points, alpha = 1) {
  fill(ctx, color, alpha, () => {
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  });
}

export function circle(ctx, color, x, y, radius, alpha = 1) {
  fill(ctx, color, alpha, () => ctx.arc(x, y, radius, 0, Math.PI * 2));
}

/** Cahaya bulat yang memudar ke luar, untuk matahari, bulan, dan lampu. */
export function glow(ctx, color, x, y, radius, alpha) {
  if (alpha <= 0.004) return;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, css(color, alpha));
  gradient.addColorStop(0.35, css(color, alpha * 0.38));
  gradient.addColorStop(1, css(color, 0));
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}
