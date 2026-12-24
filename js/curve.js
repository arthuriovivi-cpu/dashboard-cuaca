// Garis halus lewat semua titik tanpa melampaui nilai aslinya
// (interpolasi kubik monoton, metode Fritsch-Carlson).

/** `values` berjarak sama di sumbu x: 0, 1, 2, ... Mengembalikan atribut `d` SVG. */
export function smoothPath(values, toY) {
  const y = values.map(toY);
  const slopes = y.slice(1).map((value, i) => value - y[i]);
  const tangents = y.map((_, i) => {
    if (i === 0) return slopes[0];
    if (i === y.length - 1) return slopes.at(-1);
    const [before, after] = [slopes[i - 1], slopes[i]];
    if (before * after <= 0) return 0;
    return (2 * before * after) / (before + after);
  });

  let path = `M0 ${round(y[0])}`;
  for (let i = 1; i < y.length; i += 1) {
    const c1 = `${round(i - 1 + 1 / 3)} ${round(y[i - 1] + tangents[i - 1] / 3)}`;
    const c2 = `${round(i - 1 / 3)} ${round(y[i] - tangents[i] / 3)}`;
    path += `C${c1} ${c2} ${i} ${round(y[i])}`;
  }
  return path;
}

const round = (value) => Math.round(value * 1000) / 1000;
