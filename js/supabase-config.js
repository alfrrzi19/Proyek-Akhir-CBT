/**
 * Konfigurasi Supabase untuk CBT-AI (Hosting Vercel / Lokal)
 *
 * Cara mengisi:
 * 1. Buka Dashboard Supabase -> Project Settings -> API
 * 2. Salin "Project URL" ke SUPABASE_URL
 * 3. Salin "anon" (public) key ke SUPABASE_ANON_KEY
 *
 * PENTING: JANGAN PERNAH menaruh "service_role" key di file frontend ini!
 * Alternatif: biarkan kosong lalu isi langsung lewat menu Database & Cloud di aplikasi.
 */
window.CBT_SUPABASE_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",
  AUTO_PULL_ON_LOAD: false,
  AUTO_PUSH_PROCTOR: true,
};
