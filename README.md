# Kapan Hujan

Prakiraan cuaca yang menjawab satu pertanyaan: jam berapa hujan turun? Pemandangan kampung di atasnya ikut berubah sesuai jam dan cuaca di kota yang dibuka.

![Cuaca Surabaya diputar 24 jam: malam, pagi, hujan sejak siang, lalu malam lagi](docs/putar.gif)

Dibuat dengan HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa dependensi. Pemandangannya digambar langsung di Canvas 2D, bukan foto atau video.

## Yang bisa dicoba

- **Geser langitnya** ke kiri atau kanan untuk memutar waktu. Matahari dan bulan ikut berjalan di lintasannya.
- **Putar 24 jam** untuk melihat seharian penuh dalam 18 detik.
- **Pilih jam** dengan klik, sapuan mouse, jari, atau tombol panah.
- **Pilih hari.** Hari yang basah langsung dibuka di jam hujan terderasnya.
- **Cari dan simpan kota.** Kota tersimpan menampilkan jam hujannya di daftar pencarian.
- **Lihat sarannya:** kapan aman menjemur baju, perlu jas hujan atau tidak, dan kapan paling sejuk untuk olahraga.

<img src="docs/hp.png" alt="Tampilan di HP saat hujan sore, pengendara motornya memakai jas hujan" width="300">

## Pemandangannya mengikuti data

| Di gambar | Datanya |
| --- | --- |
| Letak matahari dan bulan | Jam terbit dan terbenam di kota itu |
| Bentuk bulan | Fase bulan pada tanggal itu |
| Jumlah awan | Persentase langit yang tertutup awan |
| Lebat tidaknya hujan | Milimeter hujan pada jam itu |
| Petir, kabut, salju | Kode cuaca WMO |
| Goyangan pohon dan layang-layang | Kecepatan angin |
| Baju di jemuran | Hanya keluar saat cukup kering dan terang untuk menjemur |

Gunung dan rumahnya sama untuk semua kota. Itu gambar, bukan foto tempatnya.

## Menjalankan

Halaman ini memakai ES modules, jadi harus dibuka lewat server lokal, bukan klik dua kali.

- **VS Code:** pasang ekstensi Live Server, buka folder ini, lalu klik **Go Live**.
- **Terminal:** `npx serve .`

Menjalankan tes (Node.js 22 atau lebih baru):

```
npm test
```

## Isi folder

| File | Isi |
| --- | --- |
| `js/app.js` | Menyambungkan semuanya: kota, hari, dan jam yang sedang dilihat |
| `js/api.js` | Permintaan ke Open-Meteo, batas waktu, cache |
| `js/forecast.js` | Mengubah jawaban API menjadi hari dan jam |
| `js/rain.js` | Mengelompokkan jam hujan dan menyusun kalimatnya |
| `js/tips.js` | Saran jemur baju, jas hujan, dan olahraga |
| `js/picker.js` | Pilihan jam dan hari |
| `js/search.js` | Kotak cari dengan saran |
| `js/scene/` | Pemandangan: langit, gunung, kampung, hujan, dan susunannya |
| `test/` | Tes logika, termasuk satu jawaban asli dari API |

## Catatan teknis

- **Hujan digeser satu jam.** Open-Meteo menjumlahkan hujan dari satu jam sebelumnya, jadi angka di baris 15.00 adalah hujan pukul 14.00 sampai 15.00. Tanpa pergeseran ini semua jam di kalimatnya terlambat satu jam.
- **"Sekarang" memakai jam asli di kota itu**, bukan jam saat data diambil. Data yang tersimpan sebelum tengah malam tidak salah menyebut hari ini.
- **Tulisan tetap terbaca di cuaca apa pun.** Langit di belakang tulisan digelapkan mengikuti posisi tulisannya, dan tetes hujan di depannya dibuat samar.
- **Ringan.** Gunung dan bukit hanya digambar ulang saat cahayanya berubah. Animasi berhenti saat pemandangannya tidak terlihat, dan tidak berjalan kalau perangkatnya diatur untuk mengurangi gerakan.
- **Hemat permintaan.** Pencarian menunggu jeda ketikan, prakiraan disimpan 15 menit, dan semua kota tersimpan cukup dengan satu permintaan.
- **Pilihan jam dan hari adalah radio button asli**, jadi keyboard dan pembaca layar langsung bekerja.

## Batasan

- Ini prakiraan model, bukan peringatan dini. Untuk cuaca ekstrem di Indonesia, ikuti [BMKG](https://www.bmkg.go.id/).
- Makin jauh harinya, makin kasar jamnya. Pada contoh data Surabaya, mulai siang hari keempat nilai hujannya sama untuk tiap tiga jam.
- Open-Meteo gratis untuk pemakaian non-komersial dan membatasi jumlah permintaan per hari.

## Sumber

- Data cuaca: [Open-Meteo.com](https://open-meteo.com/), lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.id)
- Nama tempat: [GeoNames](https://www.geonames.org/)
- Font: [Plus Jakarta Sans](https://github.com/tokotype/PlusJakartaSans), lisensi SIL Open Font License (`fonts/OFL.txt`)
