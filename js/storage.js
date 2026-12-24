// localStorage bisa menolak (mode privat, penyimpanan penuh), jadi selalu
// dibungkus. Halaman tetap jalan walau tidak ada yang tersimpan.

const PREFIX = "kapan-hujan:";

export function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + key)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function write(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Tidak tersimpan bukan alasan untuk menghentikan halaman.
  }
}
