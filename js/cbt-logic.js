/**
 * Modul Logika Bisnis & Validasi CBT-AI (F1, F2, F3)
 * Seluruh fungsi murni dilengkapi komentar JSDoc (tujuan, parameter, nilai kembalian)
 * dan perlindungan try-catch terhadap input tidak valid atau data kosong.
 */
(function (global) {
  /**
   * Menghasilkan stempel waktu sekarang dengan format YYYY-MM-DD HH:MM:SS.
   * @returns {string} Waktu lokal terformat.
   */
  function formatWaktuSekarang() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Memformat angka nominal menjadi teks Rupiah.
   * @param {number|string} nominal - Nilai nominal.
   * @returns {string} Format Rupiah (contoh: "Rp 50.000").
   */
  function formatRupiah(nominal) {
    const angka = Number(nominal) || 0;
    return "Rp " + angka.toLocaleString("id-ID");
  }

  /* ---------------- F1: Bank Soal & Token Ujian ---------------- */

  /**
   * Membuat ID soal baru yang unik berdasarkan ID terbesar + 1 (bukan panjang array + 1).
   * @param {Array<Object>} bankSoal - Daftar seluruh soal.
   * @returns {number} ID soal baru yang aman dari bentrok.
   */
  function buatIdSoalBaru(bankSoal) {
    if (!Array.isArray(bankSoal) || bankSoal.length === 0) return 1;
    return Math.max(...bankSoal.map((s) => Number(s.id_soal) || 0)) + 1;
  }

  /**
   * Menyaring daftar soal agar hanya mengembalikan soal milik dosen tertentu.
   * @param {Array<Object>} bankSoal - Daftar seluruh soal.
   * @param {string} idDosen - ID dosen yang sedang login.
   * @returns {Array<Object>} Daftar soal milik dosen tersebut.
   */
  function soalMilikDosen(bankSoal, idDosen) {
    const target = String(idDosen || "").trim().toUpperCase();
    return (bankSoal || []).filter((s) => String(s.id_dosen || "").trim().toUpperCase() === target);
  }

  /**
   * Memvalidasi input soal baru atau ubahan (PG memiliki 4 opsi + kunci, ESAI tanpa opsi/kunci, bobot 1-100).
   * @param {Object} soalData - Data masukan soal.
   * @returns {{valid: boolean, message?: string}} Hasil validasi.
   */
  function validasiSoalInput({ jenis, pertanyaan, opsi, kunci, bobot }) {
    const j = String(jenis || "").trim().toUpperCase();
    if (j !== "PG" && j !== "ESAI") {
      return { valid: false, message: "Jenis soal harus PG atau ESAI." };
    }
    if (!pertanyaan || !String(pertanyaan).trim()) {
      return { valid: false, message: "Pertanyaan tidak boleh kosong." };
    }
    const bStr = String(bobot ?? "").trim();
    if (!/^\d+$/.test(bStr)) {
      return { valid: false, message: "Bobot harus bilangan bulat antara 1 sampai 100 (bukan huruf/desimal)." };
    }
    const bNum = Number(bStr);
    if (bNum < 1 || bNum > 100) {
      return { valid: false, message: "Bobot soal harus bernilai 1 sampai 100." };
    }
    if (j === "PG") {
      for (const h of ["A", "B", "C", "D"]) {
        if (!opsi?.[h] || !String(opsi[h]).trim()) {
          return { valid: false, message: `Opsi ${h} wajib diisi untuk soal PG.` };
        }
      }
      const k = String(kunci || "").trim().toUpperCase();
      if (!["A", "B", "C", "D"].includes(k)) {
        return { valid: false, message: "Kunci jawaban PG harus A, B, C, atau D." };
      }
    }
    return { valid: true };
  }

  /**
   * Mengubah soal milik dosen tertentu berdasarkan id_soal; menolak jika milik dosen lain.
   * @param {Array<Object>} bankSoal - Daftar seluruh soal.
   * @param {string} idDosen - ID dosen yang login.
   * @param {number} idSoal - ID soal target.
   * @param {Object} patch - Data perubahan.
   * @returns {{ok: boolean, message: string}} Status perubahan.
   */
  function ubahSoalMilikDosen(bankSoal, idDosen, idSoal, patch) {
    const targetId = Number(idSoal);
    const dosen = String(idDosen || "").trim().toUpperCase();
    const soal = (bankSoal || []).find((s) => Number(s.id_soal) === targetId && s.id_dosen === dosen);
    if (!soal) {
      return { ok: false, message: "Soal tidak ditemukan." };
    }
    const check = validasiSoalInput({ ...patch, jenis: soal.jenis });
    if (!check.valid) {
      return { ok: false, message: check.message };
    }
    soal.pertanyaan = String(patch.pertanyaan).trim();
    soal.bobot = Number(patch.bobot);
    if (soal.jenis === "PG") {
      soal.opsi = {
        A: String(patch.opsi.A).trim(),
        B: String(patch.opsi.B).trim(),
        C: String(patch.opsi.C).trim(),
        D: String(patch.opsi.D).trim(),
      };
      soal.kunci = String(patch.kunci).trim().toUpperCase();
      soal.kunci_esai = "";
    } else {
      soal.opsi = {};
      soal.kunci = "";
      soal.kunci_esai = String(patch.kunci_esai || "").trim();
    }
    return { ok: true, message: "Soal berhasil diperbarui." };
  }

  /**
   * Menghapus soal milik dosen tertentu berdasarkan id_soal; menolak jika milik dosen lain.
   * @param {Array<Object>} bankSoal - Daftar seluruh soal.
   * @param {string} idDosen - ID dosen yang login.
   * @param {number} idSoal - ID soal target.
   * @returns {{ok: boolean, message: string}} Status penghapusan.
   */
  function hapusSoalMilikDosen(bankSoal, idDosen, idSoal) {
    const targetId = Number(idSoal);
    const dosen = String(idDosen || "").trim().toUpperCase();
    const idx = (bankSoal || []).findIndex((s) => Number(s.id_soal) === targetId && s.id_dosen === dosen);
    if (idx === -1) {
      return { ok: false, message: "Soal tidak ditemukan." };
    }
    bankSoal.splice(idx, 1);
    return { ok: true, message: `Soal #${targetId} berhasil dihapus.` };
  }

  /**
   * Memvalidasi pembuatan token ujian baru (6-10 huruf/angka kapital, unik).
   * @param {string} tokenInput - Token masukan.
   * @param {string} namaUjian - Nama ujian.
   * @param {Array<Object>} daftarUjian - Daftar ujian yang sudah ada.
   * @returns {{valid: boolean, token?: string, message?: string}} Hasil validasi token.
   */
  function validasiTokenBaru(tokenInput, namaUjian, daftarUjian) {
    if (!namaUjian || !String(namaUjian).trim()) {
      return { valid: false, message: "Nama ujian tidak boleh kosong." };
    }
    const token = String(tokenInput || "").trim().toUpperCase();
    if (!/^[A-Z0-9]{6,10}$/.test(token)) {
      return {
        valid: false,
        message: "Token harus 6–10 karakter huruf dan angka tanpa spasi atau simbol.",
      };
    }
    if ((daftarUjian || []).some((u) => String(u.token).trim().toUpperCase() === token)) {
      return { valid: false, message: "Token sudah ada. Gunakan token lain." };
    }
    return { valid: true, token };
  }

  /**
   * Menghasilkan token acak 7 karakter alfanumerik yang belum dipakai.
   * @param {Array<Object>} daftarUjian - Daftar ujian yang ada.
   * @returns {string} Token acak unik.
   */
  function buatTokenAcak(daftarUjian) {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    for (let attempt = 0; attempt < 30; attempt++) {
      let code = "DP";
      for (let i = 0; i < 5; i++) {
        code += chars[Math.floor(Math.random() * chars.length)];
      }
      if (!(daftarUjian || []).some((u) => u.token === code)) return code;
    }
    return "DP" + String(Date.now()).slice(-5);
  }

  /* ---------------- F3: Pembayaran & Gerbang Izin Ujian ---------------- */

  /**
   * Memvalidasi NIM agar tepat 10 digit angka.
   * @param {string} nimInput - Input NIM.
   * @returns {{valid: boolean, nim?: string, message?: string}} Hasil validasi NIM.
   */
  function validasiNim10Digit(nimInput) {
    const nim = String(nimInput || "").trim();
    if (!/^\d{10}$/.test(nim)) {
      return { valid: false, message: "NIM harus tepat 10 digit angka." };
    }
    return { valid: true, nim };
  }

  /**
   * Mengambil record pembayaran berdasarkan NIM dari dictionary atau array pembayaran.
   * @param {string} nim - NIM mahasiswa.
   * @param {Object|Array<Object>} dataBayar - Data pembayaran.
   * @returns {Object|null} Record pembayaran atau null jika tidak ditemukan.
   */
  function cariDataBayar(nim, dataBayar) {
    try {
      if (!dataBayar) return null;
      if (Array.isArray(dataBayar)) {
        return dataBayar.find((p) => String(p.nim).trim() === nim) || null;
      }
      return dataBayar[nim] || null;
    } catch {
      return null;
    }
  }

  /**
   * Memeriksa izin ujian berdasarkan status pembayaran mahasiswa (F3) sebelum token diminta.
   * Mengembalikan array pasangan [boleh, pesan] sesuai panduan Bab 5.4.
   * @param {string} nim - NIM mahasiswa.
   * @param {Object|Array<Object>} dataBayar - Dictionary berkunci NIM atau array pembayaran.
   * @returns {[boolean, string]} Pasangan [boleh_ujian, pesan_status].
   */
  function cekIzinUjian(nim, dataBayar) {
    try {
      if (!dataBayar || (Array.isArray(dataBayar) ? dataBayar.length === 0 : Object.keys(dataBayar).length === 0)) {
        return [false, "Berkas pembayaran belum ada. Hubungi admin keuangan."];
      }
      const key = String(nim || "").trim();
      const rec = cariDataBayar(key, dataBayar);
      if (!rec) {
        return [false, "NIM belum terdaftar. Hubungi admin keuangan."];
      }
      const status = String(rec.status || "BELUM").trim().toUpperCase();
      if (status === "LUNAS") {
        return [true, "Pembayaran terverifikasi. Silakan lanjut ke token ujian."];
      }
      if (status === "MENUNGGU") {
        return [false, "Konfirmasi pembayaran Anda sedang diverifikasi admin."];
      }
      if (status === "DITOLAK") {
        return [false, "Bukti pembayaran ditolak. Silakan konfirmasi ulang."];
      }
      return [false, "Anda belum membayar biaya ujian."];
    } catch {
      return [false, "Berkas pembayaran belum ada. Hubungi admin keuangan."];
    }
  }

  /* ---------------- F2: Penilaian PG, Esai, Nilai Akhir, Predikat ---------------- */

  /**
   * Menghitung total poin soal pilihan ganda yang dijawab benar.
   * @param {Array<Object>} soalPg - Daftar soal bertipe PG.
   * @param {Object} jawabanPgMap - Peta {id_soal: huruf_jawaban}.
   * @returns {number} Total poin PG.
   */
  function hitungPoinPg(soalPg, jawabanPgMap) {
    let poin = 0;
    for (const s of soalPg || []) {
      const jwb = String(jawabanPgMap?.[s.id_soal] || "").trim().toUpperCase();
      if (jwb && jwb === String(s.kunci || "").trim().toUpperCase()) {
        poin += Number(s.bobot) || 0;
      }
    }
    return poin;
  }

  /**
   * Memvalidasi skor esai berupa bilangan bulat dari 0 sampai bobot soal.
   * @param {string|number} teksSkor - Input skor dari dosen.
   * @param {number} bobotMaks - Bobot maksimal soal esai.
   * @returns {{valid: boolean, skor?: number, message?: string}} Hasil validasi.
   */
  function bacaSkorEsai(teksSkor, bobotMaks) {
    const s = String(teksSkor ?? "").trim();
    if (!/^\d+$/.test(s)) {
      return { valid: false, message: `Skor harus bilangan bulat dari 0 sampai ${bobotMaks}.` };
    }
    const n = Number(s);
    if (n < 0 || n > Number(bobotMaks)) {
      return { valid: false, message: `Skor harus bilangan bulat dari 0 sampai ${bobotMaks}.` };
    }
    return { valid: true, skor: n };
  }

  /**
   * Menggabungkan poin PG dan poin esai menjadi nilai skala 0-100.
   * @param {number} poinPg - Total poin pilihan ganda.
   * @param {number} poinEsai - Total skor esai.
   * @param {number} totalBobot - Total bobot seluruh soal ujian.
   * @returns {number} Nilai akhir 0-100 (0 bila totalBobot <= 0).
   */
  function hitungNilaiAkhir(poinPg, poinEsai, totalBobot) {
    const total = Number(totalBobot) || 0;
    if (total <= 0) return 0;
    return ((Number(poinPg) + Number(poinEsai)) / total) * 100;
  }

  /**
   * Menentukan predikat hasil ujian berdasarkan nilai akhir.
   * @param {number} nilaiAkhir - Nilai skala 0-100.
   * @returns {string} Predikat kelulusan.
   */
  function tentukanPredikat(nilaiAkhir) {
    const n = Number(nilaiAkhir) || 0;
    if (n >= 85) return "Sangat Baik";
    if (n >= 70) return "Baik";
    if (n >= 60) return "Cukup";
    return "Perlu Perbaikan";
  }

  /**
   * Memperbarui baris rekap nilai yang cocok (token + NIM) menjadi FINAL tanpa menambah baris ganda.
   * @param {Array<Object>} rekapList - Daftar rekap nilai.
   * @param {Object} data - Data pembaruan {token, nim, poinEsai, nilaiAkhir, predikat}.
   * @returns {boolean} True jika baris ditemukan dan diperbarui.
   */
  function perbaruiRekap(rekapList, { token, nim, poinEsai, nilaiAkhir, predikat }) {
    const t = String(token || "").trim().toUpperCase();
    const n = String(nim || "").trim();
    const target = (rekapList || []).find((r) => r.token === t && r.nim === n);
    if (!target) return false;
    target.poin_esai = String(poinEsai);
    target.nilai_akhir = Number(nilaiAkhir).toFixed(2);
    target.predikat = predikat;
    target.status_nilai = "FINAL";
    return true;
  }

  /**
   * Mengambil jawaban esai yang belum dinilai khusus dari token ujian milik dosen tertentu.
   * @param {string} idDosen - ID dosen login.
   * @param {Array<Object>} daftarUjian - Daftar seluruh ujian.
   * @param {Array<Object>} daftarEsai - Daftar seluruh jawaban esai.
   * @returns {Array<Object>} Daftar esai belum dinilai milik dosen tersebut.
   */
  function daftarEsaiBelumDinilai(idDosen, daftarUjian, daftarEsai) {
    const dosen = String(idDosen || "").trim().toUpperCase();
    const tokenMilik = new Set(
      (daftarUjian || []).filter((u) => u.id_dosen === dosen).map((u) => u.token)
    );
    return (daftarEsai || []).filter((e) => tokenMilik.has(e.token) && String(e.skor).trim() === "");
  }

  /**
   * Mengambil jawaban esai yang sudah dinilai khusus dari token ujian milik dosen tertentu.
   * @param {string} idDosen - ID dosen login.
   * @param {Array<Object>} daftarUjian - Daftar seluruh ujian.
   * @param {Array<Object>} daftarEsai - Daftar seluruh jawaban esai.
   * @returns {Array<Object>} Daftar esai sudah dinilai.
   */
  function daftarEsaiSudahDinilai(idDosen, daftarUjian, daftarEsai) {
    const dosen = String(idDosen || "").trim().toUpperCase();
    const tokenMilik = new Set(
      (daftarUjian || []).filter((u) => u.id_dosen === dosen).map((u) => u.token)
    );
    return (daftarEsai || []).filter((e) => tokenMilik.has(e.token) && String(e.skor).trim() !== "");
  }

  /**
   * Menghitung statistik kelas hanya dari nilai berstatus FINAL milik dosen tertentu.
   * @param {string} idDosen - ID dosen.
   * @param {Array<Object>} daftarUjian - Daftar ujian.
   * @param {Array<Object>} rekapList - Daftar rekap nilai.
   * @param {string} [filterToken="SEMUA"] - Token filter opsional.
   * @returns {{rows: Array<Object>, count: number, avg: number, max: number, min: number, dist: Object}} Ringkasan statistik.
   */
  function hitungStatistikKelas(idDosen, daftarUjian, rekapList, filterToken = "SEMUA") {
    const dosen = String(idDosen || "").trim().toUpperCase();
    const tokenSet = new Set((daftarUjian || []).filter((u) => u.id_dosen === dosen).map((u) => u.token));
    const rows = (rekapList || []).filter(
      (r) =>
        tokenSet.has(r.token) &&
        String(r.status_nilai).toUpperCase() === "FINAL" &&
        (filterToken === "SEMUA" || r.token === filterToken)
    );
    const nums = rows.map((r) => Number(r.nilai_akhir) || 0);
    const count = nums.length;
    const avg = count ? nums.reduce((a, b) => a + b, 0) / count : 0;
    const max = count ? Math.max(...nums) : 0;
    const min = count ? Math.min(...nums) : 0;
    const dist = {
      "Sangat Baik": rows.filter((r) => r.predikat === "Sangat Baik").length,
      Baik: rows.filter((r) => r.predikat === "Baik").length,
      Cukup: rows.filter((r) => r.predikat === "Cukup").length,
      "Perlu Perbaikan": rows.filter((r) => r.predikat === "Perlu Perbaikan").length,
    };
    return { rows, count, avg, max, min, dist };
  }

  /* ---------------- Fitur Baru: Acak, Pelanggaran, Impor & Analisis Butir ---------------- */

  /**
   * Hash string deterministik (FNV-1a 32-bit) untuk pengacakan konsisten per peserta.
   */
  function hashSeed(str) {
    let h = 2166136261 >>> 0;
    const s = String(str || "cbt");
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /**
   * Mengacak array secara deterministik (Fisher-Yates) tanpa memodifikasi array asli.
   */
  function seededShuffle(list, seedStr) {
    const arr = Array.isArray(list) ? list.slice() : [];
    const rand = mulberry32(hashSeed(seedStr));
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  /**
   * Menghasilkan urutan soal dan urutan opsi A-D per peserta.
   * Jawaban PG tetap disimpan berdasarkan huruf kunci asli (A/B/C/D) sehingga penilaian akurat.
   */
  function buatUrutanSoalDanOpsi(soalList, seedStr, acakSoal = true, acakOpsi = true) {
    const baseIds = (soalList || []).map((s) => Number(s.id_soal));
    const soalOrder = acakSoal ? seededShuffle(baseIds, `${seedStr}:soal`) : baseIds;
    const optionOrderMap = {};
    for (const s of soalList || []) {
      if (s.jenis === "PG") {
        optionOrderMap[s.id_soal] = acakOpsi
          ? seededShuffle(["A", "B", "C", "D"], `${seedStr}:opsi:${s.id_soal}`)
          : ["A", "B", "C", "D"];
      }
    }
    return { soalOrder, optionOrderMap };
  }

  /**
   * Normalisasi pengaturan ruang ujian dengan nilai default yang aman.
   */
  function normalisasiRuangUjian(u) {
    return {
      ...u,
      durasi_menit: Number(u?.durasi_menit) > 0 ? Math.min(300, Number(u.durasi_menit)) : 20,
      max_pelanggaran: Number(u?.max_pelanggaran) >= 1 ? Math.min(20, Number(u.max_pelanggaran)) : 3,
      acak_soal: u?.acak_soal === false || String(u?.acak_soal) === "0" ? "0" : "1",
      acak_opsi: u?.acak_opsi === false || String(u?.acak_opsi) === "0" ? "0" : "1",
      jadwal_sesi: Array.isArray(u?.jadwal_sesi)
        ? u.jadwal_sesi.slice(0, 3).map((sesi, index) => ({
          nama_sesi: String(sesi?.nama_sesi || `Sesi ${index + 1}`),
          tanggal: String(sesi?.tanggal || ""),
          jam_mulai: String(sesi?.jam_mulai || ""),
          jam_selesai: String(sesi?.jam_selesai || ""),
          ruangan: String(sesi?.ruangan || ""),
        }))
        : [],
    };
  }

  /**
   * Mengevaluasi penambahan pelanggaran terhadap batas ruang ujian.
   */
  function evaluasiPelanggaran(currentCount, maxViolations = 3) {
    const batas = Math.max(1, Number(maxViolations) || 3);
    const nextCount = Math.max(0, Number(currentCount) || 0) + 1;
    return {
      nextCount,
      batas,
      shouldAutoSubmit: nextCount >= batas,
    };
  }

  /**
   * Menghitung analisis butir soal PG (jumlah dijawab, salah, persentase salah) terurut dari paling sering salah.
   */
  function hitungAnalisisButirPg(idDosen, daftarUjian, bankSoal, detailPgList, filterToken = "SEMUA") {
    const dosen = String(idDosen || "").trim().toUpperCase();
    const tokenSet = new Set(
      (daftarUjian || [])
        .filter((u) => u.id_dosen === dosen && (filterToken === "SEMUA" || u.token === filterToken))
        .map((u) => u.token)
    );
    const pgSoal = soalMilikDosen(bankSoal, dosen).filter((s) => s.jenis === "PG");
    const items = pgSoal.map((s) => {
      const logs = (detailPgList || []).filter(
        (d) => tokenSet.has(d.token) && Number(d.id_soal) === Number(s.id_soal)
      );
      const total = logs.length;
      const salah = logs.filter((d) => String(d.benar) !== "1" && d.benar !== true).length;
      const benar = total - salah;
      const pctSalah = total > 0 ? (salah / total) * 100 : 0;
      return {
        id_soal: s.id_soal,
        pertanyaan: s.pertanyaan,
        kunci: s.kunci,
        total,
        benar,
        salah,
        pctSalah,
      };
    });
    items.sort((a, b) => {
      if (b.pctSalah !== a.pctSalah) return b.pctSalah - a.pctSalah;
      if (b.salah !== a.salah) return b.salah - a.salah;
      return a.id_soal - b.id_soal;
    });
    return items;
  }

  /**
   * Memvalidasi dan menormalisasi baris impor soal dari CSV / Excel.
   * Mendukung nama kolom snake_case (bank_soal.csv) maupun label ramah Indonesia.
   */
  function validasiImporSoalBaris(rows, idDosen, existingBankSoal) {
    const pick = (row, keys) => {
      const lowerMap = {};
      Object.keys(row || {}).forEach((k) => {
        lowerMap[String(k).trim().toLowerCase().replace(/\s+/g, "_")] = row[k];
      });
      for (const k of keys) {
        if (lowerMap[k] !== undefined) return String(lowerMap[k] ?? "").trim();
      }
      return "";
    };

    const validItems = [];
    const errors = [];
    let nextId = buatIdSoalBaru(existingBankSoal);

    (rows || []).forEach((row, idx) => {
      const rowNum = idx + 2; // baris Excel/CSV (header = 1)
      const jenis = pick(row, ["jenis", "tipe", "jenis_soal"]).toUpperCase() || "PG";
      const pertanyaan = pick(row, ["pertanyaan", "soal", "teks_soal"]);
      const bobot = pick(row, ["bobot", "poin", "skor"]) || "10";
      const opsi =
        jenis === "PG"
          ? {
              A: pick(row, ["opsi_a", "a", "pilihan_a"]),
              B: pick(row, ["opsi_b", "b", "pilihan_b"]),
              C: pick(row, ["opsi_c", "c", "pilihan_c"]),
              D: pick(row, ["opsi_d", "d", "pilihan_d"]),
            }
          : {};
      const kunci = jenis === "PG" ? pick(row, ["kunci", "kunci_jawaban", "jawaban_benar"]).toUpperCase() : "";
      const kunciEsai = jenis === "ESAI" ? pick(row, ["kunci_esai", "rubrik", "kunci_jawaban", "kunci"]) : "";

      if (!pertanyaan && !opsi.A && !kunciEsai) return; // lewati baris kosong

      const check = validasiSoalInput({ jenis, pertanyaan, opsi, kunci, bobot });
      if (!check.valid) {
        errors.push(`Baris ${rowNum}: ${check.message}`);
        return;
      }

      validItems.push({
        id_soal: nextId++,
        id_dosen: String(idDosen || "").trim().toUpperCase(),
        jenis,
        pertanyaan,
        opsi,
        kunci,
        bobot: Number(bobot),
        kunci_esai: kunciEsai,
      });
    });

    return { validItems, errors };
  }

  /**
   * Menjalankan verifikasi unit otomatis terhadap skenario uji F1, F2, F3 untuk halaman Uji K2.
   * @returns {Object<string, {actual: string, passed: boolean}>} Peta hasil uji per ID skenario.
   */
  function runAutomatedScenarioChecks() {
    const results = {};

    // F1-2 & F1-3: Pemisahan soal dosen
    const sampleBank = [
      { id_soal: 1, id_dosen: "D01", jenis: "PG", pertanyaan: "Q1", opsi: { A: "1", B: "2", C: "3", D: "4" }, kunci: "A", bobot: 10 },
      { id_soal: 2, id_dosen: "D01", jenis: "ESAI", pertanyaan: "Q2", opsi: {}, kunci: "", bobot: 20 },
      { id_soal: 3, id_dosen: "D01", jenis: "PG", pertanyaan: "Q3", opsi: { A: "1", B: "2", C: "3", D: "4" }, kunci: "B", bobot: 10 },
    ];
    const soalD02 = soalMilikDosen(sampleBank, "D02");
    results["F1-2"] = {
      actual: `Dosen D02 melihat ${soalD02.length} soal milik D01`,
      passed: soalD02.length === 0,
    };
    const editOther = ubahSoalMilikDosen(sampleBank, "D02", 1, { pertanyaan: "Hack", bobot: 10, opsi: { A: "1", B: "2", C: "3", D: "4" }, kunci: "A" });
    results["F1-3"] = {
      actual: editOther.message,
      passed: !editOther.ok && editOther.message === "Soal tidak ditemukan.",
    };

    // F1-5: Validasi bobot
    const b0 = validasiSoalInput({ jenis: "ESAI", pertanyaan: "Test", bobot: "0" });
    const bAbc = validasiSoalInput({ jenis: "ESAI", pertanyaan: "Test", bobot: "abc" });
    const b15 = validasiSoalInput({ jenis: "ESAI", pertanyaan: "Test", bobot: "15" });
    results["F1-5"] = {
      actual: `bobot 0: ${b0.valid}, "abc": ${bAbc.valid}, "15": ${b15.valid}`,
      passed: !b0.valid && !bAbc.valid && b15.valid,
    };

    // F1-6: Hapus ID 2 dari 1..3 lalu tambah -> ID 4
    const copyBank = JSON.parse(JSON.stringify(sampleBank));
    hapusSoalMilikDosen(copyBank, "D01", 2);
    const nextId = buatIdSoalBaru(copyBank);
    results["F1-6"] = {
      actual: `ID baru setelah hapus ID 2 = ${nextId}`,
      passed: nextId === 4,
    };

    // F1-7: Token duplikat
    const dupTok = validasiTokenBaru("dputs01", "Ujian", [{ token: "DPUTS01" }]);
    results["F1-7"] = {
      actual: dupTok.message || "",
      passed: !dupTok.valid && dupTok.message.includes("Token sudah ada"),
    };

    // F3-1, F3-2, F3-7: cekIzinUjian
    const samplePay = {
      "6725301050": { nim: "6725301050", nama: "Dimas", status: "BELUM" },
      "6725301045": { nim: "6725301045", nama: "Ani", status: "lunas" },
    };
    const g1 = cekIzinUjian("9999999999", samplePay);
    const g2 = cekIzinUjian("6725301050", samplePay);
    const gLunas = cekIzinUjian("6725301045", samplePay);
    const gEmpty = cekIzinUjian("6725301045", {});
    results["F3-1"] = { actual: g1[1], passed: !g1[0] && g1[1].includes("belum terdaftar") };
    results["F3-2"] = { actual: g2[1], passed: !g2[0] && g2[1].includes("belum membayar") };
    results["F3-5"] = { actual: `Case-insensitive "lunas" -> ${gLunas[0]}`, passed: gLunas[0] === true };
    results["F3-7"] = { actual: gEmpty[1], passed: !gEmpty[0] && gEmpty[1].includes("belum ada") };

    // F2-4: Skor 12 untuk bobot 10 ditolak
    const s12 = bacaSkorEsai("12", 10);
    results["F2-4"] = { actual: s12.message || "", passed: !s12.valid };

    // F2-5: Contoh Dimas -> 75.00, Baik, FINAL
    const na = hitungNilaiAkhir(60, 15, 100);
    const pred = tentukanPredikat(na);
    results["F2-5"] = {
      actual: `Nilai ${na.toFixed(2)}, Predikat ${pred}`,
      passed: Math.abs(na - 75) < 0.001 && pred === "Baik",
    };

    // F2-6: Pemisahan esai milik dosen
    const esaiB = daftarEsaiBelumDinilai(
      "D02",
      [{ token: "DPUTS01", id_dosen: "D01" }, { token: "DPKUIZ2", id_dosen: "D02" }],
      [{ token: "DPUTS01", nim: "1", id_soal: 2, skor: "" }, { token: "DPKUIZ2", nim: "2", id_soal: 15, skor: "" }]
    );
    results["F2-6"] = {
      actual: `Dosen B hanya melihat token miliknya (${esaiB.length} item: ${esaiB[0]?.token})`,
      passed: esaiB.length === 1 && esaiB[0].token === "DPKUIZ2",
    };

    // F2-7: Dua mahasiswa dinilai berurutan tidak saling menimpa
    const rekapTest = [
      { token: "T1", nim: "111", poin_pg: "60", poin_esai: "", total_bobot: "100", nilai_akhir: "", predikat: "", status_nilai: "MENUNGGU KOREKSI" },
      { token: "T1", nim: "222", poin_pg: "80", poin_esai: "", total_bobot: "100", nilai_akhir: "", predikat: "", status_nilai: "MENUNGGU KOREKSI" },
    ];
    perbaruiRekap(rekapTest, { token: "T1", nim: "111", poinEsai: 15, nilaiAkhir: 75, predikat: "Baik" });
    perbaruiRekap(rekapTest, { token: "T1", nim: "222", poinEsai: 10, nilaiAkhir: 90, predikat: "Sangat Baik" });
    results["F2-7"] = {
      actual: `Mhs1: ${rekapTest[0].nilai_akhir} (${rekapTest[0].status_nilai}), Mhs2: ${rekapTest[1].nilai_akhir} (${rekapTest[1].status_nilai})`,
      passed: rekapTest.length === 2 && rekapTest[0].status_nilai === "FINAL" && rekapTest[1].status_nilai === "FINAL",
    };

    // Fitur Baru: Acak soal/opsi deterministik & batas pelanggaran & analisis butir
    const sh1 = buatUrutanSoalDanOpsi(sampleBank, "6725301045:T1", true, true);
    const sh2 = buatUrutanSoalDanOpsi(sampleBank, "6725301045:T1", true, true);
    results["NEW-1"] = {
      actual: `Seed konsisten: ${JSON.stringify(sh1.soalOrder) === JSON.stringify(sh2.soalOrder)}`,
      passed: JSON.stringify(sh1) === JSON.stringify(sh2) && sh1.soalOrder.length === sampleBank.length,
    };
    const viol3 = evaluasiPelanggaran(2, 3);
    const violCustom = evaluasiPelanggaran(2, 5);
    results["NEW-2"] = {
      actual: `3/3 autoSubmit=${viol3.shouldAutoSubmit}, 3/5 autoSubmit=${violCustom.shouldAutoSubmit}`,
      passed: viol3.shouldAutoSubmit === true && violCustom.shouldAutoSubmit === false,
    };
    const anal = hitungAnalisisButirPg(
      "D01",
      [{ token: "T1", id_dosen: "D01" }],
      sampleBank,
      [
        { token: "T1", nim: "1", id_soal: 1, jawaban: "A", kunci: "A", benar: "1" },
        { token: "T1", nim: "1", id_soal: 3, jawaban: "A", kunci: "B", benar: "0" },
        { token: "T1", nim: "2", id_soal: 3, jawaban: "C", kunci: "B", benar: "0" },
      ]
    );
    results["NEW-3"] = {
      actual: `Soal tersulit #${anal[0]?.id_soal} (${anal[0]?.pctSalah.toFixed(0)}% salah)`,
      passed: anal[0]?.id_soal === 3 && anal[0]?.pctSalah === 100,
    };

    return results;
  }

  global.CBTLogic = {
    formatWaktuSekarang,
    formatRupiah,
    buatIdSoalBaru,
    soalMilikDosen,
    validasiSoalInput,
    ubahSoalMilikDosen,
    hapusSoalMilikDosen,
    validasiTokenBaru,
    buatTokenAcak,
    validasiNim10Digit,
    cariDataBayar,
    cekIzinUjian,
    hitungPoinPg,
    bacaSkorEsai,
    hitungNilaiAkhir,
    tentukanPredikat,
    perbaruiRekap,
    daftarEsaiBelumDinilai,
    daftarEsaiSudahDinilai,
    hitungStatistikKelas,
    seededShuffle,
    buatUrutanSoalDanOpsi,
    normalisasiRuangUjian,
    evaluasiPelanggaran,
    hitungAnalisisButirPg,
    validasiImporSoalBaris,
    runAutomatedScenarioChecks,
  };
})(window);
