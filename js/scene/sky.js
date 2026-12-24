// Langit: bintang, matahari, bulan, awan, layang-layang, dan kilat.

import { clamp, css, hex, mix, mixNumber, ramp } from "./palette.js";
import { circle, fill, glow, line, polygon, randomFrom } from "./shapes.js";

const MOON_CYCLE = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export function createStars(count) {
  const random = randomFrom(7);
  return Array.from({ length: count }, () => ({
    x: random(),
    y: random() ** 1.4 * 0.66,
    size: 0.5 + random() * 1.1,
    phase: random() * 6.28,
  }));
}

export function drawStars(ctx, { w, h }, stars, strength, clock) {
  if (strength < 0.02) return;
  for (const star of stars) {
    const twinkle = 0.72 + 0.28 * Math.sin(clock * 1.3 + star.phase);
    circle(ctx, [255, 255, 255], star.x * w, star.y * h, star.size, strength * twinkle);
  }
}

/** Titik di lintasan matahari atau bulan, `progress` 0 = terbit dan 1 = terbenam. */
export function arcPoint({ arc }, progress) {
  return {
    x: mixNumber(arc.left, arc.right, progress),
    y: arc.horizon - Math.sin(Math.PI * progress) * arc.height,
  };
}

/** Lintasan matahari, hanya terlihat saat langitnya sedang digeser. */
export function drawPath(ctx, layout, strength) {
  if (strength < 0.01) return;
  for (let i = 0; i <= 48; i += 1) {
    const { x, y } = arcPoint(layout, i / 48);
    circle(ctx, [255, 255, 255], x, y, (i % 12 ? 1.5 : 3) * layout.s, strength * 0.7);
  }
}

/** `veil` 0 sampai 1: seberapa tertutup awan. */
export function drawSun(ctx, layout, progress, veil) {
  const { x, y } = arcPoint(layout, progress);
  const high = Math.sin(Math.PI * progress);
  const color = mix(hex("#ff9a4d"), hex("#ffd86b"), ramp(0.05, 0.5, high));
  const radius = 27 * layout.s;
  // Di balik mendung yang tersisa hanya cahaya pucat, bukan bulatan yang kusam.
  glow(
    ctx,
    mix(color, [255, 255, 255], veil),
    x,
    y,
    radius * mixNumber(5.2, 7, veil),
    mixNumber(0.5, 0.3, veil),
  );
  circle(ctx, mix(color, [255, 255, 255], 0.12), x, y, radius, 1 - veil);
  return { x, y, radius };
}

/** Fase bulan 0 sampai 1. 0 = bulan baru, 0,5 = purnama. */
export function moonPhase(date) {
  const days = (date - KNOWN_NEW_MOON) / 86_400_000;
  return (((days % MOON_CYCLE) + MOON_CYCLE) % MOON_CYCLE) / MOON_CYCLE;
}

export function drawMoon(ctx, layout, progress, veil, phase) {
  const { x, y } = arcPoint(layout, progress);
  const radius = 23 * layout.s;
  const visible = 1 - veil;
  const full = (1 - Math.cos(phase * Math.PI * 2)) / 2;
  const pale = [244, 240, 224];
  glow(ctx, [190, 208, 236], x, y, radius * 5, 0.34 * visible * (0.35 + full * 0.65));
  circle(ctx, [58, 76, 108], x, y, radius, 0.55 * visible);
  // Bagian terang: setengah lingkaran, lalu lengkung batas gelapnya.
  const side = phase < 0.5 ? 1 : -1;
  const bulge = Math.cos(phase * Math.PI * 2) * side;
  fill(ctx, pale, visible, () => {
    ctx.arc(x, y, radius, -Math.PI / 2, Math.PI / 2, side < 0);
    ctx.ellipse(x, y, Math.abs(bulge) * radius, radius, 0, Math.PI / 2, -Math.PI / 2, bulge > 0);
  });
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  for (const [dx, dy, r] of [
    [-0.3, -0.25, 0.24],
    [0.28, 0.1, 0.17],
    [-0.12, 0.42, 0.2],
    [0.36, -0.42, 0.11],
  ]) {
    circle(
      ctx,
      [186, 182, 170],
      x + dx * radius,
      y + dy * radius,
      r * radius,
      0.4 * visible * full,
    );
  }
  ctx.restore();
  return { x, y, radius };
}

