/** 24 jam kering, lalu diisi hujan sesuai kebutuhan tiap tes: `{ 14: 2 }` berarti 2 mm pukul 14.00. */
export function hours(wet = {}, { chance = 80, code = 61, feels = () => 33 } = {}) {
  return Array.from({ length: 24 }, (_, hour) => ({
    rain: wet[hour] ?? 0,
    chance: hour in wet ? chance : 0,
    code: hour in wet ? code : 1,
    feels: feels(hour),
  }));
}
