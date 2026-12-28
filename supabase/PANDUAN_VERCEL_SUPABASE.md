# Panduan Deploy CBT-AI ke Vercel + Database Supabase

Proyek ini adalah aplikasi web **statis (HTML, CSS, Vanilla JS)** sehingga bisa langsung di-host di **Vercel** tanpa proses build, lalu dihubungkan ke **Supabase (PostgreSQL)** menggunakan REST client bawaan di [js/supabase-client.js](../js/supabase-client.js).

## Langkah 1 · Siapkan Database di Supabase
1. Buat akun / login di https://supabase.com lalu klik **New Project**.
2. Buka menu **SQL Editor** → **New query**.
3. Salin seluruh isi [schema.sql](./schema.sql), tempel ke SQL Editor, lalu klik **Run**.
4. Buat query baru, salin seluruh isi [seed.sql](./seed.sql), lalu klik **Run** untuk mengisi akun demo, contoh bank soal, ruang ujian, pembayaran, dan nilai awal.

## Langkah 2 · Ambil Project URL & Anon Key
1. Di Dashboard Supabase, buka **Project Settings** → **API** (atau **Connect** → **API Keys**).
2. Salin dua nilai ini:
   - **Project URL** (contoh: `https://xxxxxx.supabase.co`)
   - **anon public key** (kunci publik untuk browser)
3. **JANGAN PERNAH** memakai `service_role` key di kode frontend!

## Langkah 3 · Hubungkan ke Aplikasi Web
Pilih salah satu cara berikut:
- **Cara A (Direkomendasikan untuk Vercel):** Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di [js/supabase-config.js](../js/supabase-config.js), lalu commit/upload ke repository yang terhubung ke Vercel.
- **Cara B (Langsung dari UI):** Setelah web dibuka, login sebagai **Dosen / Admin / Pengawas** → buka **Database & Cloud** → isi **Project URL** dan **Anon Key** pada kartu **Supabase Database** → klik **Simpan Config** → **Tes Koneksi** → **Kirim ke Supabase** / **Muat dari Supabase**.

## Langkah 4 · Hosting di Vercel
1. Upload folder proyek ini ke GitHub (atau drag & drop / deploy lewat Vercel CLI).
2. Import repository ke https://vercel.com → biarkan **Framework Preset = Other** dan **Build Command** kosong (sudah dilengkapi [vercel.json](../vercel.json)).
3. Klik **Deploy**.

## Catatan Keamanan
- File `schema.sql` memakai policy RLS terbuka (`using (true)`) agar cocok untuk **demo/tugas akademik** tanpa backend tambahan.
- Bila aplikasi dipakai untuk ujian sungguhan di luar demo tugas, aktifkan **Supabase Auth**, hash password/PIN dosen/admin/pengawas, dan batasi policy RLS per peran/pengguna.
- Jika Anda butuh fitur **Saran Nilai Esai AI** saat di Vercel, API key AI (`GEMINI_API_KEY` / `OPENAI_API_KEY`) tetap harus disimpan di **Vercel Serverless Function** (bukan di frontend).
