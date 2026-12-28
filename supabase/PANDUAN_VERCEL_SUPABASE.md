# Panduan Deploy CBT-AI ke Vercel + Database Supabase

Proyek ini adalah aplikasi web **statis (HTML, CSS, Vanilla JS)** yang di-host di **Vercel** dan dihubungkan ke **Supabase (PostgreSQL)** menggunakan REST client bawaan di [js/supabase-client.js](../js/supabase-client.js). Vercel menjalankan skrip kecil untuk memasukkan konfigurasi publik Supabase dari Environment Variables saat build.

## Langkah 1 · Siapkan Database di Supabase
1. Buat akun / login di https://supabase.com lalu klik **New Project**.
2. Buka menu **SQL Editor** → **New query**.
3. Salin seluruh isi [schema.sql](./schema.sql), tempel ke SQL Editor, lalu klik **Run**. Jika database sudah pernah dibuat, jalankan lagi versi terbaru untuk memperbarui kolom, bucket Storage bukti pembayaran, dan hak akses API.
4. Buat query baru, salin seluruh isi [seed.sql](./seed.sql), lalu klik **Run** untuk mengisi akun demo, contoh bank soal, ruang ujian, pembayaran, dan nilai awal.

## Langkah 2 · Ambil Project URL & Anon Key
1. Di Dashboard Supabase, buka **Project Settings** → **API** (atau **Connect** → **API Keys**).
2. Salin dua nilai ini:
   - **Project URL** (contoh: `https://xxxxxx.supabase.co`)
   - **anon public key** (kunci publik untuk browser)
3. **JANGAN PERNAH** memakai `service_role` key di kode frontend!

## Langkah 3 · Hubungkan ke Aplikasi Web
Pilih salah satu cara berikut:
- **Cara A (Environment Variables Vercel):**
  1. Buka project di Vercel → **Settings** → **Environment Variables**.
  2. Tambahkan `SUPABASE_URL` dengan nilai Project URL dan `SUPABASE_ANON_KEY` dengan nilai anon public key.
  3. Pilih environment yang digunakan (**Production**, **Preview**, dan/atau **Development**), lalu simpan.
  4. Jalankan **Redeploy** atau buat deployment baru. [vercel.json](../vercel.json) akan menjalankan [scripts/generate-supabase-config.js](../scripts/generate-supabase-config.js) saat build.
- **Cara B (Konfigurasi langsung di browser):** Biarkan environment kosong, lalu di web login sebagai **Dosen / Admin / Pengawas** → buka **Database & Cloud** → isi **Project URL** dan **Anon Key** pada kartu **Supabase Database** → klik **Simpan Config**. Setelah konfigurasi aktif, aplikasi otomatis memuat data cloud saat dibuka dan mengirim perubahan yang tersimpan ke Supabase. Jika tabel cloud masih kosong, data lokal awal akan dikirim terlebih dahulu. Tombol **Sinkronisasi Sekarang** dan **Muat dari Supabase** tetap tersedia untuk tindakan manual.
- Upload foto bukti pembayaran menggunakan bucket Storage `bukti-pembayaran`. Jalankan ulang [schema.sql](./schema.sql) agar bucket dan policy upload/lihat tersedia; format yang diterima JPG, PNG, dan WebP dengan batas 5 MB.

Perubahan otomatis memakai jeda singkat agar beberapa penyimpanan berurutan dikirim sebagai satu sinkronisasi. Status terakhir dan kegagalan koneksi ditampilkan di bagian **Database & Cloud**; sinkronisasi otomatis memerlukan koneksi internet dan hak akses Supabase yang benar.

## Langkah 4 · Hosting di Vercel
1. Upload folder proyek ini ke GitHub (atau drag & drop / deploy lewat Vercel CLI).
2. Import repository ke https://vercel.com → pilih **Framework Preset = Other** dan root directory folder proyek ini. Build command dan output directory sudah diatur di [vercel.json](../vercel.json).
3. Klik **Deploy**. Jika Environment Variables baru saja diubah, buat **Redeploy** agar konfigurasi baru masuk ke deployment.

## Catatan Keamanan
- `SUPABASE_ANON_KEY` adalah kunci publik: skrip build memasukkannya ke JavaScript yang dapat dilihat pengunjung. Jangan pernah memasukkan `service_role` key atau secret key ke Environment Variables yang dipakai oleh build frontend.
- File `schema.sql` memakai policy RLS terbuka (`using (true)`) agar cocok untuk **demo/tugas akademik** tanpa backend tambahan.
- Bucket bukti pembayaran juga dapat diakses oleh anon dan bersifat publik agar aplikasi statis dapat mengunggah serta menampilkan bukti. Gunakan hanya bukti simulasi; jangan unggah bukti transaksi atau data keuangan sungguhan.
- Jika koneksi menampilkan `permission denied for table ...`, jalankan ulang [schema.sql](./schema.sql) di SQL Editor Supabase agar grant untuk role API diterapkan.
- Bila aplikasi dipakai untuk ujian sungguhan di luar demo tugas, aktifkan **Supabase Auth**, hash password/PIN dosen/admin/pengawas, dan batasi policy RLS per peran/pengguna.
- Jika Anda butuh fitur **Saran Nilai Esai AI** saat di Vercel, API key AI (`GEMINI_API_KEY` / `OPENAI_API_KEY`) tetap harus disimpan di **Vercel Serverless Function** (bukan di frontend).
