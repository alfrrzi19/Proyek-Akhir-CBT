-- ============================================================================
-- CBT-AI · Skema Database PostgreSQL untuk Supabase
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> Run
-- ============================================================================

-- 1. Akun Dosen
create table if not exists public.akun_dosen (
  id_dosen text primary key,
  nama text not null,
  pin text not null,
  created_at timestamptz not null default now()
);

-- 2. Akun Admin Keuangan
create table if not exists public.akun_admin (
  id_admin text primary key,
  nama text not null,
  pin text not null,
  created_at timestamptz not null default now()
);

-- 3. Akun Pengawas Ujian
create table if not exists public.akun_pengawas (
  id_pengawas text primary key,
  nama text not null,
  pin text not null,
  created_at timestamptz not null default now()
);

-- 4. Bank Soal (PG & ESAI)
create table if not exists public.bank_soal (
  id_soal integer primary key,
  id_dosen text not null references public.akun_dosen(id_dosen) on update cascade on delete cascade,
  jenis text not null check (jenis in ('PG', 'ESAI')),
  pertanyaan text not null,
  opsi_a text not null default '',
  opsi_b text not null default '',
  opsi_c text not null default '',
  opsi_d text not null default '',
  kunci text not null default '',
  bobot integer not null check (bobot between 1 and 100),
  kunci_esai text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_bank_soal_dosen on public.bank_soal(id_dosen);

-- 5. Ruang / Token Ujian
create table if not exists public.ujian (
  token text primary key,
  id_dosen text not null references public.akun_dosen(id_dosen) on update cascade on delete cascade,
  nama_ujian text not null,
  status text not null default 'AKTIF' check (status in ('AKTIF', 'NONAKTIF')),
  durasi_menit integer not null default 20 check (durasi_menit between 1 and 300),
  max_pelanggaran integer not null default 3 check (max_pelanggaran between 1 and 20),
  acak_soal text not null default '1' check (acak_soal in ('0', '1')),
  acak_opsi text not null default '1' check (acak_opsi in ('0', '1')),
  jadwal_sesi jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ujian add column if not exists jadwal_sesi jsonb not null default '[]'::jsonb;
create index if not exists idx_ujian_dosen on public.ujian(id_dosen);

-- 6. Pembayaran Peserta (Simulasi)
create table if not exists public.pembayaran (
  nim text primary key,
  nama text not null,
  kelas text not null default '',
  prodi text not null default '',
  nominal integer not null default 0,
  kode_bukti text not null default '',
  bukti_pembayaran text not null default '',
  status text not null default 'BELUM' check (status in ('BELUM', 'MENUNGGU', 'LUNAS', 'DITOLAK')),
  waktu_konfirmasi text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.pembayaran add column if not exists kelas text not null default '';
alter table public.pembayaran add column if not exists prodi text not null default '';
alter table public.pembayaran add column if not exists bukti_pembayaran text not null default '';
create index if not exists idx_pembayaran_status on public.pembayaran(status);

-- 6a. Bucket publik untuk bukti pembayaran demo; jangan simpan bukti transaksi asli.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'bukti-pembayaran',
  'bukti-pembayaran',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cbt_demo_payment_proof_access" on storage.objects;
create policy "cbt_demo_payment_proof_access"
on storage.objects for all to anon, authenticated
using (bucket_id = 'bukti-pembayaran')
with check (bucket_id = 'bukti-pembayaran');

-- 7. Jawaban Esai
create table if not exists public.jawaban_esai (
  token text not null,
  nim text not null,
  id_soal integer not null,
  jawaban text not null default '',
  skor text not null default '',
  catatan text not null default '',
  updated_at timestamptz not null default now(),
  primary key (token, nim, id_soal)
);
create index if not exists idx_jawaban_esai_token on public.jawaban_esai(token);

-- 8. Rekap Nilai
create table if not exists public.rekap_nilai (
  token text not null,
  nim text not null,
  nama text not null default '',
  poin_pg text not null default '',
  poin_esai text not null default '',
  total_bobot text not null default '',
  nilai_akhir text not null default '',
  predikat text not null default '',
  status_nilai text not null default 'MENUNGGU KOREKSI',
  waktu_selesai text not null default '',
  updated_at timestamptz not null default now(),
  primary key (token, nim)
);
create index if not exists idx_rekap_nilai_nim on public.rekap_nilai(nim);

-- 9. Sesi Ujian Real-Time (Pantauan Pengawas)
create table if not exists public.sesi_ujian (
  token text not null,
  nim text not null,
  nama text not null default '',
  status text not null default 'MENGERJAKAN',
  terjawab text not null default '0',
  total_soal text not null default '0',
  sisa_detik text not null default '0',
  pelanggaran text not null default '0',
  max_pelanggaran text not null default '3',
  waktu_mulai text not null default '',
  waktu_update text not null default '',
  primary key (token, nim)
);

-- 10. Log Pelanggaran Ujian Real-Time
create table if not exists public.log_pelanggaran (
  id_log text primary key,
  waktu text not null default '',
  token text not null,
  nim text not null,
  nama text not null default '',
  jenis text not null default '',
  pelanggaran_ke text not null default '1',
  batas text not null default '3',
  tindakan text not null default 'PERINGATAN',
  created_at timestamptz not null default now()
);
create index if not exists idx_log_pelanggaran_token on public.log_pelanggaran(token);

-- 11. Detail Jawaban PG (Analisis Soal Paling Sering Salah)
create table if not exists public.detail_jawaban_pg (
  token text not null,
  nim text not null,
  id_soal integer not null,
  jawaban text not null default '',
  kunci text not null default '',
  benar text not null default '0',
  primary key (token, nim, id_soal)
);
create index if not exists idx_detail_pg_token on public.detail_jawaban_pg(token);

-- 12. Snapshot Backup Cloud (Opsional)
create table if not exists public.cbt_snapshots (
  id bigint generated always as identity primary key,
  label text not null default 'manual',
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- CATATAN PENTING:
-- Policy di bawah ini mengizinkan akses anon penuh agar aplikasi demo/tugas
-- berbasis HTML+JS statis (tanpa Supabase Auth) langsung berjalan di Vercel.
-- Untuk penggunaan PRODUKSI nyata:
--   1. Aktifkan Supabase Auth & simpan password/PIN ter-hash (jangan plaintext).
--   2. Ganti policy "using (true)" dengan pemeriksaan auth.uid() / role JWT.
-- ============================================================================

alter table public.akun_dosen enable row level security;
alter table public.akun_admin enable row level security;
alter table public.akun_pengawas enable row level security;
alter table public.bank_soal enable row level security;
alter table public.ujian enable row level security;
alter table public.pembayaran enable row level security;
alter table public.jawaban_esai enable row level security;
alter table public.rekap_nilai enable row level security;
alter table public.sesi_ujian enable row level security;
alter table public.log_pelanggaran enable row level security;
alter table public.detail_jawaban_pg enable row level security;
alter table public.cbt_snapshots enable row level security;

do $$
declare
  tbl text;
  tbls text[] := array[
    'akun_dosen', 'akun_admin', 'akun_pengawas', 'bank_soal', 'ujian',
    'pembayaran', 'jawaban_esai', 'rekap_nilai', 'sesi_ujian',
    'log_pelanggaran', 'detail_jawaban_pg', 'cbt_snapshots'
  ];
begin
  foreach tbl in array tbls loop
    execute format('drop policy if exists "cbt_demo_all_%s" on public.%I', tbl, tbl);
    execute format(
      'create policy "cbt_demo_all_%s" on public.%I for all to anon, authenticated using (true) with check (true)',
      tbl, tbl
    );
  end loop;
end $$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on
  public.akun_dosen,
  public.akun_admin,
  public.akun_pengawas,
  public.bank_soal,
  public.ujian,
  public.pembayaran,
  public.jawaban_esai,
  public.rekap_nilai,
  public.sesi_ujian,
  public.log_pelanggaran,
  public.detail_jawaban_pg,
  public.cbt_snapshots
to anon, authenticated;

-- ============================================================================
-- REALTIME (Agar Pengawas & Admin bisa memantau lintas perangkat secara langsung)
-- ============================================================================
do $$
declare
  tbl text;
  rt_tbls text[] := array['sesi_ujian', 'log_pelanggaran', 'pembayaran', 'rekap_nilai'];
begin
  foreach tbl in array rt_tbls loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = tbl
    ) then
      execute format('alter publication supabase_realtime add table public.%I', tbl);
    end if;
  end loop;
end $$;
