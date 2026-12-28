-- ============================================================================
-- CBT-AI · Data Awal (Seed) untuk Supabase
-- Jalankan SETELAH supabase/schema.sql di SQL Editor Supabase.
-- Aman dijalankan ulang (ON CONFLICT DO NOTHING).
-- ============================================================================

-- 1. Akun Dosen (PIN fiktif untuk demo)
insert into public.akun_dosen (id_dosen, nama, pin) values
  ('D01', 'Bu Rina', '4821'),
  ('D02', 'Pak Hadi', '7390')
on conflict (id_dosen) do nothing;

-- 2. Akun Admin Keuangan (PIN fiktif untuk demo)
insert into public.akun_admin (id_admin, nama, pin) values
  ('A01', 'Admin Keuangan', '2468')
on conflict (id_admin) do nothing;

-- 3. Akun Pengawas Ujian (PIN fiktif untuk demo)
insert into public.akun_pengawas (id_pengawas, nama, pin) values
  ('P01', 'Pengawas Ruang', '1357')
on conflict (id_pengawas) do nothing;

-- 4. Bank Soal Contoh (PG & ESAI)
insert into public.bank_soal (
  id_soal, id_dosen, jenis, pertanyaan, opsi_a, opsi_b, opsi_c, opsi_d, kunci, bobot, kunci_esai
) values
  (1, 'D01', 'PG', 'Fungsi untuk membaca input?', 'print()', 'input()', 'len()', 'int()', 'B', 10, ''),
  (2, 'D01', 'ESAI', 'Jelaskan perbedaan for dan while!', '', '', '', '', '', 20, 'for dipakai saat jumlah perulangan diketahui; while dipakai saat bergantung pada kondisi'),
  (3, 'D01', 'PG', 'Operator untuk sisa hasil bagi (modulo) di Python adalah...', '/', '//', '%', '**', 'C', 10, ''),
  (4, 'D01', 'PG', 'Tipe data yang bernilai True atau False disebut...', 'int', 'str', 'bool', 'float', 'C', 10, ''),
  (5, 'D01', 'PG', 'Manakah penulisan nama variabel snake_case yang benar?', 'namaLengkap', 'nama_lengkap', 'Nama-Lengkap', '1nama', 'B', 10, ''),
  (6, 'D01', 'PG', 'Fungsi bawaan Python untuk menghitung panjang list adalah...', 'size()', 'count()', 'len()', 'length()', 'C', 10, ''),
  (7, 'D01', 'PG', 'Perintah untuk menghentikan perulangan lebih awal adalah...', 'continue', 'break', 'pass', 'return', 'B', 10, ''),
  (8, 'D01', 'PG', 'Struktur percabangan setelah if apabila ada kondisi lain adalah...', 'else if', 'elseif', 'elif', 'otherwise', 'C', 10, ''),
  (9, 'D01', 'PG', 'Indeks elemen pertama pada list Python bernilai...', '0', '1', '-1', 'None', 'A', 10, ''),
  (10, 'D01', 'PG', 'Kata kunci untuk mendefinisikan fungsi di Python adalah...', 'func', 'function', 'def', 'define', 'C', 10, ''),
  (11, 'D01', 'ESAI', 'Sebutkan dan jelaskan tiga struktur kontrol dasar dalam pemrograman!', '', '', '', '', '', 15, 'Sekuensial (berurutan), seleksi/percabangan (if/elif/else), dan iterasi/perulangan (for/while)'),
  (12, 'D01', 'ESAI', 'Mengapa validasi input penting sebelum memproses data dengan int()?', '', '', '', '', '', 15, 'Mencegah error/crash (ValueError) bila input bukan angka'),
  (13, 'D02', 'PG', 'Struktur data Python yang menyimpan pasangan kunci-nilai adalah...', 'list', 'tuple', 'dictionary', 'set', 'C', 25, ''),
  (14, 'D02', 'PG', 'Blok kode untuk menangani error agar program tidak berhenti adalah...', 'if-else', 'try-except', 'for-in', 'def-return', 'B', 25, ''),
  (15, 'D02', 'ESAI', 'Jelaskan mengapa membaca CSV harus memakai modul csv dibanding split(",")!', '', '', '', '', '', 50, 'Karena nilai sel dapat mengandung koma, tanda kutip, atau baris baru di dalam tanda kutip')
on conflict (id_soal) do nothing;

-- 5. Ruang / Token Ujian Contoh
insert into public.ujian (
  token, id_dosen, nama_ujian, status, durasi_menit, max_pelanggaran, acak_soal, acak_opsi
) values
  ('DPUTS01', 'D01', 'UTS Dasar Pemrograman', 'AKTIF', 25, 3, '1', '1'),
  ('DPKUIZ2', 'D02', 'Kuis Logika & Algoritma', 'AKTIF', 15, 3, '1', '1')
on conflict (token) do nothing;

-- 6. Data Pembayaran Contoh (Simulasi)
insert into public.pembayaran (nim, nama, nominal, kode_bukti, status, waktu_konfirmasi) values
  ('6725301045', 'Ani Puspita', 50000, 'TRX-0001', 'LUNAS', '2026-12-01 10:00:00'),
  ('6725301050', 'Dimas', 50000, '', 'BELUM', ''),
  ('6725301055', 'Siti Rahma', 50000, 'TRX-0002', 'MENUNGGU', '2026-12-10 14:20:00'),
  ('6725301060', 'Budi Santoso', 50000, 'TRX-ERR1', 'DITOLAK', '2026-12-09 09:15:00'),
  ('6725301065', 'Citra Lestari', 50000, 'TRX-0003', 'LUNAS', '2026-12-11 08:45:00')
on conflict (nim) do nothing;

-- 7. Jawaban Esai Contoh
insert into public.jawaban_esai (token, nim, id_soal, jawaban, skor, catatan) values
  ('DPUTS01', '6725301045', 2, 'For dipakai bila jumlah perulangan diketahui...', '', '')
on conflict (token, nim, id_soal) do nothing;

-- 8. Rekap Nilai Contoh
insert into public.rekap_nilai (
  token, nim, nama, poin_pg, poin_esai, total_bobot, nilai_akhir, predikat, status_nilai, waktu_selesai
) values
  ('DPUTS01', '6725301045', 'Ani Puspita', '10', '', '30', '', '', 'MENUNGGU KOREKSI', '2026-12-08 09:30:00')
on conflict (token, nim) do nothing;