/**
 * Langit di belakang tulisan dibuat sebiru langit paling atas, lalu memudar ke
 * kanan dan ke bawah. Rumah digambar sesudahnya, jadi warnanya tetap cerah.
 */
export function drawShade(ctx, { w, h, shade, s }, air, canvas) {
  // Seperdelapan ukuran sudah cukup halus, karena isinya hanya gradasi.
  canvas.width = Math.ceil(w / 8);
  canvas.height = Math.ceil(h / 8);
  const mask = canvas.getContext("2d");
  const color = mix(air.sky[0], [4, 16, 36], 0.3 + 0.16 * air.overcast);
  const fade = (x0, y0, x1, y1, from, to, alpha) => {
    const gradient = mask.createLinearGradient(x0, y0, x1, y1);
    for (let i = 0; i <= 8; i += 1) {
      gradient.addColorStop(
        clamp(from + ((to - from) * i) / 8),
        css(color, alpha * (1 - ramp(0, 8, i))),
      );
    }
    mask.fillStyle = gradient;
    mask.fillRect(0, 0, canvas.width, canvas.height);
  };
  fade(0, 0, canvas.width, 0, (shade.right - 140) / w, shade.right / w + 0.15, 0.76);
  mask.globalCompositeOperation = "destination-in";
  fade(0, 0, 0, canvas.height, shade.bottom / h, (shade.bottom + 64 * s) / h, 1);
  ctx.drawImage(canvas, 0, 0, w, h);
}

export function createClouds() {
  const random = randomFrom(23);
  // Awan muncul bergantian: yang pertama saat langit 10% tertutup, dan seterusnya.
  return Array.from({ length: 12 }, (_, i) => {
    const puffs = 4 + Math.floor(random() * 3);
    return {
      at: (i * 0.383 + random() * 0.1) % 1,
      y: 0.12 + ((i * 0.27) % 1) * 0.42,
      size: 0.72 + random() * 0.75,
      speed: 0.5 + random() * 0.6,
      threshold: 0.06 + (i / 12) * 0.78,
      puffs: Array.from({ length: puffs }, (_, p) => {
        const across = p / (puffs - 1);
        return {
          x: (across - 0.5) * 118,
          y: -Math.sin(Math.PI * across) * (15 + random() * 12),
          r: 17 + Math.sin(Math.PI * across) * (13 + random() * 10),
        };
      }),
    };
  });
}

export function drawClouds(ctx, layout, clouds, { cover, grey, air, drift }) {
  const bright = air.tint(mix([255, 255, 255], [150, 163, 176], grey));
  const shade = air.tint(mix([196, 214, 228], [98, 112, 127], grey));
  const span = layout.w + 420 * layout.s;
  for (const cloud of clouds) {
    const alpha =
      ramp(cloud.threshold, cloud.threshold + 0.16, cover) *
      mixNumber(layout.wide ? 0.94 : 0.75, 0.72, grey);
    if (alpha < 0.01) continue;
    const size = cloud.size * layout.s * 1.15;
    const travelled = (cloud.at * span + drift * cloud.speed) % span;
    const x = ((travelled + span) % span) - 210 * layout.s;
    const y = layout.h * (layout.wide ? cloud.y : 0.15 + cloud.y * 0.55);
    // Awan lebih tipis di belakang tulisan.
    const clear = layout.wide ? ramp(0.34, 0.52, x / layout.w) : ramp(0.38, 0.78, x / layout.w);
    const strength = alpha * mixNumber(0.3, 1, clear);
    const gradient = ctx.createLinearGradient(0, y - 46 * size, 0, y + 16 * size);
    gradient.addColorStop(0, css(bright, strength));
    gradient.addColorStop(1, css(shade, strength));
    ctx.fillStyle = gradient;
    ctx.beginPath();
    for (const puff of cloud.puffs) {
      ctx.moveTo(x + (puff.x + puff.r) * size, y + puff.y * size);
      ctx.arc(x + puff.x * size, y + puff.y * size, puff.r * size, 0, Math.PI * 2);
    }
    ctx.roundRect(x - 74 * size, y - 9 * size, 148 * size, 25 * size, 12.5 * size);
    ctx.fill();
  }
}

