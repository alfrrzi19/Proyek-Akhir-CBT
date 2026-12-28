# CBT-AI Web — Proyek Akhir Dasar Pemrograman (GF625301)

Proyek Akhir Mata Kuliah **Dasar Pemrograman**, Program Studi Sistem Informasi, Fakultas Teknik dan Ilmu Komputer, **Universitas Pancasakti Tegal** (Tahun Akademik 2026/2027 · Dosen Pengampu: Didiek Trisatya, S.Kom., M.Kom).

## Deskripsi
Aplikasi web **CBT-AI (Computer Based Test)** berbasis **HTML, CSS, dan JavaScript murni (vanilla)** tanpa framework maupun server backend, mengusung antarmuka **glassmorphism hijau pastel** dengan tema terang/gelap dan penyimpanan data berformat CSV (dipersistenkan ke `localStorage` serta dilengkapi fitur Impor/Ekspor CSV).

## Fitur Utama
- **Pengelolaan Bank Soal (Lama + F1)**: CRUD soal Pilihan Ganda (`PG`, 4 opsi A–D + kunci) dan Esai (`ESAI`, tanpa opsi/kunci), bobot bilangan bulat `1–100`, serta pembuatan ID soal unik berbasis `ID terbesar + 1`.
- **F1 · Dosen Menyusun Soal Sendiri**:
  - Login akun dosen dengan batas maksimal 3 percobaan dan penguncian sementara 30 detik.
  - Isolasi soal berdasarkan `id_dosen` (dosen tidak dapat melihat, mengubah, atau menghapus soal milik dosen lain).
  - Pembuatan token ujian (6–10 karakter alfanumerik kapital unik) dan toggle status ujian `AKTIF` / `NONAKTIF`.
- **F2 · Dosen Memberi Nilai**:
  - Penilaian soal PG otomatis (`hitungPoinPg`) dan penyimpanan jawaban esai (`jawaban_esai.csv`).
  - Koreksi esai oleh dosen pemilik token secara **anonim** (nama dan NIM mahasiswa disembunyikan saat koreksi) dengan validasi skor `0..bobot`.
  - Perhitungan nilai akhir `(Poin PG + Poin Esai) ÷ Total Bobot × 100`, penentuan predikat (`Sangat Baik`, `Baik`, `Cukup`, `Perlu Perbaikan`), status `MENUNGGU KOREKSI` / `FINAL`, cetak/simpan PDF hasil nilai, dan statistik kelas khusus status `FINAL`.
- **F3 · Mahasiswa Mengerjakan Setelah Bayar**:
  - Pembayaran **simulasi** dengan kode bukti fiktif (tanpa rekening, kartu, atau PIN bank).
  - Gerbang pemeriksaan izin ujian `cekIzinUjian()` dilakukan **sebelum** token diminta, termasuk guard pada router agar tidak ada jalan pintas ke sesi ujian.
  - Portal Admin Keuangan berlogin untuk mendaftarkan peserta (NIM 10 digit) dan memverifikasi pembayaran menjadi `LUNAS` atau `DITOLAK`.
- **Fitur Pengembangan**: Dashboard & grafik SVG, timer ujian, grid navigasi soal, tandai ragu-ragu, autosave draft jawaban, CSV Studio (lihat tabel/teks mentah, unduh semua, impor dengan validasi header), log aktivitas, halaman Bantuan & K3, serta halaman Uji Skenario K2.

## Persyaratan Sistem
- Browser web modern (Google Chrome, Microsoft Edge, Mozilla Firefox, atau Safari). Tidak memerlukan server, framework, atau instalasi pustaka tambahan.

