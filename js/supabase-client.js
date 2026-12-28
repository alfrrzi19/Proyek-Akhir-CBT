/**
 * Client Supabase REST Ringan (Zero-Dependency, 100% Kompatibel Vercel Static)
 * Berkomunikasi langsung dengan Supabase PostgREST (/rest/v1/*) menggunakan fetch().
 */
(function (global) {
  const SUPABASE_STORAGE_KEY = "cbt_ai_supabase_cfg_v1";

  function loadStoredConfig() {
    try {
      const raw = localStorage.getItem(SUPABASE_STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Abaikan storage rusak
    }
    return {};
  }

  function getConfig() {
    const fileCfg = global.CBT_SUPABASE_CONFIG || {};
    const stored = loadStoredConfig();
    const url = String(stored.url || fileCfg.SUPABASE_URL || "").trim().replace(/\/+$/, "");
    const anonKey = String(stored.anonKey || fileCfg.SUPABASE_ANON_KEY || "").trim();
    return {
      url,
      anonKey,
      autoPullOnLoad: Boolean(stored.autoPullOnLoad ?? fileCfg.AUTO_PULL_ON_LOAD),
      autoPushProctor: stored.autoPushProctor !== undefined
        ? Boolean(stored.autoPushProctor)
        : fileCfg.AUTO_PUSH_PROCTOR !== false,
    };
  }

  function saveConfig({ url, anonKey, autoPullOnLoad = true, autoPushProctor = true }) {
    const clean = {
      url: String(url || "").trim().replace(/\/+$/, ""),
      anonKey: String(anonKey || "").trim(),
      autoPullOnLoad: Boolean(autoPullOnLoad),
      autoPushProctor: Boolean(autoPushProctor),
    };
    localStorage.setItem(SUPABASE_STORAGE_KEY, JSON.stringify(clean));
    return clean;
  }

  function clearConfig() {
    localStorage.removeItem(SUPABASE_STORAGE_KEY);
  }

  function isConfigured() {
    const cfg = getConfig();
    return Boolean(cfg.url && cfg.anonKey && /^https?:\/\//i.test(cfg.url));
  }

  async function sbFetch(path, options = {}) {
    const cfg = getConfig();
    if (!cfg.url || !cfg.anonKey) {
      throw new Error("Supabase URL atau Anon Key belum diisi.");
    }
    const headers = {
      apikey: cfg.anonKey,
      Authorization: `Bearer ${cfg.anonKey}`,
      "Content-Type": "application/json",
      ...(options.headers || {}),
    };
    const resp = await fetch(`${cfg.url}/rest/v1/${path}`, {
      ...options,
      headers,
    });
    const text = await resp.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    if (!resp.ok) {
      const msg = json?.message || json?.error || json?.hint || `HTTP ${resp.status}`;
      throw new Error(msg);
    }
    return json;
  }

  async function upsertRows(table, rows, onConflict) {
    if (!Array.isArray(rows) || rows.length === 0) return [];
    const qs = onConflict ? `?on_conflict=${encodeURIComponent(onConflict)}` : "";
    return sbFetch(`${table}${qs}`, {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(rows),
    });
  }

  async function testConnection() {
    await sbFetch("ujian?select=token&limit=1", { method: "GET" });
    return { ok: true, message: "Koneksi ke Supabase berhasil!" };
  }

  async function uploadPaymentProof(nim, file) {
    const cleanNim = String(nim || "").trim();
    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!isConfigured()) throw new Error("Supabase belum dikonfigurasi untuk menyimpan bukti pembayaran.");
    if (!/^\d{10}$/.test(cleanNim)) throw new Error("NIM peserta tidak valid.");
    if (!file || !allowedTypes.includes(file.type)) throw new Error("Pilih gambar JPG, PNG, atau WebP.");
    if (file.size === 0) throw new Error("File gambar kosong.");
    if (file.size > 5 * 1024 * 1024) throw new Error("Ukuran gambar maksimal 5 MB.");

    const cfg = getConfig();
    const objectPath = `${encodeURIComponent(cleanNim)}/bukti`;
    const response = await fetch(`${cfg.url}/storage/v1/object/bukti-pembayaran/${objectPath}`, {
      method: "POST",
      headers: {
        apikey: cfg.anonKey,
        Authorization: `Bearer ${cfg.anonKey}`,
        "Content-Type": file.type,
        "x-upsert": "true",
      },
      body: file,
    });
    const text = await response.text();
    let result = null;
    try {
      result = text ? JSON.parse(text) : null;
    } catch {
      result = null;
    }
    if (!response.ok) {
      throw new Error(result?.message || result?.error || `HTTP ${response.status}`);
    }
    return `${cfg.url}/storage/v1/object/public/bukti-pembayaran/${objectPath}`;
  }

  function stateToRows(state) {
    const pembayaranList = Array.isArray(state.pembayaran)
      ? state.pembayaran
      : Object.values(state.pembayaran || {});
    return {
      akun_dosen: (state.akun_dosen || []).map((d) => ({
        id_dosen: String(d.id_dosen || "").trim().toUpperCase(),
        nama: String(d.nama || "").trim(),
        pin: String(d.pin || "").trim(),
      })),
      akun_admin: (state.akun_admin || []).map((a) => ({
        id_admin: String(a.id_admin || "").trim().toUpperCase(),
        nama: String(a.nama || "").trim(),
        pin: String(a.pin || "").trim(),
      })),
      akun_pengawas: (state.akun_pengawas || []).map((p) => ({
        id_pengawas: String(p.id_pengawas || "").trim().toUpperCase(),
        nama: String(p.nama || "").trim(),
        pin: String(p.pin || "").trim(),
      })),
      bank_soal: (state.bank_soal || []).map((s) => ({
        id_soal: Number(s.id_soal),
        id_dosen: String(s.id_dosen || "").trim().toUpperCase(),
        jenis: String(s.jenis || "PG").trim().toUpperCase(),
        pertanyaan: String(s.pertanyaan || ""),
        opsi_a: s.jenis === "PG" ? String(s.opsi?.A || "") : "",
        opsi_b: s.jenis === "PG" ? String(s.opsi?.B || "") : "",
        opsi_c: s.jenis === "PG" ? String(s.opsi?.C || "") : "",
        opsi_d: s.jenis === "PG" ? String(s.opsi?.D || "") : "",
        kunci: s.jenis === "PG" ? String(s.kunci || "").trim().toUpperCase() : "",
        bobot: Number(s.bobot) || 10,
        kunci_esai: s.jenis === "ESAI" ? String(s.kunci_esai || "") : "",
      })),
      ujian: (state.ujian || []).map((u) => ({
        token: String(u.token || "").trim().toUpperCase(),
        id_dosen: String(u.id_dosen || "").trim().toUpperCase(),
        nama_ujian: String(u.nama_ujian || "").trim(),
        status: String(u.status || "AKTIF").trim().toUpperCase(),
        durasi_menit: Number(u.durasi_menit) > 0 ? Number(u.durasi_menit) : 20,
        max_pelanggaran: Number(u.max_pelanggaran) >= 1 ? Number(u.max_pelanggaran) : 3,
        acak_soal: u.acak_soal === false || String(u.acak_soal) === "0" ? "0" : "1",
        acak_opsi: u.acak_opsi === false || String(u.acak_opsi) === "0" ? "0" : "1",
        jadwal_sesi: Array.isArray(u.jadwal_sesi) ? u.jadwal_sesi.slice(0, 3) : [],
      })),
      pembayaran: pembayaranList.map((b) => ({
        nim: String(b.nim || "").trim(),
        nama: String(b.nama || "").trim(),
        kelas: String(b.kelas || "").trim(),
        prodi: String(b.prodi || "").trim(),
        nominal: Number(b.nominal) || 0,
        kode_bukti: String(b.kode_bukti || "").trim(),
        bukti_pembayaran: String(b.bukti_pembayaran || "").trim(),
        status: String(b.status || "BELUM").trim().toUpperCase(),
        waktu_konfirmasi: String(b.waktu_konfirmasi || "").trim(),
      })),
      jawaban_esai: (state.jawaban_esai || []).map((e) => ({
        token: String(e.token || "").trim().toUpperCase(),
        nim: String(e.nim || "").trim(),
        id_soal: Number(e.id_soal),
        jawaban: String(e.jawaban || ""),
        skor: String(e.skor ?? ""),
        catatan: String(e.catatan || ""),
      })),
      rekap_nilai: (state.rekap_nilai || []).map((r) => ({
        token: String(r.token || "").trim().toUpperCase(),
        nim: String(r.nim || "").trim(),
        nama: String(r.nama || ""),
        poin_pg: String(r.poin_pg ?? ""),
        poin_esai: String(r.poin_esai ?? ""),
        total_bobot: String(r.total_bobot ?? ""),
        nilai_akhir: String(r.nilai_akhir ?? ""),
        predikat: String(r.predikat || ""),
        status_nilai: String(r.status_nilai || "MENUNGGU KOREKSI").trim().toUpperCase(),
        waktu_selesai: String(r.waktu_selesai || ""),
      })),
      sesi_ujian: (state.sesi_ujian || []).map((s) => ({
        token: String(s.token || "").trim().toUpperCase(),
        nim: String(s.nim || "").trim(),
        nama: String(s.nama || ""),
        status: String(s.status || "MENGERJAKAN"),
        terjawab: String(s.terjawab ?? "0"),
        total_soal: String(s.total_soal ?? "0"),
        sisa_detik: String(s.sisa_detik ?? "0"),
        pelanggaran: String(s.pelanggaran ?? "0"),
        max_pelanggaran: String(s.max_pelanggaran ?? "3"),
        waktu_mulai: String(s.waktu_mulai || ""),
        waktu_update: String(s.waktu_update || ""),
      })),
      log_pelanggaran: (state.log_pelanggaran || []).map((l) => ({
        id_log: String(l.id_log || `V-${Date.now()}`),
        waktu: String(l.waktu || ""),
        token: String(l.token || "").trim().toUpperCase(),
        nim: String(l.nim || "").trim(),
        nama: String(l.nama || ""),
        jenis: String(l.jenis || ""),
        pelanggaran_ke: String(l.pelanggaran_ke ?? "1"),
        batas: String(l.batas ?? "3"),
        tindakan: String(l.tindakan || "PERINGATAN"),
      })),
      detail_jawaban_pg: (state.detail_jawaban_pg || []).map((d) => ({
        token: String(d.token || "").trim().toUpperCase(),
        nim: String(d.nim || "").trim(),
        id_soal: Number(d.id_soal),
        jawaban: String(d.jawaban || ""),
        kunci: String(d.kunci || ""),
        benar: String(d.benar ?? "0"),
      })),
    };
  }

  async function pushAllState(state) {
    const rows = stateToRows(state);
    // Urutan penting agar foreign key akun_dosen terpenuhi dulu
    await upsertRows("akun_dosen", rows.akun_dosen, "id_dosen");
    await upsertRows("akun_admin", rows.akun_admin, "id_admin");
    await upsertRows("akun_pengawas", rows.akun_pengawas, "id_pengawas");
    await upsertRows("bank_soal", rows.bank_soal, "id_soal");
    await upsertRows("ujian", rows.ujian, "token");
    await upsertRows("pembayaran", rows.pembayaran, "nim");
    await upsertRows("jawaban_esai", rows.jawaban_esai, "token,nim,id_soal");
    await upsertRows("rekap_nilai", rows.rekap_nilai, "token,nim");
    await upsertRows("sesi_ujian", rows.sesi_ujian, "token,nim");
    await upsertRows("log_pelanggaran", rows.log_pelanggaran, "id_log");
    await upsertRows("detail_jawaban_pg", rows.detail_jawaban_pg, "token,nim,id_soal");
    return {
      ok: true,
      message: `Tersinkronisasi ke Supabase (${rows.bank_soal.length} soal, ${rows.ujian.length} ruang, ${rows.pembayaran.length} peserta).`,
    };
  }

  async function deleteParticipant(nim) {
    const cleanNim = String(nim || "").trim();
    if (!cleanNim) throw new Error("NIM peserta tidak valid.");
    await sbFetch(`pembayaran?nim=eq.${encodeURIComponent(cleanNim)}`, {
      method: "DELETE",
      headers: { Prefer: "return=minimal" },
    });
  }

  async function pullAllState() {
    const [
      akun_dosen,
      akun_admin,
      akun_pengawas,
      bank_soal_raw,
      ujian,
      pembayaran_raw,
      jawaban_esai,
      rekap_nilai,
      sesi_ujian,
      log_pelanggaran,
      detail_jawaban_pg,
    ] = await Promise.all([
      sbFetch("akun_dosen?select=*&order=id_dosen.asc"),
      sbFetch("akun_admin?select=*&order=id_admin.asc"),
      sbFetch("akun_pengawas?select=*&order=id_pengawas.asc"),
      sbFetch("bank_soal?select=*&order=id_soal.asc"),
      sbFetch("ujian?select=*&order=token.asc"),
      sbFetch("pembayaran?select=*&order=nim.asc"),
      sbFetch("jawaban_esai?select=*"),
      sbFetch("rekap_nilai?select=*"),
      sbFetch("sesi_ujian?select=*&order=waktu_update.desc"),
      sbFetch("log_pelanggaran?select=*&order=created_at.desc&limit=500"),
      sbFetch("detail_jawaban_pg?select=*"),
    ]);

    const bank_soal = (bank_soal_raw || []).map((r) => {
      const jenis = String(r.jenis || "PG").toUpperCase();
      return {
        id_soal: Number(r.id_soal),
        id_dosen: String(r.id_dosen || "").toUpperCase(),
        jenis,
        pertanyaan: r.pertanyaan || "",
        opsi:
          jenis === "PG"
            ? { A: r.opsi_a || "", B: r.opsi_b || "", C: r.opsi_c || "", D: r.opsi_d || "" }
            : {},
        kunci: jenis === "PG" ? String(r.kunci || "").toUpperCase() : "",
        bobot: Number(r.bobot) || 10,
        kunci_esai: jenis === "ESAI" ? r.kunci_esai || "" : "",
      };
    });

    const pembayaran = {};
    for (const p of pembayaran_raw || []) {
      const nim = String(p.nim || "").trim();
      if (!nim) continue;
      pembayaran[nim] = {
        nim,
        nama: p.nama || "",
        kelas: p.kelas || "",
        prodi: p.prodi || "",
        nominal: String(p.nominal ?? "0"),
        kode_bukti: p.kode_bukti || "",
        bukti_pembayaran: p.bukti_pembayaran || "",
        status: String(p.status || "BELUM").toUpperCase(),
        waktu_konfirmasi: p.waktu_konfirmasi || "",
      };
    }

    return {
      ok: true,
      data: {
        akun_dosen: akun_dosen || [],
        akun_admin: akun_admin || [],
        akun_pengawas: akun_pengawas || [],
        bank_soal,
        ujian: ujian || [],
        pembayaran,
        jawaban_esai: (jawaban_esai || []).map((e) => ({ ...e, id_soal: Number(e.id_soal) })),
        rekap_nilai: rekap_nilai || [],
        sesi_ujian: sesi_ujian || [],
        log_pelanggaran: log_pelanggaran || [],
        detail_jawaban_pg: (detail_jawaban_pg || []).map((d) => ({ ...d, id_soal: String(d.id_soal) })),
      },
    };
  }

  async function pushProctorSession(rec) {
    if (!isConfigured() || !getConfig().autoPushProctor) return;
    await upsertRows("sesi_ujian", [rec], "token,nim");
  }

  async function pushViolation(entry) {
    if (!isConfigured() || !getConfig().autoPushProctor) return;
    await upsertRows("log_pelanggaran", [entry], "id_log");
  }

  async function pullProctorData() {
    if (!isConfigured()) return null;
    const [sesi_ujian, log_pelanggaran] = await Promise.all([
      sbFetch("sesi_ujian?select=*&order=waktu_update.desc"),
      sbFetch("log_pelanggaran?select=*&order=created_at.desc&limit=500"),
    ]);
    return { sesi_ujian: sesi_ujian || [], log_pelanggaran: log_pelanggaran || [] };
  }

  global.CBTSupabase = {
    getConfig,
    saveConfig,
    clearConfig,
    isConfigured,
    testConnection,
    uploadPaymentProof,
    pushAllState,
    deleteParticipant,
    pullAllState,
    pushProctorSession,
    pushViolation,
    pullProctorData,
  };
})(window);