/** Atap awan yang menutup bagian atas langit saat mendung. */
export function drawCloudCeiling(ctx, layout, { cover, grey, air, drift }) {
  const amount = ramp(0.68, 0.95, cover);
  if (amount < 0.01) return;
  const { w, h, s } = layout;
  for (const [depth, seed, color] of [
    [0.3, 5, [150, 164, 178]],
    [0.17, 9, [112, 127, 143]],
  ]) {
    const random = randomFrom(seed);
    const step = 78 * s;
    const shift = (drift * (0.3 + depth)) % (step * 16);
    const paint = air.tint(mix([225, 232, 238], color, grey));
    ctx.beginPath();
    ctx.rect(0, 0, w, h * depth * 0.5);
    const bumps = Array.from({ length: 16 }, () => [random(), random()]);
    for (let i = -17; i * step < w + step; i += 1) {
      const [a, b] = bumps[((i % 16) + 16) % 16];
      const x = i * step + shift;
      const y = h * depth * (0.42 + a * 0.34);
      ctx.moveTo(x + 90 * s, y);
      ctx.ellipse(x, y, (62 + b * 40) * s, (34 + a * 26) * s, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = css(paint, amount * mixNumber(0.34, 0.7, grey));
    ctx.fill();
  }
}

export function drawKite(ctx, layout, air, { shown, wind, clock }) {
  if (shown < 0.01) return;
  const { s, w, h, ground, shade } = layout;
  const home = Math.max(w * 0.6, shade.right + 10 * s);
  const x = home + Math.sin(clock * 0.6) * 16 * s + wind * 26 * s;
  const y = h * 0.4 + Math.sin(clock * 0.9 + 1) * 10 * s;
  ctx.save();
  ctx.globalAlpha = shown;
  line(ctx, air.tint([235, 238, 240]), 0.55, 0.9, () => {
    ctx.moveTo(x, y + 6 * s);
    ctx.quadraticCurveTo(x - 24 * s, y + 90 * s, x - 86 * s, ground - 30 * s);
  });
  ctx.translate(x, y);
  ctx.rotate(-0.28 + Math.sin(clock * 1.4) * 0.12);
  polygon(
    ctx,
    air.tint(hex("#d9483b")),
    [
      [0, -20],
      [14, 0],
      [0, 24],
    ].map(([a, b]) => [a * s, b * s]),
  );
  polygon(
    ctx,
    air.tint(hex("#f4efe2")),
    [
      [0, -20],
      [-14, 0],
      [0, 24],
    ].map(([a, b]) => [a * s, b * s]),
  );
  line(ctx, air.tint(hex("#d9483b")), 1, 2 * s, () => {
    ctx.moveTo(0, 24 * s);
    ctx.bezierCurveTo(12 * s, 36 * s, -12 * s + Math.sin(clock * 3) * 5 * s, 48 * s, 5 * s, 64 * s);
  });
  ctx.restore();
}

/** Satu sambaran, lalu redup pelan. Tidak pernah berkedip cepat. */
export function drawLightning(ctx, layout, strength, seed) {
  if (strength < 0.01) return;
  const random = randomFrom(seed);
  let x = layout.w * (0.52 + random() * 0.4);
  let y = layout.h * 0.05;
  const points = [[x, y]];
  while (y < layout.ground - 60 * layout.s) {
    x += (random() - 0.5) * 46 * layout.s;
    y += (18 + random() * 26) * layout.s;
    points.push([x, y]);
  }
  const path = () => points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
  ctx.lineJoin = "round";
  line(ctx, [190, 212, 255], strength * 0.32, 8 * layout.s, path);
  line(ctx, [255, 252, 236], strength, 2.4 * layout.s, path);
}