## Cara Menjalankan
1. Unduh atau buka folder proyek `Proyek Akhir CBT`.
2. Klik dua kali berkas `index.html` untuk membukanya langsung di browser (atau jalankan `npx serve .` bila ingin memakai static server lokal).
3. *(Opsional)* Untuk mode server web lokal dengan sinkronisasi CSV lintas perangkat, pemantauan Pengawas lintas perangkat, dan **saran nilai esai AI** (dengan API key aman di server):
   - Set environment variable `GEMINI_API_KEY` (atau `OPENAI_API_KEY`), atau simpan di berkas `.env` lokal pada folder proyek (jangan di-commit).
   - Jalankan `python cbt_ai.py --web`, lalu buka `http://127.0.0.1:8000`.
4. *(Opsional)* Untuk mode konsol Python sesuai buku panduan Bab 6, jalankan `python cbt_ai.py`.

## Struktur Berkas
```
├── index.html               # Halaman utama aplikasi web CBT-AI
├── css/
│   └── styles.css           # Design system glassmorphism hijau pastel & tema gelap
├── js/
│   ├── csv.js               # Parser/writer CSV RFC-4180, seed data, localStorage
│   ├── cbt-logic.js         # Logika bisnis F1-F3 (fungsi murni ber-JSDoc)
│   └── app.js               # Hash router, route guard, UI & micro-interaction
├── data/
│   ├── akun_dosen.csv       # Akun dosen fiktif
│   ├── akun_admin.csv       # Akun admin keuangan fiktif
│   ├── bank_soal.csv        # Bank soal contoh (PG & ESAI)
│   ├── ujian.csv            # Daftar token ujian dan jadwal sesi (maks. 3)
│   ├── pembayaran.csv       # Data pembayaran simulasi contoh
│   ├── jawaban_esai.csv     # Jawaban esai mahasiswa contoh
│   └── rekap_nilai.csv      # Rekap nilai mahasiswa contoh
├── assets/
│   ├── bg-kampus.jpg        # Latar gedung kampus
│   └── logo-upstegal.png    # Logo badge Universitas Pancasakti Tegal
├── cbt_ai.py                # Versi konsol Python (opsional)
└── README.md                # Dokumentasi proyek
```

## Akun Uji (Fiktif)
- **Dosen**:
  - `D01` / PIN `4821` (Bu Rina)
  - `D02` / PIN `7390` (Pak Hadi)
- **Admin Keuangan**:
  - `A01` / PIN `2468` (Admin Keuangan)
- **Pengawas Ujian**:
  - `P01` / PIN `1357` (Pengawas Ruang)
- **Mahasiswa**:
  - `6725301045` — Ani Puspita (status `LUNAS`, contoh `DPUTS01` berstatus `MENUNGGU KOREKSI`)
  - `6725301050` — Dimas (status `BELUM`)
  - `6725301055` — Siti Rahma (status `MENUNGGU`, kode bukti `TRX-0002`)
  - `6725301060` — Budi Santoso (status `DITOLAK`)
  - `6725301065` — Citra Lestari (status `LUNAS`, siap mengerjakan ujian)
- **Token Ujian Contoh**: `DPUTS01` (Bu Rina · AKTIF), `DPKUIZ2` (Pak Hadi · AKTIF)

## Anggota Kelompok
- *(Nama Anggota 1 — NIM — Tanggung Jawab: F1 / Modul Dosen)*
- *(Nama Anggota 2 — NIM — Tanggung Jawab: F3 / Pembayaran, Admin, Sesi Ujian)*
- *(Nama Anggota 3 — NIM — Tanggung Jawab: F2 / Penilaian, Koreksi, Statistik & Uji)*

## Catatan Sumber & Etika Akademik
- Rancangan alur, struktur 6 berkas CSV, serta aturan fitur mengacu pada *Buku Panduan Mahasiswa Proyek Akhir Dasar Pemrograman (GF625301)*.
- Pengembangan struktur kode web, desain UI/UX glassmorphism hijau pastel, dan dokumentasi dibantu oleh asisten AI (Antigravity); seluruh alur dan logika fungsi di `js/cbt-logic.js`, `js/csv.js`, dan `js/app.js` telah dipelajari untuk keperluan presentasi dan demo kelompok.
