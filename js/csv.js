/**
 * Modul CSV & Persistensi CBT-AI (Vanilla JavaScript)
 * Menyediakan parser/writer CSV RFC-4180 (aman untuk koma, tanda kutip, dan baris baru)
 * serta persistensi ke localStorage + validasi header ketat saat impor.
 */
(function (global) {
  const STORAGE_KEY = "cbt_ai_pastel_state_v2";
  const LOG_KEY = "cbt_ai_activity_log_v2";
  const TEST_KEY = "cbt_ai_uat_results_v2";
  const DRAFT_KEY = "cbt_ai_exam_draft_v2";
  const CLOUD_KEY = "cbt_ai_cloud_config_v1";

  const EXPECTED_HEADERS = {
    akun_dosen: ["id_dosen", "nama", "pin"],
    akun_admin: ["id_admin", "nama", "pin"],
    akun_pengawas: ["id_pengawas", "nama", "pin"],
    bank_soal: [
      "id_soal",
      "id_dosen",
      "jenis",
      "pertanyaan",
      "opsi_a",
      "opsi_b",
      "opsi_c",
      "opsi_d",
      "kunci",
      "bobot",
      "kunci_esai",
    ],
    ujian: [
      "token",
      "id_dosen",
      "nama_ujian",
      "status",
      "durasi_menit",
      "max_pelanggaran",
      "acak_soal",
      "acak_opsi",
      "jadwal_sesi",
    ],
    pembayaran: ["nim", "nama", "kelas", "prodi", "nominal", "kode_bukti", "bukti_pembayaran", "status", "waktu_konfirmasi"],
    jawaban_esai: ["token", "nim", "id_soal", "jawaban", "skor", "catatan"],
    rekap_nilai: [
      "token",
      "nim",
      "nama",
      "poin_pg",
      "poin_esai",
      "total_bobot",
      "nilai_akhir",
      "predikat",
      "status_nilai",
      "waktu_selesai",
    ],
    sesi_ujian: [
      "token",
      "nim",
      "nama",
      "status",
      "terjawab",
      "total_soal",
      "sisa_detik",
      "pelanggaran",
      "max_pelanggaran",
      "waktu_mulai",
      "waktu_update",
    ],
    log_pelanggaran: [
      "id_log",
      "waktu",
      "token",
      "nim",
      "nama",
      "jenis",
      "pelanggaran_ke",
      "batas",
      "tindakan",
    ],
    detail_jawaban_pg: ["token", "nim", "id_soal", "jawaban", "kunci", "benar"],
  };

  // Header versi lama yang tetap diterima saat impor agar kompatibel penuh
  const LEGACY_HEADERS = {
    pembayaran: [
      ["nim", "nama", "kelas", "prodi", "nominal", "kode_bukti", "status", "waktu_konfirmasi"],
      ["nim", "nama", "nominal", "kode_bukti", "status", "waktu_konfirmasi"],
    ],
    bank_soal: [
      "id_soal",
      "id_dosen",
      "jenis",
      "pertanyaan",
      "opsi_a",
      "opsi_b",
      "opsi_c",
      "opsi_d",
      "kunci",
      "bobot",
    ],
    ujian: [
      ["token", "id_dosen", "nama_ujian", "status", "durasi_menit", "max_pelanggaran", "acak_soal", "acak_opsi"],
      ["token", "id_dosen", "nama_ujian", "status"],
    ],
  };

  const DEFAULT_SEED_DATA = {
    akun_dosen: [
      { id_dosen: "D01", nama: "Bu Rina", pin: "4821" },
      { id_dosen: "D02", nama: "Pak Hadi", pin: "7390" },
    ],
    akun_admin: [{ id_admin: "A01", nama: "Admin Keuangan", pin: "2468" }],
    akun_pengawas: [{ id_pengawas: "P01", nama: "Pengawas Ruang", pin: "1357" }],
    bank_soal: [
      {
        id_soal: 1,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Fungsi untuk membaca input?",
        opsi: { A: "print()", B: "input()", C: "len()", D: "int()" },
        kunci: "B",
        bobot: 10,
      },
      {
        id_soal: 2,
        id_dosen: "D01",
        jenis: "ESAI",
        pertanyaan: "Jelaskan beda for dan while!",
        opsi: {},
        kunci: "",
        bobot: 20,
      },
      {
        id_soal: 3,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Operator untuk sisa hasil bagi (modulo) di Python adalah...",
        opsi: { A: "/", B: "//", C: "%", D: "**" },
        kunci: "C",
        bobot: 10,
      },
      {
        id_soal: 4,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Tipe data yang bernilai True atau False disebut...",
        opsi: { A: "int", B: "str", C: "bool", D: "float" },
        kunci: "C",
        bobot: 10,
      },
      {
        id_soal: 5,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Manakah penulisan nama variabel snake_case yang benar?",
        opsi: { A: "namaLengkap", B: "nama_lengkap", C: "Nama-Lengkap", D: "1nama" },
        kunci: "B",
        bobot: 10,
      },
      {
        id_soal: 6,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Fungsi bawaan Python untuk menghitung panjang list adalah...",
        opsi: { A: "size()", B: "count()", C: "len()", D: "length()" },
        kunci: "C",
        bobot: 10,
      },
      {
        id_soal: 7,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Perintah untuk menghentikan perulangan lebih awal adalah...",
        opsi: { A: "continue", B: "break", C: "pass", D: "return" },
        kunci: "B",
        bobot: 10,
      },
      {
        id_soal: 8,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Struktur percabangan setelah if apabila ada kondisi lain adalah...",
        opsi: { A: "else if", B: "elseif", C: "elif", D: "otherwise" },
        kunci: "C",
        bobot: 10,
      },
      {
        id_soal: 9,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Indeks elemen pertama pada list Python bernilai...",
        opsi: { A: "0", B: "1", C: "-1", D: "None" },
        kunci: "A",
        bobot: 10,
      },
      {
        id_soal: 10,
        id_dosen: "D01",
        jenis: "PG",
        pertanyaan: "Kata kunci untuk mendefinisikan fungsi di Python adalah...",
        opsi: { A: "func", B: "function", C: "def", D: "define" },
        kunci: "C",
        bobot: 10,
      },
      {
        id_soal: 11,
        id_dosen: "D01",
        jenis: "ESAI",
        pertanyaan: "Sebutkan dan jelaskan tiga struktur kontrol dasar dalam pemrograman!",
        opsi: {},
        kunci: "",
        bobot: 15,
      },
      {
        id_soal: 12,
        id_dosen: "D01",
        jenis: "ESAI",
        pertanyaan: "Mengapa validasi input penting sebelum memproses data dengan int()?",
        opsi: {},
        kunci: "",
        bobot: 15,
      },
      {
        id_soal: 13,
        id_dosen: "D02",
        jenis: "PG",
        pertanyaan: "Struktur data Python yang menyimpan pasangan kunci-nilai adalah...",
        opsi: { A: "list", B: "tuple", C: "dictionary", D: "set" },
        kunci: "C",
        bobot: 25,
      },
      {
        id_soal: 14,
        id_dosen: "D02",
        jenis: "PG",
        pertanyaan: "Blok kode untuk menangani error agar program tidak berhenti adalah...",
        opsi: { A: "if-else", B: "try-except", C: "for-in", D: "def-return" },
        kunci: "B",
        bobot: 25,
      },
      {
        id_soal: 15,
        id_dosen: "D02",
        jenis: "ESAI",
        pertanyaan: 'Jelaskan mengapa membaca CSV harus memakai modul csv dibanding split(",")!',
        opsi: {},
        kunci: "",
        bobot: 50,
      },
    ],
    ujian: [
      {
        token: "DPUTS01",
        id_dosen: "D01",
        nama_ujian: "UTS Dasar Pemrograman",
        status: "AKTIF",
        durasi_menit: 25,
        max_pelanggaran: 3,
        acak_soal: "1",
        acak_opsi: "1",
      },
      {
        token: "DPKUIZ2",
        id_dosen: "D02",
        nama_ujian: "Kuis Logika & Algoritma",
        status: "AKTIF",
        durasi_menit: 15,
        max_pelanggaran: 3,
        acak_soal: "1",
        acak_opsi: "1",
      },
    ],
    pembayaran: {
      "6725301045": {
        nim: "6725301045",
        nama: "Ani Puspita",
        nominal: "50000",
        kode_bukti: "TRX-0001",
        status: "LUNAS",
        waktu_konfirmasi: "2026-12-01 10:00:00",
      },
      "6725301050": {
        nim: "6725301050",
        nama: "Dimas",
        nominal: "50000",
        kode_bukti: "",
        status: "BELUM",
        waktu_konfirmasi: "",
      },
      "6725301055": {
        nim: "6725301055",
        nama: "Siti Rahma",
        nominal: "50000",
        kode_bukti: "TRX-0002",
        status: "MENUNGGU",
        waktu_konfirmasi: "2026-12-10 14:20:00",
      },
      "6725301060": {
        nim: "6725301060",
        nama: "Budi Santoso",
        nominal: "50000",
        kode_bukti: "TRX-ERR1",
        status: "DITOLAK",
        waktu_konfirmasi: "2026-12-09 09:15:00",
      },
      "6725301065": {
        nim: "6725301065",
        nama: "Citra Lestari",
        nominal: "50000",
        kode_bukti: "TRX-0003",
        status: "LUNAS",
        waktu_konfirmasi: "2026-12-11 08:45:00",
      },
    },
    jawaban_esai: [
      {
        token: "DPUTS01",
        nim: "6725301045",
        id_soal: 2,
        jawaban: "For dipakai bila jumlah perulangan diketahui...",
        skor: "",
        catatan: "",
      },
    ],
    rekap_nilai: [
      {
        token: "DPUTS01",
        nim: "6725301045",
        nama: "Ani Puspita",
        poin_pg: "10",
        poin_esai: "",
        total_bobot: "30",
        nilai_akhir: "",
        predikat: "",
        status_nilai: "MENUNGGU KOREKSI",
        waktu_selesai: "2026-12-08 09:30:00",
      },
    ],
    sesi_ujian: [],
    log_pelanggaran: [],
    detail_jawaban_pg: [],
  };

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Mengurai teks CSV (RFC-4180) dengan dukungan tanda kutip, koma, dan baris baru di dalam sel.
   * Tidak menggunakan split(",").
   * @param {string} text - Teks mentah CSV.
   * @returns {{headers: string[], rows: Array<Object>}} Objek berisi daftar header dan array baris.
   */
  function parseCSVWithHeaders(text) {
    try {
      const matrix = [];
      let row = [];
      let field = "";
      let inQuotes = false;
      const clean = String(text ?? "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");

      for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (inQuotes) {
          if (ch === '"') {
            if (clean[i + 1] === '"') {
              field += '"';
              i++;
            } else {
              inQuotes = false;
            }
          } else {
            field += ch;
          }
        } else if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(field);
          field = "";
        } else if (ch === "\n") {
          row.push(field);
          if (row.some((cell) => cell !== "")) matrix.push(row);
          row = [];
          field = "";
        } else {
          field += ch;
        }
      }
      row.push(field);
      if (row.some((cell) => cell !== "")) matrix.push(row);

      if (matrix.length === 0) return { headers: [], rows: [] };
      const headers = matrix[0].map((h) => h.trim());
      const rows = matrix.slice(1).map((cols) => {
        const obj = {};
        headers.forEach((h, idx) => {
          obj[h] = cols[idx] !== undefined ? cols[idx] : "";
        });
        return obj;
      });
      return { headers, rows };
    } catch {
      return { headers: [], rows: [] };
    }
  }

  /**
   * Mengurai teks CSV menjadi array of object.
   * @param {string} text - Teks CSV.
   * @returns {Array<Object>} Daftar baris objek.
   */
  function parseCSV(text) {
    return parseCSVWithHeaders(text).rows;
  }

  /**
   * Mengamankan nilai sel CSV dengan tanda kutip bila mengandung koma, kutip, atau baris baru.
   * @param {*} val - Nilai sel.
   * @returns {string} Nilai terformat CSV.
   */
  function escapeCSVField(val) {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  /**
   * Mengubah array objek menjadi string CSV berdasarkan daftar kolom.
   * @param {string[]} headers - Daftar nama kolom.
   * @param {Array<Object>} rows - Daftar baris data.
   * @returns {string} Teks CSV lengkap.
   */
  function serializeCSV(headers, rows) {
    const lines = [headers.join(",")];
    for (const row of rows) {
      lines.push(headers.map((h) => escapeCSVField(row[h] ?? "")).join(","));
    }
    return lines.join("\n") + "\n";
  }

  /**
   * Mengonversi tabel data pada state menjadi teks CSV sesuai skema berkas.
   * @param {string} tableName - Nama tabel CSV (tanpa .csv).
   * @param {Object} state - State aplikasi.
   * @returns {string} Konten CSV siap simpan/unduh.
   */
  function tableToCSVText(tableName, state) {
    const headers = EXPECTED_HEADERS[tableName];
    if (!headers) return "";
    if (tableName === "bank_soal") {
      const flat = (state.bank_soal || []).map((s) => ({
        id_soal: s.id_soal,
        id_dosen: s.id_dosen,
        jenis: s.jenis,
        pertanyaan: s.pertanyaan,
        opsi_a: s.jenis === "PG" ? (s.opsi?.A ?? "") : "",
        opsi_b: s.jenis === "PG" ? (s.opsi?.B ?? "") : "",
        opsi_c: s.jenis === "PG" ? (s.opsi?.C ?? "") : "",
        opsi_d: s.jenis === "PG" ? (s.opsi?.D ?? "") : "",
        kunci: s.jenis === "PG" ? (s.kunci ?? "") : "",
        bobot: s.bobot,
        kunci_esai: s.jenis === "ESAI" ? (s.kunci_esai ?? "") : "",
      }));
      return serializeCSV(headers, flat);
    }
    if (tableName === "ujian") {
      const norm = (state.ujian || []).map((u) => ({
        token: u.token,
        id_dosen: u.id_dosen,
        nama_ujian: u.nama_ujian,
        status: u.status,
        durasi_menit: u.durasi_menit ?? 20,
        max_pelanggaran: u.max_pelanggaran ?? 3,
        acak_soal: u.acak_soal ?? "1",
        acak_opsi: u.acak_opsi ?? "1",
        jadwal_sesi: JSON.stringify(Array.isArray(u.jadwal_sesi) ? u.jadwal_sesi : []),
      }));
      return serializeCSV(headers, norm);
    }
    if (tableName === "pembayaran") {
      const list = Array.isArray(state.pembayaran)
        ? state.pembayaran
        : Object.values(state.pembayaran || {});
      return serializeCSV(headers, list);
    }
    return serializeCSV(headers, state[tableName] || []);
  }

  /**
   * Memvalidasi header dan mengimpor teks CSV ke state aplikasi.
   * @param {string} tableName - Nama tabel target.
   * @param {string} csvText - Teks CSV unggahan.
   * @param {Object} state - State aplikasi yang akan diperbarui.
   * @returns {{ok: boolean, count?: number, message: string}} Hasil impor.
   */
  function importCSVIntoState(tableName, csvText, state) {
    try {
      const expected = EXPECTED_HEADERS[tableName];
      if (!expected) {
        return { ok: false, message: `Tabel ${tableName} tidak dikenal.` };
      }
      const { headers, rows } = parseCSVWithHeaders(csvText);
      const legacy = LEGACY_HEADERS[tableName];
      const matchExpected =
        headers.length === expected.length &&
        expected.every((col, idx) => headers[idx] === col);
      const legacyOptions = Array.isArray(legacy?.[0]) ? legacy : [legacy];
      const matchLegacy = legacyOptions.some(
        (legacyHeaders) =>
          Array.isArray(legacyHeaders) &&
          headers.length === legacyHeaders.length &&
          legacyHeaders.every((col, idx) => headers[idx] === col)
      );

      if (!matchExpected && !matchLegacy) {
        return {
          ok: false,
          message: `Header CSV tidak sesuai untuk ${tableName}.csv. Wajib: ${expected.join(", ")}`,
        };
      }

      if (tableName === "akun_dosen") {
        state.akun_dosen = rows.map((r) => ({
          id_dosen: (r.id_dosen || "").trim().toUpperCase(),
          nama: (r.nama || "").trim(),
          pin: (r.pin || "").trim(),
        }));
      } else if (tableName === "akun_admin") {
        state.akun_admin = rows.map((r) => ({
          id_admin: (r.id_admin || "").trim().toUpperCase(),
          nama: (r.nama || "").trim(),
          pin: (r.pin || "").trim(),
        }));
      } else if (tableName === "akun_pengawas") {
        state.akun_pengawas = rows.map((r) => ({
          id_pengawas: (r.id_pengawas || "").trim().toUpperCase(),
          nama: (r.nama || "").trim(),
          pin: (r.pin || "").trim(),
        }));
      } else if (tableName === "bank_soal") {
        state.bank_soal = rows.map((r) => {
          const jenis = (r.jenis || "PG").trim().toUpperCase();
          return {
            id_soal: Number(r.id_soal),
            id_dosen: (r.id_dosen || "").trim().toUpperCase(),
            jenis,
            pertanyaan: r.pertanyaan || "",
            opsi:
              jenis === "PG"
                ? { A: r.opsi_a || "", B: r.opsi_b || "", C: r.opsi_c || "", D: r.opsi_d || "" }
                : {},
            kunci: jenis === "PG" ? (r.kunci || "").trim().toUpperCase() : "",
            bobot: Number(r.bobot) || 10,
            kunci_esai: jenis === "ESAI" ? (r.kunci_esai || "").trim() : "",
          };
        });
      } else if (tableName === "ujian") {
        state.ujian = rows.map((r) => {
          const jadwalSesi = r.jadwal_sesi ? JSON.parse(r.jadwal_sesi) : [];
          if (!Array.isArray(jadwalSesi) || jadwalSesi.length > 3) {
            throw new Error(`Jadwal sesi untuk token ${r.token || "(kosong)"} harus berupa array maksimal 3 sesi.`);
          }
          return {
            token: (r.token || "").trim().toUpperCase(),
            id_dosen: (r.id_dosen || "").trim().toUpperCase(),
            nama_ujian: (r.nama_ujian || "").trim(),
            status: (r.status || "AKTIF").trim().toUpperCase(),
            durasi_menit: Number(r.durasi_menit) > 0 ? Number(r.durasi_menit) : 20,
            max_pelanggaran: Number(r.max_pelanggaran) >= 1 ? Number(r.max_pelanggaran) : 3,
            acak_soal: r.acak_soal !== undefined && String(r.acak_soal).trim() !== "" ? String(r.acak_soal).trim() : "1",
            acak_opsi: r.acak_opsi !== undefined && String(r.acak_opsi).trim() !== "" ? String(r.acak_opsi).trim() : "1",
            jadwal_sesi: jadwalSesi,
          };
        });
      } else if (tableName === "sesi_ujian") {
        state.sesi_ujian = rows.map((r) => ({ ...r }));
      } else if (tableName === "log_pelanggaran") {
        state.log_pelanggaran = rows.map((r) => ({ ...r }));
      } else if (tableName === "detail_jawaban_pg") {
        state.detail_jawaban_pg = rows.map((r) => ({ ...r }));
      } else if (tableName === "pembayaran") {
        const dict = {};
        for (const r of rows) {
          const nim = (r.nim || "").trim();
          if (!nim) continue;
          dict[nim] = {
            nim,
            nama: (r.nama || "").trim(),
            kelas: (r.kelas || "").trim(),
            prodi: (r.prodi || "").trim(),
            nominal: (r.nominal || "0").trim(),
            kode_bukti: (r.kode_bukti || "").trim(),
            bukti_pembayaran: (r.bukti_pembayaran || "").trim(),
            status: (r.status || "BELUM").trim().toUpperCase(),
            waktu_konfirmasi: (r.waktu_konfirmasi || "").trim(),
          };
        }
        state.pembayaran = dict;
      } else if (tableName === "jawaban_esai") {
        state.jawaban_esai = rows.map((r) => ({
          token: (r.token || "").trim().toUpperCase(),
          nim: (r.nim || "").trim(),
          id_soal: Number(r.id_soal),
          jawaban: r.jawaban || "",
          skor: (r.skor || "").trim(),
          catatan: r.catatan || "",
        }));
      } else if (tableName === "rekap_nilai") {
        state.rekap_nilai = rows.map((r) => ({
          token: (r.token || "").trim().toUpperCase(),
          nim: (r.nim || "").trim(),
          nama: (r.nama || "").trim(),
          poin_pg: (r.poin_pg || "").trim(),
          poin_esai: (r.poin_esai || "").trim(),
          total_bobot: (r.total_bobot || "").trim(),
          nilai_akhir: (r.nilai_akhir || "").trim(),
          predikat: (r.predikat || "").trim(),
          status_nilai: (r.status_nilai || "").trim().toUpperCase(),
          waktu_selesai: (r.waktu_selesai || "").trim(),
        }));
      }
      return { ok: true, count: rows.length, message: `${rows.length} baris berhasil diimpor.` };
    } catch (err) {
      return { ok: false, message: `Gagal memproses CSV: ${err.message}` };
    }
  }

  /**
   * Memuat state aplikasi dari localStorage (atau mengisi data contoh bila belum ada).
   * @returns {Object} State aplikasi yang siap dipakai.
   */
  function ensureStateDefaults(parsed) {
    if (!parsed || typeof parsed !== "object") return cloneDeep(DEFAULT_SEED_DATA);
    if (Array.isArray(parsed.pembayaran)) {
      const dict = {};
      for (const p of parsed.pembayaran) dict[p.nim] = p;
      parsed.pembayaran = dict;
    }
    if (!Array.isArray(parsed.akun_dosen) || !parsed.akun_dosen.length) {
      parsed.akun_dosen = cloneDeep(DEFAULT_SEED_DATA.akun_dosen);
    }
    if (!Array.isArray(parsed.akun_admin) || !parsed.akun_admin.length) {
      parsed.akun_admin = cloneDeep(DEFAULT_SEED_DATA.akun_admin);
    }
    if (!Array.isArray(parsed.akun_pengawas) || !parsed.akun_pengawas.length) {
      parsed.akun_pengawas = cloneDeep(DEFAULT_SEED_DATA.akun_pengawas);
    }
    if (!Array.isArray(parsed.bank_soal)) parsed.bank_soal = [];
    if (!Array.isArray(parsed.ujian)) parsed.ujian = [];
    parsed.ujian = parsed.ujian.map((u) => ({
      durasi_menit: 20,
      max_pelanggaran: 3,
      acak_soal: "1",
      acak_opsi: "1",
      ...u,
    }));
    if (!parsed.pembayaran || typeof parsed.pembayaran !== "object") parsed.pembayaran = {};
    if (!Array.isArray(parsed.jawaban_esai)) parsed.jawaban_esai = [];
    if (!Array.isArray(parsed.rekap_nilai)) parsed.rekap_nilai = [];
    if (!Array.isArray(parsed.sesi_ujian)) parsed.sesi_ujian = [];
    if (!Array.isArray(parsed.log_pelanggaran)) parsed.log_pelanggaran = [];
    if (!Array.isArray(parsed.detail_jawaban_pg)) parsed.detail_jawaban_pg = [];
    return parsed;
  }

  function loadAppState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return ensureStateDefaults(JSON.parse(raw));
      }
    } catch {
      // Abaikan data storage rusak dan buat seed baru
    }
    const fresh = cloneDeep(DEFAULT_SEED_DATA);
    saveAppState(fresh);
    return fresh;
  }

  /**
   * Menyimpan state aplikasi ke localStorage secara aman.
   * @param {Object} state - State aplikasi.
   * @returns {boolean} True bila berhasil disimpan.
   */
  function saveAppState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Mengembalikan data aplikasi ke seed awal fiktif.
   * @returns {Object} State awal baru.
   */
  function resetToDefaultSeed() {
    const fresh = cloneDeep(DEFAULT_SEED_DATA);
    saveAppState(fresh);
    return fresh;
  }

  /**
   * Memuat dan menambah catatan log aktivitas pengguna.
   */
  function loadActivityLog() {
    try {
      const raw = localStorage.getItem(LOG_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  function appendActivityLog(aktor, aksi, detail) {
    try {
      const logs = loadActivityLog();
      const d = new Date();
      const pad = (n) => String(n).padStart(2, "0");
      const waktu = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      logs.unshift({ waktu, aktor, aksi, detail });
      localStorage.setItem(LOG_KEY, JSON.stringify(logs.slice(0, 80)));
      return logs;
    } catch {
      return [];
    }
  }

  function loadTestChecklist() {
    try {
      const raw = localStorage.getItem(TEST_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveTestChecklist(map) {
    try {
      localStorage.setItem(TEST_KEY, JSON.stringify(map));
    } catch {
      // Abaikan
    }
  }

  function loadExamDraft(nim, token) {
    try {
      const raw = localStorage.getItem(`${DRAFT_KEY}_${nim}_${token}`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveExamDraft(nim, token, draft) {
    try {
      localStorage.setItem(`${DRAFT_KEY}_${nim}_${token}`, JSON.stringify(draft));
    } catch {
      // Abaikan
    }
  }

  function clearExamDraft(nim, token) {
    try {
      localStorage.removeItem(`${DRAFT_KEY}_${nim}_${token}`);
    } catch {
      // Abaikan
    }
  }

  function loadCloudConfig() {
    try {
      const raw = localStorage.getItem(CLOUD_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // Abaikan
    }
    return {
      cloudUrl: "",
      lastBackupAt: "",
      lastSyncAt: "",
      lastSyncStatus: "Belum disinkronkan",
    };
  }

  function saveCloudConfig(cfg) {
    try {
      localStorage.setItem(CLOUD_KEY, JSON.stringify(cfg));
    } catch {
      // Abaikan
    }
  }

  function exportSnapshotJSON(state) {
    return JSON.stringify(
      {
        app: "CBT-AI",
        version: 2,
        exported_at: new Date().toISOString(),
        data: state,
      },
      null,
      2
    );
  }

  function importSnapshotJSON(rawText) {
    try {
      const parsed = JSON.parse(rawText);
      const dataObj = parsed && parsed.data && typeof parsed.data === "object" ? parsed.data : parsed;
      if (!dataObj || (!dataObj.bank_soal && !dataObj.ujian && !dataObj.pembayaran)) {
        return { ok: false, message: "Format berkas backup JSON tidak valid." };
      }
      const normalized = ensureStateDefaults(dataObj);
      saveAppState(normalized);
      return { ok: true, state: normalized, message: "Backup JSON berhasil dipulihkan." };
    } catch (err) {
      return { ok: false, message: `Gagal membaca JSON backup: ${err.message}` };
    }
  }

  global.CBTCSV = {
    STORAGE_KEY,
    EXPECTED_HEADERS,
    LEGACY_HEADERS,
    DEFAULT_SEED_DATA,
    ensureStateDefaults,
    parseCSVWithHeaders,
    parseCSV,
    serializeCSV,
    tableToCSVText,
    importCSVIntoState,
    loadAppState,
    saveAppState,
    resetToDefaultSeed,
    loadActivityLog,
    appendActivityLog,
    loadTestChecklist,
    saveTestChecklist,
    loadExamDraft,
    saveExamDraft,
    clearExamDraft,
    loadCloudConfig,
    saveCloudConfig,
    exportSnapshotJSON,
    importSnapshotJSON,
  };
})(window);
