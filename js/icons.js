// Ikon digambar sendiri di kotak 48x48. Warnanya diatur lewat CSS (--sun, --cloud, --rain).

const CLOUD = "M14.6 35.5h19.6a8.8 8.8 0 0 0 1.3-17.5 12 12 0 0 0-23.1 2.3 7.8 7.8 0 0 0 2.2 15.2Z";
const RAYS =
  "M24 5.5v4.4M24 38.1v4.4M5.5 24h4.4M38.1 24h4.4M10.9 10.9l3.1 3.1M34 34l3.1 3.1M10.9 37.1 14 34M34 14l3.1-3.1";
const CRESCENT = "M36.8 28.9A14.2 14.2 0 0 1 19.1 11.2a14.2 14.2 0 1 0 17.7 17.7Z";

const cloud = (transform = "") => `<path class="i-cloud" d="${CLOUD}" transform="${transform}"/>`;
const sun = `<circle class="i-sun" cx="24" cy="24" r="9.2"/><path class="i-ray" d="${RAYS}"/>`;
const moon = `<path class="i-moon" d="${CRESCENT}"/>`;
const drops = (...points) =>
  `<path class="i-drop" d="${points.map(([x, y, l]) => `M${x} ${y}l${-l * 0.32} ${l}`).join("")}"/>`;

const WEATHER = {
  "clear-day": sun,
  "clear-night": moon,
  "partly-day": `<g transform="translate(11 -5) scale(.8)">${sun}</g>${cloud("translate(-3 7) scale(.94)")}`,
  "partly-night": `<g transform="translate(15 -3) scale(.72)">${moon}</g>${cloud("translate(-3 7) scale(.94)")}`,
  cloudy: `<path class="i-cloud-back" d="${CLOUD}" transform="translate(12 -3) scale(.78)"/>${cloud("translate(-3 6) scale(.94)")}`,
  fog: `${cloud("translate(0 -6)")}<path class="i-mist" d="M10 35.5h28M14 41.5h20"/>`,
  drizzle: `${cloud("translate(0 -6)")}${drops([19, 34, 5], [30, 34, 5])}`,
  rain: `${cloud("translate(0 -6)")}${drops([16.5, 33.5, 8], [25, 33.5, 8], [33.5, 33.5, 8])}`,
  downpour: `${cloud("translate(0 -7)")}${drops([13.5, 32.5, 12], [20.5, 32.5, 12], [27.5, 32.5, 12], [34.5, 32.5, 12])}`,
  thunder: `${cloud("translate(0 -7)")}${drops([14, 33, 8], [37, 33, 8])}<path class="i-bolt" d="M26.8 27 18.6 37h5.2l-2.4 8.4 8.9-11.2h-5.4l2.7-7.2Z"/>`,
  snow: `${cloud("translate(0 -6)")}<path class="i-flake" d="M16 36h.01M24.5 36h.01M33 36h.01M20 42.5h.01M29 42.5h.01"/>`,
};

const LINES = {
  search: '<circle cx="21" cy="21" r="12"/><path d="m30 30 10 10"/>',
  pin: '<path d="M24 43s14-12.4 14-23.5a14 14 0 0 0-28 0C10 30.6 24 43 24 43Z"/><circle cx="24" cy="19.5" r="5"/>',
  star: '<path d="m24 6 5.5 11.6 12.7 1.6-9.3 8.8 2.4 12.6L24 34.5l-11.3 6.1 2.4-12.6-9.3-8.8 12.7-1.6Z"/>',
  play: '<path d="M16 9.5v29l23-14.5Z"/>',
  pause: '<path d="M16 10v28M32 10v28"/>',
  shirt: '<path d="m17 8-11 7 5 9 4-2v18h18V22l4 2 5-9-11-7a7 7 0 0 1-14 0Z"/>',
  scooter:
    '<circle cx="11" cy="36" r="5"/><circle cx="37" cy="36" r="5"/><path d="M16 36h12c0-7 3-11 7-13l-4-13h-6M6 29c1-5 5-7 10-7h8"/>',
  shoe: '<path d="M6 33v-15c3 2 7 2 10-1l4-3 7 9c3 3 7 4 11 5 3 1 4 3 4 5v3H6ZM20 22l4-3M24 27l4-3"/>',
};

function draw(markup, className) {
  const template = document.createElement("template");
  template.innerHTML = `<svg class="${className}" viewBox="0 0 48 48" aria-hidden="true">${markup}</svg>`;
  return template.content.firstChild;
}

export const weatherIcon = (name) => draw(WEATHER[name], "weather-icon");
export const lineIcon = (name) => draw(LINES[name], `line-icon is-${name}`);

/** Nama ikon untuk kode cuaca WMO. */
export function iconName(code, isDay) {
  const time = isDay ? "day" : "night";
  if (code === 0) return `clear-${time}`;
  if (code <= 2) return `partly-${time}`;
  if (code === 3) return "cloudy";
  if (code <= 48) return "fog";
  if (code <= 57) return "drizzle";
  if (code === 65 || code === 67 || code === 82) return "downpour";
  if (code <= 67 || code === 80 || code === 81) return "rain";
  if (code <= 86) return "snow";
  return "thunder";
}
