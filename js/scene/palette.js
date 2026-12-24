// Warna langit dan cahaya. Semua bentuk di pemandangan punya warna siang hari,
// lalu diwarnai ulang di sini sesuai tinggi matahari dan tebalnya awan.

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const mixNumber = (a, b, t) => a + (b - a) * t;
export const mix = (a, b, t) => a.map((value, i) => mixNumber(value, b[i], t));
export const css = ([r, g, b], alpha = 1) =>
  `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)} / ${alpha})`;
export const hex = (value) => [1, 3, 5].map((i) => Number.parseInt(value.slice(i, i + 2), 16));

/** Naik halus dari 0 ke 1 saat x bergerak dari `from` ke `to`. */
export function ramp(from, to, x) {
  const t = clamp((x - from) / (to - from));
  return t * t * (3 - 2 * t);
}

/**
 * Tinggi matahari: 1 di tengah hari, 0 di garis langit, -1 di tengah malam.
 * `rise` dan `set` dalam jam, misalnya 5,2 dan 17,75.
 */
export function sunHeight(time, rise, set) {
  const day = set - rise;
  if (day >= 24) return 0.5;
  if (day <= 0) return -1;
  if (time >= rise && time <= set) return Math.sin((Math.PI * (time - rise)) / day);
  const sinceSet = time > set ? time - set : time + 24 - set;
  return -Math.sin((Math.PI * sinceSet) / (24 - day));
}

// Tiap baris: tinggi matahari, lalu warna langit atas, tengah, dan dekat garis langit.
const CLEAR = [
  [-0.24, "#0a1530", "#12264a", "#24466e"],
  [-0.02, "#1b3a69", "#557399", "#f29f6b"],
  [0.16, "#1d5b9a", "#5c97bf", "#fbcf8b"],
  [0.45, "#0f5a9f", "#2a80c3", "#a4d6ee"],
].map(([at, ...colors]) => [at, colors.map(hex)]);

const CLOUDY = [
  [-0.24, "#0d1626", "#182438", "#2a3b51"],
  [-0.02, "#2c3f57", "#54697f", "#a39a9b"],
  [0.16, "#456079", "#6f889f", "#bac2c4"],
  [0.45, "#4b6d8c", "#7b99b0", "#c3d1d9"],
].map(([at, ...colors]) => [at, colors.map(hex)]);

const LIGHT = [
  [-0.24, [0.2, 0.28, 0.48]],
  [-0.02, [0.66, 0.6, 0.68]],
  [0.16, [1.03, 0.9, 0.76]],
  [0.45, [1, 1, 1]],
];

function between(rows, height, blend) {
  const next = rows.findIndex(([at]) => at >= height);
  if (next === 0) return rows[0][1];
  if (next === -1) return rows.at(-1)[1];
  const [a, b] = [rows[next - 1], rows[next]];
  return blend(a[1], b[1], (height - a[0]) / (b[0] - a[0]));
}

const mixAll = (a, b, t) => a.map((color, i) => mix(color, b[i], t));

/**
 * Semua warna yang dibutuhkan untuk satu momen, masing-masing 0 sampai 1.
 * `overcast` memucatkan langit, `grey` meredupkan benda, `storm` menggelapkan semuanya.
 */
export function atmosphere(height, { overcast, grey, storm }) {
  const dim = mixNumber(1, 0.62, storm);
  const sky = mixAll(between(CLEAR, height, mixAll), between(CLOUDY, height, mixAll), overcast).map(
    (color) => color.map((value) => value * dim),
  );
  const light = between(LIGHT, height, mix).map(
    (value, i) => value * mixNumber(1, [0.7, 0.77, 0.84][i], grey) * mixNumber(1, 0.92, storm),
  );
  return {
    sky,
    overcast,
    night: 1 - ramp(-0.2, 0.06, height),
    /** Mewarnai benda. `distance` 0 = dekat, 1 = menyatu dengan kabut di garis langit. */
    tint(color, distance = 0) {
      const lit = color.map((value, i) => Math.min(255, value * light[i]));
      return mix(lit, sky[2], distance);
    },
  };
}
