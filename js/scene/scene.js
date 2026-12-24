// Pemandangan yang mengikuti jam dan cuaca. Halaman cukup memberi keadaan
// tujuan lewat `show()`, lalu gambarnya bergerak halus ke sana.

import { placeMountains, placeVillage } from "./composition.js";
import { atmosphere, clamp, css, mixNumber, ramp, sunHeight } from "./palette.js";
import { createDrops, drawFlash, drawFog, drawHaze, drawRain, drawSnow } from "./downpour.js";
import { drawGround } from "./land.js";
import {
  createClouds,
  createStars,
  drawCloudCeiling,
  drawClouds,
  drawKite,
  drawLightning,
  drawMoon,
  drawPath,
  drawShade,
  drawStars,
  drawSun,
  moonPhase,
} from "./sky.js";
import { scooter } from "./village.js";

const PHONE = 760; // px. Sampai lebar ini dipakai susunan untuk HP.
const WORDS = 580; // px. Baris terpanjang dari tulisan di layar lebar.
const EASE = { time: 5.5, weather: 3.2 }; // makin besar makin cepat menyusul

/** `words` adalah elemen tulisan di atas gambar. Langit di belakangnya dibuat lebih dalam. */
export function createScene(canvas, words) {
  const ctx = canvas.getContext("2d");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const stars = createStars(170);
  const clouds = createClouds();
  const drops = createDrops(900);
  const now = {
    time: 12,
    cover: 0.3,
    rain: 0,
    snow: 0,
    fog: 0,
    wind: 0.2,
    rise: 6,
    set: 18,
    guide: 0,
  };
  let goal = { ...now, thunder: false, laundry: 0, kite: false, date: Date.now() };
  let layout = measure();
  let clock = 0;
  let drift = 0;
  let last = 0;
  let frame = 0;
  let visible = true;
  let bolt = { strength: 0, next: 2, seed: 5 };
  const backdrop = {
    canvas: document.createElement("canvas"),
    mask: document.createElement("canvas"),
    key: "",
  };

  function measure() {
    const { clientWidth: w, clientHeight: h } = canvas;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const wide = w > PHONE;
    const s = clamp((h / (wide ? 600 : 640) - 0.55) / 0.9) * 0.62 + (wide ? 0.72 : 0.6);
    const ground = h - (wide ? 82 : 78) * s;
    const stage = canvas.getBoundingClientRect();
    const box = words.getBoundingClientRect();
    const shade = {
      right: wide ? box.left - stage.left + WORDS : w * 2,
      bottom: box.height ? box.bottom - stage.top : h * 0.62,
    };
    return {
      w,
      h,
      s,
      wide,
      ground,
      shade,
      arc: wide
        ? {
            left: Math.max(w * 0.47, shade.right + w * 0.045),
            right: w * 0.96,
            horizon: ground - 34 * s,
            height: h * 0.52,
          }
        : { left: w * 0.1, right: w * 0.9, horizon: ground - 34 * s, height: h * 0.27 },
    };
  }

  function draw() {
    const { w, h, s, ground } = layout;
    const height = sunHeight(now.time, now.rise, now.set);
    const rainy = ramp(0, 0.4, now.rain);
    const lid = ramp(0.6, 1, now.cover);
    const grey = clamp(lid * 0.42 + rainy * 0.6);
    const air = atmosphere(height, {
      overcast: clamp(Math.max(lid * 0.85, now.fog * 0.7) + rainy * 0.2),
      grey,
      storm: rainy * mixNumber(0.6, 1, now.rain),
    });
    // Awan dan kabut menutup matahari dan bulan.
    const veil = Math.max(ramp(0.7, 0.92, now.cover), rainy, now.fog * 0.6);
    const wind = now.wind;
    const gust = wind * (0.6 + 0.4 * Math.sin(clock * 0.8));
    const sway = (phase) => (0.12 + gust) * Math.sin(clock * (1.1 + wind) + phase) + wind * 0.45;

    const sky = ctx.createLinearGradient(0, 0, 0, ground - 74 * s);
    sky.addColorStop(0, css(air.sky[0]));
    sky.addColorStop(0.56, css(air.sky[1]));
    sky.addColorStop(1, css(air.sky[2]));
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    drawStars(ctx, layout, stars, air.night * (1 - lid * 0.8) * (1 - rainy) * 0.9, clock);
    drawPath(ctx, layout, now.guide);
    const progress = skyProgress(now);
    const body = progress.isDay
      ? drawSun(ctx, layout, progress.value, veil)
      : drawMoon(ctx, layout, progress.value, veil, moonPhase(goal.date));
    drawCloudCeiling(ctx, layout, { cover: now.cover, grey, air, drift });
    drawClouds(ctx, layout, clouds, { cover: now.cover, grey, air, drift });
    drawLightning(ctx, layout, bolt.strength, bolt.seed);

    drawBackdrop(air, body.x);
    drawFog(ctx, layout, air, now.fog, clock);
    // Di HP tidak ada ruang kosong untuk layang-layang tanpa menabrak tulisan.
    if (goal.kite && layout.wide) {
      const dry = 1 - ramp(0, 0.05, now.rain + now.snow);
      drawKite(ctx, layout, air, { shown: ramp(0.18, 0.3, height) * dry, wind, clock });
    }

    placeVillage(ctx, layout, air, {
      sway,
      wind,
      clock,
      dusk: ramp(0.08, -0.08, height),
      asleep: now.time > 23 || now.time < 4,
      laundry: goal.laundry * (1 - ramp(0, 0.03, now.rain)),
    });
    drawGround(ctx, air, layout, ramp(0, 0.12, now.rain), clock);
    drawTraffic(air);
    drawRain(ctx, layout, drops, { amount: now.rain, wind, clock });
    drawSnow(ctx, layout, drops, { amount: now.snow, wind, clock });
    drawFlash(ctx, layout, bolt.strength);
  }

  /**
   * Gunung, bukit, dan peneduh tulisan tidak bergerak, jadi cukup digambar ulang
   * saat cahayanya berubah. Ini bagian paling berat di seluruh pemandangan.
   */
  function drawBackdrop(air, sunX) {
    const { w, h, shade } = layout;
    const sunOnLeft = sunX < w * 0.73;
    const colors = [...air.sky.flat(), ...air.tint([200, 200, 200])].map(Math.round);
    const key = [
      w,
      h,
      shade.right,
      shade.bottom,
      sunOnLeft,
      Math.round(now.fog * 40),
      ...colors,
    ].join();
    if (key !== backdrop.key) {
      backdrop.key = key;
      backdrop.canvas.width = canvas.width;
      backdrop.canvas.height = canvas.height;
      const land = backdrop.canvas.getContext("2d");
      land.setTransform(ctx.getTransform());
      placeMountains(land, layout, air, sunX);
      drawHaze(land, layout, air, now.fog);
      drawShade(land, layout, air, backdrop.mask);
    }
    ctx.drawImage(backdrop.canvas, 0, 0, w, h);
  }

  function drawTraffic(air) {
    const { w, s, ground } = layout;
    const lap = 21; // detik antar motor
    const x = ((clock % lap) / 13) * (w + 260 * s) - 130 * s;
    if (x > w + 130 * s) return;
    const bump = Math.sin(clock * 17) * 0.4 * s;
    scooter(ctx, air, x, ground + 44 * s + bump, s * 1.12, {
      raincoat: ramp(0, 0.05, now.rain),
      lit: air.night,
    });
  }

  function update(seconds, instant) {
    const timeStep = instant ? 1 : 1 - Math.exp(-seconds * EASE.time);
    const step = instant ? 1 : 1 - Math.exp(-seconds * EASE.weather);
    now.time = mixNumber(now.time, goal.time, timeStep);
    for (const key of ["cover", "rain", "snow", "fog", "wind", "rise", "set", "guide"]) {
      now[key] = mixNumber(now[key], goal[key], step);
    }
    drift += seconds * (4 + now.wind * 34) * layout.s;
    clock += seconds;
    bolt.strength = Math.max(0, bolt.strength - seconds * 1.15);
    if (!goal.thunder || still.matches) return;
    bolt.next -= seconds;
    if (bolt.next <= 0)
      bolt = { strength: 1, next: 7 + (clock % 5), seed: Math.floor(clock * 97) + 3 };
  }

  function tick(time) {
    frame = 0;
    const seconds = Math.min(0.05, (time - last) / 1000 || 0.016);
    last = time;
    update(seconds, false);
    draw();
    schedule();
  }

  function schedule() {
    if (frame || still.matches || !visible || document.hidden) return;
    frame = requestAnimationFrame(tick);
  }

  function refresh() {
    if (!still.matches) return schedule();
    update(0, true);
    draw();
  }

  const resized = new ResizeObserver(() => {
    layout = measure();
    draw();
  });
  resized.observe(canvas);
  resized.observe(words);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  still.addEventListener("change", refresh);

  return {
    /** Keadaan tujuan. `instant` melompat langsung, misalnya saat pertama dibuka. */
    show(state, { instant = false } = {}) {
      goal = { ...goal, ...state };
      if (instant) update(0, true);
      refresh();
      if (instant) draw();
    },
  };
}

/** Posisi matahari atau bulan di lintasannya untuk satu waktu. */
export function skyProgress({ time, rise, set }) {
  if (set - rise >= 24) return { isDay: true, value: time / 24 };
  if (set > rise && time >= rise && time <= set) {
    return { isDay: true, value: (time - rise) / (set - rise) };
  }
  const sinceSet = time > set ? time - set : time + 24 - set;
  return { isDay: false, value: clamp(sinceSet / (24 - (set - rise))) };
}
