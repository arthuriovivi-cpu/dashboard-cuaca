# Kapan Hujan

Dashboard cuaca yang menjawab satu pertanyaan: jam berapa hujan turun hari ini dan enam hari ke depan? Bisa dipakai untuk kota mana pun.

![Prakiraan Surabaya: kalimat jam hujan di atas, grafik per jam dan hari-hari berikutnya di bawah](docs/desktop.png)

Dibuat dengan HTML, CSS, dan JavaScript murni, tanpa framework dan tanpa dependensi.

## Fitur

- **Jawaban berupa kalimat**, misalnya "Hujan diperkirakan turun pukul 13.00 sampai 23.00", dihitung dari data per jam.
- **Tujuh hari di satu sumbu waktu.** Lebar halaman selalu berarti 24 jam, jadi pola seperti "hujannya selalu sore" terlihat dari atas ke bawah. Bagian gelap di kiri dan kanan adalah malam hari.
- **Rincian tiap jam**: suhu, suhu terasa, hujan, peluang, dan angin. Geser dengan mouse, jari, atau tombol panah.
- **Cari dan simpan kota.** Kota tersimpan langsung menampilkan jam hujannya hari ini.
- **Alamat bisa dibagikan**, dan tombol kembali browser berfungsi.
- **Tetap berguna saat gagal memuat**: data terakhir ditampilkan lengkap dengan jam pengambilannya.
- Mode gelap, tampilan HP, dan pembaca layar.

<img src="docs/hp.png" alt="Tampilan di HP" width="300">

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
| `js/app.js` | Menyambungkan semuanya: kota aktif, kota tersimpan, alamat, pesan gagal |
| `js/api.js` | Permintaan ke Open-Meteo, batas waktu, cache |
| `js/forecast.js` | Mengubah jawaban API menjadi hari dan jam |
| `js/rain.js` | Mengelompokkan jam hujan dan menyusun kalimatnya |
| `js/days.js` | Baris hari, grafik, dan penunjuk jam |
| `js/curve.js` | Garis suhu yang halus tanpa melampaui nilai aslinya |
| `js/search.js` | Kotak cari dengan saran |
| `test/` | Tes logika, termasuk satu jawaban asli dari API |

## Catatan teknis

- **Hujan digeser satu jam.** Open-Meteo menjumlahkan hujan dari satu jam sebelumnya, jadi angka di baris 15.00 adalah hujan pukul 14.00 sampai 15.00. Tanpa pergeseran ini semua jam di kalimatnya terlambat satu jam.
- **"Sekarang" memakai jam asli di kota itu**, bukan jam saat data diambil. Data yang tersimpan sebelum tengah malam tidak salah menyebut hari ini.
- **Hemat permintaan.** Pencarian menunggu jeda ketikan dan membatalkan permintaan lama, prakiraan disimpan 15 menit, dan semua kota tersimpan cukup dengan satu permintaan.
- **Biru hanya untuk hujan.** Tidak ada warna lain yang mencolok, jadi hari basah langsung menonjol.

## Batasan

- Ini prakiraan model, bukan peringatan dini. Untuk cuaca ekstrem di Indonesia, ikuti [BMKG](https://www.bmkg.go.id/).
- Makin jauh harinya, makin kasar jamnya. Pada contoh data Surabaya, mulai hari keempat nilai hujannya sama untuk tiap tiga jam.
- Open-Meteo gratis untuk pemakaian non-komersial dan membatasi jumlah permintaan per hari.

## Sumber

- Data cuaca: [Open-Meteo.com](https://open-meteo.com/), lisensi [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.id)
- Nama tempat: [GeoNames](https://www.geonames.org/)
- Font: [Georama](https://github.com/productiontype/georama), lisensi SIL Open Font License (`fonts/OFL.txt`)
