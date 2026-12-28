/**
 * CBT-AI · Router, UI Controller & Micro-interactions (Vanilla JS)
 * Mengelola portal login, route guard, modul Mahasiswa, Dosen, Admin Keuangan,
 * CSV Studio, Log Aktivitas, Bantuan K3, dan Uji Skenario K2.
 */
(function () {
  const {
    STORAGE_KEY,
    EXPECTED_HEADERS,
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
    ensureStateDefaults,
  } = window.CBTCSV;

  const {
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
    buatUrutanSoalDanOpsi,
    normalisasiRuangUjian,
    evaluasiPelanggaran,
    hitungAnalisisButirPg,
    validasiImporSoalBaris,
    runAutomatedScenarioChecks,
  } = window.CBTLogic;

  const SCENARIOS_K2 = [
    { id: "F1-1", fitur: "F1", skenario: "Login dosen dengan PIN salah 3 kali", expected: "Akses ditolak, tombol terkunci 30 detik + efek shake" },
    { id: "F1-2", fitur: "F1", skenario: "Dosen A menambah soal, Dosen B login melihat bank soal", expected: "Dosen B tidak melihat soal milik Dosen A" },
    { id: "F1-3", fitur: "F1", skenario: "Dosen B mencoba mengubah/hapus soal ID milik Dosen A", expected: "Pesan 'Soal tidak ditemukan', soal Dosen A tetap aman" },
    { id: "F1-4", fitur: "F1", skenario: "Tambah soal ESAI", expected: "Tersimpan tanpa opsi A-D & tanpa kunci, jenis = ESAI" },
    { id: "F1-5", fitur: "F1", skenario: "Masukkan bobot '0', 'abc', lalu '15'", expected: "Dua input pertama ditolak inline, '15' diterima" },
    { id: "F1-6", fitur: "F1", skenario: "Hapus soal ID 2 dari 1-3 lalu tambah soal baru", expected: "Soal baru mendapat ID 4 (max + 1)" },
    { id: "F1-7", fitur: "F1", skenario: "Buat token yang sudah dipakai", expected: "Ditolak dengan pesan 'Token sudah ada'" },
    { id: "F1-8", fitur: "F1", skenario: "Refresh / tutup lalu buka ulang browser", expected: "Soal dan token tetap tersimpan di localStorage" },
    { id: "F3-1", fitur: "F3", skenario: "NIM tak terdaftar memilih Mulai Ujian", expected: "Pesan NIM belum terdaftar; token tidak diminta" },
    { id: "F3-2", fitur: "F3", skenario: "Mahasiswa berstatus BELUM memilih Mulai Ujian", expected: "Pesan Anda belum membayar biaya ujian; token tidak diminta" },
    { id: "F3-3", fitur: "F3", skenario: "Mahasiswa mengonfirmasi dengan kode bukti kosong", expected: "Ditolak, diminta mengisi kode bukti" },
    { id: "F3-4", fitur: "F3", skenario: "Mahasiswa mengonfirmasi dengan kode TRX-0002", expected: "Status MENUNGGU dan waktu konfirmasi tercatat" },
    { id: "F3-5", fitur: "F3", skenario: "Admin memverifikasi LUNAS lalu mahasiswa mulai ujian", expected: "Pesan terverifikasi, lalu kolom token ujian tampil" },
    { id: "F3-6", fitur: "F3", skenario: "Admin menolak (DITOLAK) lalu mahasiswa konfirmasi ulang", expected: "Status kembali menjadi MENUNGGU" },
    { id: "F3-7", fitur: "F3", skenario: "Data pembayaran kosong/hilang sementara", expected: "Aplikasi tidak crash; tampil pesan berkas pembayaran belum ada" },
    { id: "F2-1", fitur: "F2", skenario: "Ujian tanpa soal esai selesai dikerjakan", expected: "Rekap langsung berstatus FINAL dengan nilai akhir" },
    { id: "F2-2", fitur: "F2", skenario: "Ujian dengan soal esai selesai dikerjakan", expected: "Rekap berstatus MENUNGGU KOREKSI; skor esai kosong" },
    { id: "F2-3", fitur: "F2", skenario: "Mahasiswa melihat nilai sebelum esai dikoreksi", expected: "Tampil skor PG sementara + pesan sedang dikoreksi dosen" },
    { id: "F2-4", fitur: "F2", skenario: "Dosen memasukkan skor 12 untuk soal berbobot 10", expected: "Ditolak, diminta memasukkan ulang 0-10" },
    { id: "F2-5", fitur: "F2", skenario: "Contoh Dimas (6/8 PG bobot 10 + esai 8 & 7 bobot 10)", expected: "Nilai akhir 75,00, predikat Baik, status FINAL" },
    { id: "F2-6", fitur: "F2", skenario: "Dosen B membuka menu koreksi esai", expected: "Hanya muncul esai dari token ujian milik Dosen B" },
    { id: "F2-7", fitur: "F2", skenario: "Dua mahasiswa dinilai berurutan", expected: "Rekap memuat kedua data tanpa saling menimpa" },
    { id: "E2E-1", fitur: "E2E", skenario: "Alur lengkap: Dosen buat 3 PG+1 Esai -> Admin daftar -> Bayar -> LUNAS -> Ujian -> Koreksi -> Nilai", expected: "Seluruh alur berjalan konsisten hingga status FINAL" },
    { id: "NEW-1", fitur: "FITUR", skenario: "Pengacakan soal & opsi A-D konsisten per peserta saat refresh", expected: "Urutan soal/opsi tetap sama berdasarkan seed NIM+token" },
    { id: "NEW-2", fitur: "FITUR", skenario: "Batas pelanggaran default 3 dan dapat diubah dosen", expected: "Auto-submit tepat saat jumlah pelanggaran mencapai batas" },
    { id: "NEW-3", fitur: "FITUR", skenario: "Analisis butir soal PG paling sering salah", expected: "Soal dengan persentase salah tertinggi muncul di urutan atas" },
  ];

  const ui = {
    data: null,
    logs: [],
    testChecklist: {},
    cloud: { cloudUrl: "", lastBackupAt: "", lastSyncAt: "", lastSyncStatus: "Belum disinkronkan" },
    route: "#login",

    // Portal Login state
    loginRole: "mahasiswa", // "mahasiswa" | "dosen" | "admin" | "pengawas"
    showPin: false,
    dosenAttempts: 0,
    dosenLockUntil: 0,
    adminAttempts: 0,
    adminLockUntil: 0,
    pengawasAttempts: 0,
    pengawasLockUntil: 0,

    // Active Sessions
    mhsNim: "",
    dosenSession: null, // { id_dosen, nama }
    adminSession: null, // { id_admin, nama }
    pengawasSession: null, // { id_pengawas, nama }

    // Exam Flow
    exam: {
      step: "nim", // "nim" | "token" | "running" | "result"
      nim: "",
      peserta: null,
      tokenPrefill: "",
      tokenAttempts: 0,
      tokenLocked: false,
      ujian: null,
      soalList: [],
      optionOrderMap: {},
      currentIndex: 0,
      pgAnswers: {},
      esaiAnswers: {},
      flagged: {},
      secondsLeft: 0,
      timerId: null,
      lastResult: null,
      violations: 0,
      maxViolations: 3,
      startedAt: "",
      lastSavedAt: "",
      isFullscreen: false,
      isSubmitting: false,
      lastViolationAt: 0,
      lastHiddenAt: 0,
    },

    // Dosen UI Filters
    soalSearch: "",
    soalFilter: "SEMUA",
    soalSort: "id_asc",
    koreksiTab: "belum",
    aiSuggestions: {}, // { essayKey: { score, reasoning, provider, loading, error } }
    statToken: "SEMUA",
    statSearch: "",
    statPage: 1,

    // Admin UI Filters
    bayarSearch: "",
    bayarFilter: "SEMUA",
    bayarSort: "nama_asc",
    bayarPage: 1,

    // Pengawas UI Filters
    proctorToken: "SEMUA",
    proctorSearch: "",

    // Database & Cloud UI State
    dbTable: "bank_soal",
    dbViewMode: "table",
  };

  let islandTimer = null;
  let lockCountdownTimer = null;
  let proctorPollTimer = null;
  let supabaseSyncTimer = null;
  let supabaseSyncReady = false;
  let supabaseBootstrapPromise = null;
  let supabaseSyncInFlight = false;
  let supabaseSyncPending = false;
  let appStateRevision = 0;
  let lastSupabaseSyncError = "";
  let examMonitorsBound = false;
  let qrScannerStream = null;
  let qrScannerRaf = null;
  const realtimeChannel = typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("cbt_ai_realtime_v1")
    : null;
  const isHttpOrigin = () => /^https?:$/.test(window.location.protocol);

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function paymentProofUrl(payment) {
    const url = String(payment?.bukti_pembayaran || "").trim();
    const supabaseUrl = window.CBTSupabase?.getConfig().url;
    const publicPrefix = `${supabaseUrl}/storage/v1/object/public/bukti-pembayaran/`;
    return supabaseUrl && url.startsWith(publicPrefix) ? url : "";
  }

  function renderPaymentProof(payment) {
    const url = paymentProofUrl(payment);
    if (!url) return `<div class="muted">Bukti gambar belum diunggah.</div>`;
    const safeUrl = escapeHtml(url);
    return `
      <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" aria-label="Buka bukti pembayaran">
        <img src="${safeUrl}" alt="Bukti pembayaran ${escapeHtml(payment.nama)}"
          style="display:block;max-width:100%;max-height:220px;object-fit:contain;border-radius:12px;border:1px solid var(--border);" />
      </a>
    `;
  }

  function persist({ sync = true } = {}) {
    saveAppState(ui.data);
    if (sync) {
      appStateRevision += 1;
      scheduleSupabaseAutoSync();
    }
  }

  function hasSupabaseData(state) {
    if (!state || typeof state !== "object") return false;
    return Object.entries(state).some(([key, value]) => {
      if (Array.isArray(value)) return value.length > 0;
      return key === "pembayaran" && value && typeof value === "object" && Object.keys(value).length > 0;
    });
  }

  function beginSupabaseAutoSync() {
    if (!window.CBTSupabase || !window.CBTSupabase.isConfigured()) return Promise.resolve();
    if (supabaseBootstrapPromise) return supabaseBootstrapPromise;

    lastSupabaseSyncError = "";
    supabaseSyncReady = false;
    const startingRevision = appStateRevision;
    ui.cloud.lastSyncStatus = "Menghubungkan dan menyinkronkan...";
    saveCloudConfig(ui.cloud);

    supabaseBootstrapPromise = (async () => {
      try {
        const remote = await window.CBTSupabase.pullAllState();
        if (appStateRevision !== startingRevision) {
          await window.CBTSupabase.pushAllState(ui.data);
          ui.cloud.lastSyncStatus = "Perubahan terbaru tersinkron ke Supabase";
        } else if (hasSupabaseData(remote.data)) {
          ui.data = ensureStateDefaults(remote.data);
          saveAppState(ui.data);
          ui.cloud.lastSyncStatus = "Data terbaru dimuat dari Supabase";
        } else {
          await window.CBTSupabase.pushAllState(ui.data);
          ui.cloud.lastSyncStatus = "Data awal tersimpan ke Supabase";
        }
        supabaseSyncReady = true;
        lastSupabaseSyncError = "";
        ui.cloud.lastSyncAt = formatWaktuSekarang();
        saveCloudConfig(ui.cloud);
        if (ui.route === "#database") render();
      } catch (err) {
        ui.cloud.lastSyncStatus = `Gagal Supabase (${err.message})`;
        saveCloudConfig(ui.cloud);
        showToast(`Sinkronisasi otomatis Supabase gagal: ${err.message}`, "error", 5000);
        lastSupabaseSyncError = String(err.message || err);
        if (ui.route === "#database") render();
      } finally {
        supabaseBootstrapPromise = null;
      }
    })();
    return supabaseBootstrapPromise;
  }

  function scheduleSupabaseAutoSync() {
    if (!window.CBTSupabase || !window.CBTSupabase.isConfigured()) return;
    if (!supabaseSyncReady) {
      if (!supabaseBootstrapPromise && !lastSupabaseSyncError) beginSupabaseAutoSync();
      return;
    }
    clearTimeout(supabaseSyncTimer);
    supabaseSyncTimer = setTimeout(() => {
      syncAppStateToSupabase();
    }, 900);
  }

  async function syncAppStateToSupabase() {
    if (!supabaseSyncReady || !window.CBTSupabase || !window.CBTSupabase.isConfigured()) return;
    if (supabaseSyncInFlight) {
      supabaseSyncPending = true;
      return;
    }
    supabaseSyncInFlight = true;
    try {
      await window.CBTSupabase.pushAllState(JSON.parse(JSON.stringify(ui.data)));
      ui.cloud.lastSyncAt = formatWaktuSekarang();
      ui.cloud.lastSyncStatus = "Tersinkronisasi otomatis ke Supabase";
      saveCloudConfig(ui.cloud);
      lastSupabaseSyncError = "";
      if (ui.route === "#database") render();
    } catch (err) {
      const message = String(err.message || err);
      ui.cloud.lastSyncStatus = `Gagal Supabase (${message})`;
      saveCloudConfig(ui.cloud);
      if (message !== lastSupabaseSyncError) {
        showToast(`Sinkronisasi otomatis Supabase gagal: ${message}`, "error", 5000);
        lastSupabaseSyncError = message;
      }
      if (ui.route === "#database") render();
    } finally {
      supabaseSyncInFlight = false;
      if (supabaseSyncPending) {
        supabaseSyncPending = false;
        scheduleSupabaseAutoSync();
      }
    }
  }

  function logAction(aktor, aksi, detail) {
    ui.logs = appendActivityLog(aktor, aksi, detail);
  }

  /* ========================================================================
     TOAST, DYNAMIC ISLAND, RIPPLE, CONFETTI & COUNT-UP
     ======================================================================== */

  function showToast(message, tone = "info", duration = 3400) {
    const island = document.getElementById("dynamicIsland");
    const text = document.getElementById("islandText");
    if (island && text) {
      island.dataset.tone = tone;
      text.textContent = message;
      island.classList.add("expanded");
      clearTimeout(islandTimer);
      islandTimer = setTimeout(() => {
        island.classList.remove("expanded");
        island.dataset.tone = "info";
        text.textContent = getIdleIslandText();
      }, duration);
    }

    const stack = document.getElementById("toastStack");
    if (stack) {
      const item = document.createElement("div");
      item.className = `toast-item ${tone}`;
      item.textContent = message;
      stack.appendChild(item);
      setTimeout(() => {
        item.style.opacity = "0";
        item.style.transform = "translateY(-6px)";
        setTimeout(() => item.remove(), 220);
      }, duration);
    }
  }

  function getIdleIslandText() {
    if (ui.dosenSession && ui.route.startsWith("#dosen/")) return `Dosen: ${ui.dosenSession.nama} (${ui.dosenSession.id_dosen})`;
    if (ui.adminSession && ui.route.startsWith("#admin/")) return `Admin Keuangan (${ui.adminSession.id_admin})`;
    if (ui.pengawasSession && ui.route.startsWith("#pengawas/")) return `Pengawas: ${ui.pengawasSession.nama} (${ui.pengawasSession.id_pengawas})`;
    if (ui.mhsNim && ui.route.startsWith("#mhs/")) return `Peserta · NIM ${ui.mhsNim}`;
    return "CBT-AI · Universitas Pancasakti Tegal";
  }

  function broadcastRealtime(type, payload) {
    try {
      if (realtimeChannel) realtimeChannel.postMessage({ type, payload, at: Date.now() });
    } catch {
      // Abaikan bila browser membatasi
    }
  }

  function parseRouteHash(rawHash) {
    const clean = String(rawHash || "#login");
    const [pathPart, queryPart] = clean.split("?");
    const params = new URLSearchParams(queryPart || "");
    return { path: pathPart || "#login", params };
  }

  function hasStaffSession() {
    return Boolean(ui.dosenSession || ui.adminSession || ui.pengawasSession);
  }

  function hasAnySession() {
    return Boolean(hasStaffSession() || ui.mhsNim);
  }

  function getActiveRoleHome() {
    if (ui.dosenSession) return "#dosen/dashboard";
    if (ui.adminSession) return "#admin/verifikasi";
    if (ui.pengawasSession) return "#pengawas/monitor";
    if (ui.mhsNim) return "#mhs/ujian";
    return "#login";
  }

  function triggerRipple(btn, e) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = btn.getBoundingClientRect();
    const wave = document.createElement("span");
    wave.className = "ripple-wave";
    const size = Math.max(rect.width, rect.height);
    wave.style.width = wave.style.height = `${size}px`;
    wave.style.left = `${(e.clientX || rect.left + rect.width / 2) - rect.left - size / 2}px`;
    wave.style.top = `${(e.clientY || rect.top + rect.height / 2) - rect.top - size / 2}px`;
    btn.appendChild(wave);
    setTimeout(() => wave.remove(), 600);
  }

  function launchConfetti() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#DAE5D8", "#BFCFBB", "#8EA58C", "#738A6E", "#344C3D"];
    const pieces = Array.from({ length: 85 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 140,
      w: 7 + Math.random() * 6,
      h: 5 + Math.random() * 6,
      vx: (Math.random() - 0.5) * 4,
      vy: 3 + Math.random() * 4,
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));

    let frames = 0;
    function tick() {
      frames++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of pieces) {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      if (frames < 130) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    requestAnimationFrame(tick);
  }

  function animateCountUps() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    document.querySelectorAll("[data-countup]").forEach((el) => {
      const target = Number(el.dataset.countup);
      const decimals = Number(el.dataset.decimals || 0);
      if (Number.isNaN(target)) return;
      const start = performance.now();
      const dur = 480;
      function step(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* ========================================================================
     BADGES, SCORE RINGS, THEME & ROUTING + GUARDS
     ======================================================================== */

  function statusBayarBadge(status) {
    const s = String(status || "BELUM").toUpperCase();
    if (s === "LUNAS") return `<span class="badge badge-green">LUNAS</span>`;
    if (s === "MENUNGGU") return `<span class="badge badge-warn"><span class="pulse-dot"></span>MENUNGGU</span>`;
    if (s === "DITOLAK") return `<span class="badge badge-danger">DITOLAK</span>`;
    return `<span class="badge badge-gray">BELUM</span>`;
  }

  function predikatBadge(predikat) {
    if (predikat === "Sangat Baik") return `<span class="badge badge-green">${escapeHtml(predikat)}</span>`;
    if (predikat === "Baik") return `<span class="badge badge-info">${escapeHtml(predikat)}</span>`;
    if (predikat === "Cukup") return `<span class="badge badge-peach">${escapeHtml(predikat)}</span>`;
    return `<span class="badge badge-danger">${escapeHtml(predikat || "-")}</span>`;
  }

  function renderScoreRing(val, label) {
    const num = Math.max(0, Math.min(100, Number(val) || 0));
    const r = 50;
    const c = 2 * Math.PI * r;
    const offset = c - (num / 100) * c;
    return `
      <div class="score-ring-wrap">
        <svg width="128" height="128" viewBox="0 0 128 128" aria-label="Nilai ${num.toFixed(2)}">
          <circle cx="64" cy="64" r="${r}" fill="none" stroke="var(--green-100)" stroke-width="11" />
          <circle class="svg-grow" cx="64" cy="64" r="${r}" fill="none" stroke="var(--green-600)" stroke-width="11"
            stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" />
        </svg>
        <div class="score-ring-text">
          <div class="tabular-nums" style="font-size:23px;font-weight:700;" data-countup="${num}" data-decimals="2">${num.toFixed(2)}</div>
          <div style="font-size:11px;color:var(--text-muted);">${escapeHtml(label)}</div>
        </div>
      </div>
    `;
  }

  function navigate(hash) {
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    } else {
      handleRouteChange();
    }
  }

  /**
   * Route Guard berbasis peran dan sesi aktif.
   * Mencegah akses langsung ke halaman dosen/admin tanpa login atau ke sesi ujian tanpa LUNAS+token.
   */
  function handleRouteChange() {
    const rawHash = window.location.hash || "#login";
    const { path, params } = parseRouteHash(rawHash);
    let target = path;

    if (params.get("role") && ["mahasiswa", "dosen", "admin", "pengawas"].includes(params.get("role"))) {
      ui.loginRole = params.get("role");
    }
    if (params.get("kode")) {
      ui.exam.tokenPrefill = params.get("kode").trim().toUpperCase();
    }

    if (target.startsWith("#dosen/") && !ui.dosenSession) {
      showToast("Silakan login sebagai Dosen/Pembuat Soal terlebih dahulu", "warning");
      target = "#login";
      ui.loginRole = "dosen";
      window.history.replaceState(null, "", target);
    } else if (target.startsWith("#admin/") && !ui.adminSession) {
      showToast("Silakan login sebagai Admin Keuangan terlebih dahulu", "warning");
      target = "#login";
      ui.loginRole = "admin";
      window.history.replaceState(null, "", target);
    } else if (target.startsWith("#pengawas/") && !ui.pengawasSession) {
      showToast("Silakan login sebagai Pengawas Ujian terlebih dahulu", "warning");
      target = "#login";
      ui.loginRole = "pengawas";
      window.history.replaceState(null, "", target);
    } else if (target === "#database" && !hasStaffSession()) {
      showToast("Silakan login sebagai Dosen, Admin, atau Pengawas untuk membuka Database & Cloud", "warning");
      target = "#login";
      ui.loginRole = "dosen";
      window.history.replaceState(null, "", target);
    } else if (target === "#beranda" && !hasAnySession()) {
      target = "#login";
      window.history.replaceState(null, "", target);
    } else if (target.startsWith("#mhs/") && !ui.mhsNim) {
      if (target === "#mhs/ujian" && ui.exam.step === "running") {
        ui.exam.step = "nim";
      }
      showToast("Silakan masuk dengan NIM Peserta terlebih dahulu", "info");
      target = "#login";
      ui.loginRole = "mahasiswa";
      window.history.replaceState(null, "", target);
    }

    // Guard anti jalan pintas sesi ujian
    if (target === "#mhs/ujian" && ui.exam.step === "running") {
      const [boleh] = cekIzinUjian(ui.exam.nim, ui.data.pembayaran);
      if (!boleh || !ui.exam.ujian || ui.exam.ujian.status !== "AKTIF") {
        ui.exam.step = "nim";
        showToast("Akses ujian ditolak: wajib LUNAS & token AKTIF", "error");
      }
    }

    if (target !== "#mhs/ujian") {
      stopQrScanner();
    }

    ui.route = target;
    render();
  }

  function updateSegmentedIndicator() {
    document.querySelectorAll(".segmented-wrap").forEach((wrap) => {
      const active = wrap.querySelector(".seg-btn.active");
      const indicator = wrap.querySelector(".segmented-indicator");
      if (active && indicator) {
        indicator.style.width = `${active.offsetWidth}px`;
        indicator.style.transform = `translateX(${active.offsetLeft - 4}px)`;
      }
    });
  }

  /* ========================================================================
     NAVIGATION CHROME (SIDEBAR & FLOATING DOCK)
     ======================================================================== */

  function getMainMenuItems() {
    return [
      { hash: "#beranda", label: "Beranda", icon: "🏠", match: (r) => r === "#beranda" },
      { hash: "#dosen/dashboard", label: "Dosen/Pembuat Soal", icon: "👩‍🏫", match: (r) => r.startsWith("#dosen/") },
      { hash: "#admin/verifikasi", label: "Admin Keuangan", icon: "💳", match: (r) => r.startsWith("#admin/") },
      { hash: "#mhs/ujian", label: "Peserta Ujian", icon: "📝", match: (r) => r.startsWith("#mhs/") },
      { hash: "#pengawas/monitor", label: "Pengawas Ujian", icon: "🛡️", match: (r) => r.startsWith("#pengawas/") },
      { hash: "#database", label: "Database & Cloud", icon: "☁️", match: (r) => r === "#database" },
    ];
  }

  function getNavItems() {
    // Saat di halaman login, sembunyikan sidebar & dock agar tampilan awal benar-benar hanya login
    if (ui.route === "#login") {
      return null;
    }
    if (ui.dosenSession && (ui.route.startsWith("#dosen/") || ui.route === "#database" || ui.route === "#beranda")) {
      const pending = daftarEsaiBelumDinilai(
        ui.dosenSession.id_dosen,
        ui.data.ujian,
        ui.data.jawaban_esai
      ).length;
      return {
        roleLabel: `Dosen · ${ui.dosenSession.nama}`,
        roleSub: `ID ${ui.dosenSession.id_dosen}`,
        items: [
          { hash: "#beranda", label: "Beranda", icon: "🏠" },
          { hash: "#dosen/dashboard", label: "Dashboard", icon: "📊" },
          { hash: "#dosen/soal", label: "Bank Soal", icon: "📝" },
          { hash: "#dosen/token", label: "Jadwal dan Ruangan", icon: "🔑" },
          { hash: "#dosen/koreksi", label: "Koreksi Esai", icon: "✍️", badge: pending },
          { hash: "#dosen/statistik", label: "Rekap & Analisis", icon: "📈" },
          { hash: "#database", label: "Database & Cloud", icon: "☁️" },
          { hash: "#dosen/aktivitas", label: "Aktivitas", icon: "🕒" },
        ],
        mainMenu: [],
        switchRole: true,
        logoutFn: "dosen",
      };
    }
    if (ui.adminSession && (ui.route.startsWith("#admin/") || ui.route === "#database" || ui.route === "#beranda")) {
      const pending = Object.values(ui.data.pembayaran || {}).filter((p) => p.status === "MENUNGGU").length;
      return {
        roleLabel: ui.adminSession.nama,
        roleSub: `ID ${ui.adminSession.id_admin}`,
        items: [
          { hash: "#beranda", label: "Beranda", icon: "🏠" },
          { hash: "#admin/verifikasi", label: "Verifikasi", icon: "✅", badge: pending },
          { hash: "#admin/daftar", label: "Daftarkan", icon: "➕" },
          { hash: "#admin/data", label: "Daftar Peserta", icon: "💳" },
          { hash: "#database", label: "Database & Cloud", icon: "☁️" },
          { hash: "#admin/aktivitas", label: "Aktivitas", icon: "🕒" },
        ],
        mainMenu: [],
        switchRole: true,
        logoutFn: "admin",
      };
    }
    if (ui.pengawasSession && (ui.route.startsWith("#pengawas/") || ui.route === "#database" || ui.route === "#beranda")) {
      const totalViol = (ui.data.log_pelanggaran || []).length;
      return {
        roleLabel: `Pengawas · ${ui.pengawasSession.nama}`,
        roleSub: `ID ${ui.pengawasSession.id_pengawas}`,
        items: [
          { hash: "#beranda", label: "Beranda", icon: "🏠" },
          { hash: "#pengawas/monitor", label: "Pantau Sesi", icon: "📡" },
          { hash: "#pengawas/pelanggaran", label: "Log Pelanggaran", icon: "🚨", badge: totalViol || 0 },
          { hash: "#database", label: "Database & Cloud", icon: "☁️" },
          { hash: "#pengawas/aktivitas", label: "Aktivitas", icon: "🕒" },
        ],
        mainMenu: [],
        switchRole: true,
        logoutFn: "pengawas",
      };
    }
    if (ui.mhsNim && (ui.route.startsWith("#mhs/") || ui.route === "#beranda")) {
      return {
        roleLabel: "Peserta Ujian",
        roleSub: `NIM ${ui.mhsNim}`,
        items: [
          { hash: "#mhs/ujian", label: "Masuk & Ujian", icon: "📝" },
          { hash: "#mhs/konfirmasi", label: "Konfirmasi Bayar", icon: "💳" },
          { hash: "#mhs/nilai", label: "Lihat Nilai", icon: "🎓" },
        ],
        mainMenu: [],
        switchRole: true,
        logoutFn: null,
      };
    }
    return null;
  }

  function updateChrome() {
    const titleEl = document.getElementById("topbarTitle");
    const subEl = document.getElementById("topbarSubtitle");
    const grid = document.getElementById("workspaceGrid");
    const sidebar = document.getElementById("desktopSidebar");
    const dock = document.getElementById("bottomDock");
    const islandText = document.getElementById("islandText");

    if (islandText && !document.getElementById("dynamicIsland").classList.contains("expanded")) {
      islandText.textContent = getIdleIslandText();
    }

    const nav = getNavItems();
    if (!nav) {
      titleEl.textContent = "CBT-AI";
      subEl.textContent = "Universitas Pancasakti Tegal · GF625301";
      grid.classList.remove("with-sidebar");
      sidebar.style.display = "none";
      dock.style.display = "none";
      return;
    }

    titleEl.textContent = nav.roleLabel;
    subEl.textContent = nav.roleSub;
    grid.classList.add("with-sidebar");
    sidebar.style.display = "block";
    dock.style.display = "flex";

    sidebar.innerHTML = `
      <div class="sidebar-role-badge">
        <div style="font-size:13.5px;font-weight:700;">${escapeHtml(nav.roleLabel)}</div>
        <div class="muted" style="font-size:11.5px;">${escapeHtml(nav.roleSub)}</div>
      </div>
      ${nav.items
        .map(
          (it) => `
        <button type="button" class="sidebar-nav-btn ${(it.match ? it.match(ui.route) : ui.route === it.hash) ? "active" : ""}" data-go-hash="${it.hash}">
          <span>${it.icon} ${escapeHtml(it.label)}</span>
          ${it.badge ? `<span class="badge badge-warn">${it.badge}</span>` : ""}
        </button>
      `
        )
        .join("")}
      ${nav.mainMenu && nav.mainMenu.length
        ? `
        <div style="margin:12px 0 6px;padding-top:10px;border-top:1px solid var(--glass-stroke);font-size:11px;font-weight:700;color:var(--text-muted);letter-spacing:0.04em;text-transform:uppercase;padding-left:10px;">Menu Utama</div>
        ${nav.mainMenu
          .slice(0, 5)
          .map(
            (m) => `
          <button type="button" class="sidebar-nav-btn" data-go-hash="${m.hash}" style="min-height:38px;font-size:12.5px;padding:7px 12px;">
            <span>${m.icon} ${escapeHtml(m.label)}</span>
          </button>
        `
          )
          .join("")}
      `
        : ""
      }
      <button type="button" class="sidebar-nav-btn" id="btnSwitchRole" style="margin-top:10px;background:rgba(218,229,216,0.16);color:#FFFFFF;">🔄 Ganti Peran</button>
      ${nav.logoutFn
        ? `<button type="button" class="sidebar-nav-btn" id="btnSidebarLogout" style="margin-top:4px;color:#F2DFDE;">🚪 Simpan &amp; Keluar</button>`
        : ""
      }
    `;

    const dockItems = nav.items.slice(0, 4);
    dock.innerHTML = [
      ...dockItems.map(
        (it) => `
      <button type="button" class="dock-item ${(it.match ? it.match(ui.route) : ui.route === it.hash) ? "active" : ""}" data-go-hash="${it.hash}">
        <span style="font-size:15px;">${it.icon}</span>
        <span>${escapeHtml(it.label.split("/")[0].split(" ")[0])}${it.badge ? ` (${it.badge})` : ""}</span>
      </button>
    `
      ),
      `<button type="button" class="dock-item" id="btnDockSwitchRole"><span style="font-size:15px;">🔄</span><span>Peran</span></button>`,
    ].join("");
  }

  /* ========================================================================
     HALAMAN 0: BERANDA (KARTU PILIHAN PERAN & ALUR SINGKAT SISTEM)
     ======================================================================== */

  function renderBeranda() {
    const jmlSoal = (ui.data.bank_soal || []).length;
    const jmlRuang = (ui.data.ujian || []).length;
    const jmlPeserta = Object.keys(ui.data.pembayaran || {}).length;
    const jmlSesiAktif = (ui.data.sesi_ujian || []).filter((s) => s.status === "MENGERJAKAN").length;
    const jmlPelanggaran = (ui.data.log_pelanggaran || []).length;

    const roles = [
      {
        icon: "👩‍🏫",
        title: "Dosen / Pembuat Soal",
        badge: `${jmlSoal} Soal · ${jmlRuang} Ruang`,
        desc: "Kelola soal PG & esai, impor PDF, terbitkan Kode Ruang & QR Code, koreksi esai anonim (+ saran AI), rekap & analisis soal.",
        hash: "#dosen/dashboard",
        btn: "Masuk sebagai Dosen ›",
      },
      {
        icon: "💳",
        title: "Admin Keuangan",
        badge: `${jmlPeserta} Peserta`,
        desc: "Daftarkan peserta, cek bukti pembayaran simulasi, dan ubah status menjadi LUNAS langsung tanpa refresh halaman.",
        hash: "#admin/verifikasi",
        btn: "Masuk sebagai Admin ›",
      },
      {
        icon: "📝",
        title: "Peserta Ujian",
        badge: "Kode Ruang / QR",
        desc: "Masuk dengan Kode Ruang atau scan QR, kerjakan soal acak dengan timer & simpan otomatis, lalu lihat nilai akhir.",
        hash: "#mhs/ujian",
        btn: "Mulai / Cek Ujian ›",
      },
      {
        icon: "🛡️",
        title: "Pengawas Ujian",
        badge: `${jmlSesiAktif} Aktif · ${jmlPelanggaran} Log`,
        desc: "Pantau sesi peserta secara real-time, deteksi pindah tab/aplikasi/layar penuh, dan lihat log pelanggaran instan.",
        hash: "#pengawas/monitor",
        btn: "Masuk sebagai Pengawas ›",
      },
      {
        icon: "☁️",
        title: "Database & Cloud",
        badge: `${Object.keys(EXPECTED_HEADERS).length} Tabel Data`,
        desc: "Lihat, ekspor, dan impor PDF, backup JSON, sinkronisasi server/cloud, serta reset data dengan konfirmasi.",
        hash: "#database",
        btn: "Buka Database & Cloud ›",
      },
    ];

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">CBT-AI · Universitas Pancasakti Tegal</div>
          <h2 class="large-title">Beranda Sistem Ujian CBT</h2>
          <div class="muted">Pilih peran Anda untuk melanjutkan atau pelajari alur singkat sistem di bawah.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-go-hash="#login">Masuk Portal Login</button>
        </div>
      </div>

      <div class="glass-card hero-green-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;font-weight:600;opacity:0.9;">COMPUTER BASED TEST · REAL-TIME &amp; OFFLINE-READY</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;">Ujian Aman, Terukur, dan Mudah Dipantau dari HP maupun Laptop</div>
          </div>
          <span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">Anti-Curang · QR · AI Server</span>
        </div>
      </div>

      <div class="grid-3">
        ${roles
        .map(
          (r) => `
          <div class="glass-card interactive" style="display:flex;flex-direction:column;justify-content:space-between;">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
                <span style="font-size:28px;">${r.icon}</span>
                <span class="badge badge-green">${escapeHtml(r.badge)}</span>
              </div>
              <h3 style="margin:0 0 6px;font-size:17px;">${escapeHtml(r.title)}</h3>
              <p class="muted" style="font-size:13px;margin:0 0 14px;">${escapeHtml(r.desc)}</p>
            </div>
            <button type="button" class="btn btn-primary btn-block btn-sm" data-go-hash="${r.hash}">${escapeHtml(r.btn)}</button>
          </div>
        `
        )
        .join("")}
      </div>

      <div class="glass-card">
        <h3 style="margin:0 0 12px;font-size:16px;">Alur Singkat Sistem CBT-AI</h3>
        <div class="grid-4">
          <div class="step-box done" style="text-align:left;">
            <div style="font-weight:700;margin-bottom:3px;">1. Dosen Siapkan Soal</div>
            <div style="font-weight:400;font-size:11.5px;">Tambah manual atau impor PDF, lalu terbitkan Kode Ruang &amp; QR Code.</div>
          </div>
          <div class="step-box done" style="text-align:left;">
            <div style="font-weight:700;margin-bottom:3px;">2. Verifikasi Peserta</div>
            <div style="font-weight:400;font-size:11.5px;">Admin Keuangan mendaftarkan NIM dan memverifikasi status pembayaran LUNAS.</div>
          </div>
          <div class="step-box active" style="text-align:left;">
            <div style="font-weight:700;margin-bottom:3px;">3. Ujian &amp; Pengawasan</div>
            <div style="font-weight:400;font-size:11.5px;">Peserta masuk via Kode/QR, autosave, soal acak, dan Pengawas pantau real-time.</div>
          </div>
          <div class="step-box done" style="text-align:left;">
            <div style="font-weight:700;margin-bottom:3px;">4. Koreksi &amp; Analisis</div>
            <div style="font-weight:400;font-size:11.5px;">Koreksi esai anonim (+ saran AI server), nilai final otomatis, analisis &amp; ekspor PDF.</div>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     HALAMAN 1: PORTAL LOGIN (SPLIT-CARD GLASSMORPHISM · BG KAMPUS)
     ======================================================================== */

  function renderPortalLogin() {
    const now = Date.now();
    const isDosen = ui.loginRole === "dosen";
    const isAdmin = ui.loginRole === "admin";
    const isPengawas = ui.loginRole === "pengawas";
    const lockUntil = isDosen
      ? ui.dosenLockUntil
      : isAdmin
        ? ui.adminLockUntil
        : isPengawas
          ? ui.pengawasLockUntil
          : 0;
    const lockRem = Math.max(0, Math.ceil((lockUntil - now) / 1000));
    const attempts = isDosen
      ? ui.dosenAttempts
      : isAdmin
        ? ui.adminAttempts
        : isPengawas
          ? ui.pengawasAttempts
          : 0;
    const sisa = Math.max(0, 3 - attempts);

    const roleMeta = [
      { id: "mahasiswa", label: "Peserta Ujian", sub: "Masuk dengan NIM" },
      { id: "dosen", label: "Dosen", sub: "ID & PIN" },
      { id: "admin", label: "Admin Keuangan", sub: "ID & PIN" },
      { id: "pengawas", label: "Pengawas", sub: "ID & PIN" },
    ];

    let formHtml = "";
    if (ui.loginRole === "mahasiswa") {
      formHtml = `
        <form id="formPortalMhs" novalidate>
          <div class="field">
            <label for="portalNim">NIM Mahasiswa (10 Digit Angka)</label>
            <div class="input-wrap">
              <input id="portalNim" class="ios-input tabular-nums" maxlength="10" placeholder="Contoh: 6725301045" value="${escapeHtml(ui.mhsNim)}" required />
              <span class="input-addon-btn" style="pointer-events:none;background:transparent;" id="nimValidIcon"></span>
            </div>
            <div class="field-error" id="portalNimErr" style="display:none;"></div>
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="btnPortalSubmit">Masuk sebagai Peserta</button>
        </form>
      `;
    } else if (lockRem > 0) {
      formHtml = `
        <div class="callout danger shake" style="text-align:left;">
          <div>
            <strong>Akses Ditolak!</strong> Anda gagal login 3 kali berturut-turut.<br/>
            Akun dikunci sementara selama <strong class="tabular-nums" id="lockTimerText">${lockRem}</strong> detik.
          </div>
        </div>
      `;
    } else {
      const labelId = isDosen ? "ID Dosen" : isAdmin ? "ID Admin" : "ID Pengawas";
      const phId = isDosen ? "Masukkan ID Dosen" : isAdmin ? "Masukkan ID Admin" : "Masukkan ID Pengawas";
      const roleTitle = isDosen ? "Dosen" : isAdmin ? "Admin Keuangan" : "Pengawas Ujian";
      formHtml = `
        <form id="formPortalStaff" novalidate>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:12px;">
            <span class="muted">Batas Percobaan Login</span>
            <span class="badge ${sisa === 1 ? "badge-danger" : "badge-green"} tabular-nums">Sisa ${sisa}x</span>
          </div>
          <div class="field">
            <label for="portalStaffId">${labelId}</label>
            <input id="portalStaffId" class="ios-input" style="text-transform:uppercase;" placeholder="${phId}" required />
          </div>
          <div class="field">
            <label for="portalStaffPin">PIN</label>
            <div class="input-wrap">
              <input id="portalStaffPin" type="${ui.showPin ? "text" : "password"}" class="ios-input tabular-nums" style="padding-right:86px;" placeholder="Masukkan PIN" required />
              <button type="button" class="input-addon-btn" id="btnToggleShowPin">${ui.showPin ? "Sembunyi" : "Lihat"}</button>
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="btnPortalSubmit">
            Masuk sebagai ${roleTitle}
          </button>
          <div class="muted tabular-nums" style="margin-top:10px;font-size:12px;text-align:center;">
            ${((isDosen ? ui.data.akun_dosen : isAdmin ? ui.data.akun_admin : ui.data.akun_pengawas) || [])
              .map((a) => `<div>${escapeHtml(a.nama)} · ID: <strong>${escapeHtml(a.id_dosen || a.id_admin || a.id_pengawas)}</strong> · PIN: <strong>${escapeHtml(a.pin)}</strong></div>`)
              .join("")}
          </div>
        </form>
      `;
    }

    return `
      <section class="portal-wrap portal-wrap-split">
        <div class="portal-split">
          <div class="portal-brand-pane">
            <div class="portal-brand-head">
              <div class="portal-brand-logo">
                <img src="assets/logo-kampus.jpg" alt="Logo Universitas Pancasakti Tegal" onerror="this.style.display='none'" />
              </div>
              <div>
                <div class="portal-brand-campus">UNIVERSITAS PANCASAKTI TEGAL</div>
                <div class="portal-brand-sub">Fakultas Teknik &amp; Ilmu Komputer</div>
              </div>
            </div>

            <div class="portal-brand-body">
              <h2 class="portal-brand-title">CBT-AI</h2>
              <p class="portal-brand-desc">
                Platform ujian berbasis komputer yang aman, ringkas, dan terpantau langsung dari laptop maupun ponsel.
              </p>
              <div class="portal-feature-list">
                <div class="portal-feature-item"><span class="portal-feature-dot"></span><span>Soal PG &amp; esai teracak dengan autosave</span></div>
                <div class="portal-feature-item"><span class="portal-feature-dot"></span><span>Kode ruang, QR Code, dan koreksi anonim</span></div>
                <div class="portal-feature-item"><span class="portal-feature-dot"></span><span>Pengawasan sesi &amp; log pelanggaran real-time</span></div>
              </div>
            </div>

            <div class="portal-brand-foot">
              Proyek Akhir Dasar Pemrograman · GF625301
            </div>
          </div>

          <div class="portal-form-pane">
            <div class="portal-form-head">
              <h3>Masuk ke Sistem</h3>
              <p>Pilih peran Anda untuk melanjutkan ke dashboard.</p>
            </div>

            <div class="role-grid" role="tablist" aria-label="Pilih Peran">
              ${roleMeta
                .map(
                  (r) => `
                <button type="button" class="role-tile ${ui.loginRole === r.id ? "active" : ""}" data-login-role="${r.id}" role="tab" aria-selected="${ui.loginRole === r.id}">
                  <span class="role-tile-title">${escapeHtml(r.label)}</span>
                  <span class="role-tile-sub">${escapeHtml(r.sub)}</span>
                </button>
              `
                )
                .join("")}
            </div>

            ${formHtml}
          </div>
        </div>
        <div class="portal-note">
          Demo Proyek Akhir GF625301 · Pembayaran hanya simulasi dan seluruh akses memerlukan login sesuai peran.
        </div>
      </section>
    `;
  }

  /* ========================================================================
     HALAMAN 2: PERAN DOSEN (F1 & F2)
     ======================================================================== */

  function renderDosenRoute() {
    if (ui.route === "#dosen/dashboard") return renderDosenDashboard();
    if (ui.route === "#dosen/soal") return renderDosenBankSoal();
    if (ui.route === "#dosen/token") return renderDosenToken();
    if (ui.route === "#dosen/koreksi") return renderDosenKoreksi();
    if (ui.route === "#dosen/statistik") return renderDosenStatistik();
    if (ui.route === "#dosen/aktivitas") return renderAktivitasLog();
    return renderDosenDashboard();
  }

  function renderDosenDashboard() {
    const id = ui.dosenSession.id_dosen;
    const milikSoal = soalMilikDosen(ui.data.bank_soal, id);
    const jmlPg = milikSoal.filter((s) => s.jenis === "PG").length;
    const jmlEsai = milikSoal.filter((s) => s.jenis === "ESAI").length;
    const ujianAktif = ui.data.ujian.filter((u) => u.id_dosen === id && u.status === "AKTIF").length;
    const pendingEsai = daftarEsaiBelumDinilai(id, ui.data.ujian, ui.data.jawaban_esai).length;
    const stat = hitungStatistikKelas(id, ui.data.ujian, ui.data.rekap_nilai, "SEMUA");

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Dosen › Dashboard</div>
          <h2 class="large-title">Selamat datang, ${escapeHtml(ui.dosenSession.nama)}</h2>
        </div>
        <button class="btn btn-primary" id="btnQuickAddSoal">+ Susun Soal Baru</button>
      </div>

      <div class="glass-card hero-green-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
          <div>
            <div style="font-size:12px;font-weight:600;opacity:0.9;">Ringkasan Akademik · ID ${escapeHtml(id)}</div>
            <div style="font-size:20px;font-weight:700;margin-top:4px;">Kelola soal milik sendiri, token ujian, dan koreksi esai anonim</div>
          </div>
          <span class="badge" style="background:rgba(255,255,255,0.22);color:#fff;">F1 &amp; F2 Aktif</span>
        </div>
      </div>

      <div class="grid-4">
        <div class="glass-card interactive">
          <div class="muted" style="font-size:12px;">Soal Milik Anda</div>
          <div class="tabular-nums" style="font-size:28px;font-weight:700;margin:4px 0;" data-countup="${milikSoal.length}">${milikSoal.length}</div>
          <div class="muted" style="font-size:12px;">${jmlPg} PG · ${jmlEsai} ESAI</div>
        </div>
        <div class="glass-card interactive">
          <div class="muted" style="font-size:12px;">Ujian Aktif</div>
          <div class="tabular-nums" style="font-size:28px;font-weight:700;margin:4px 0;" data-countup="${ujianAktif}">${ujianAktif}</div>
          <div class="muted" style="font-size:12px;">Token siap dipakai</div>
        </div>
        <div class="glass-card interactive">
          <div class="muted" style="font-size:12px;">Esai Belum Dinilai</div>
          <div class="tabular-nums" style="font-size:28px;font-weight:700;margin:4px 0;" data-countup="${pendingEsai}">${pendingEsai}</div>
          <div class="muted" style="font-size:12px;">Mode koreksi anonim</div>
        </div>
        <div class="glass-card interactive">
          <div class="muted" style="font-size:12px;">Rata-rata FINAL</div>
          <div class="tabular-nums" style="font-size:28px;font-weight:700;margin:4px 0;" data-countup="${stat.avg}" data-decimals="2">${stat.avg.toFixed(2)}</div>
          <div class="muted" style="font-size:12px;">Dari ${stat.count} peserta FINAL</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <h3 style="margin:0 0 10px;font-size:16px;">Komposisi Bank Soal Saya</h3>
          ${milikSoal.length === 0
        ? `<p class="muted">Belum ada soal.</p>`
        : `
            <svg viewBox="0 0 320 90" width="100%" height="90" aria-label="Grafik komposisi soal PG dan Esai">
              <text x="0" y="20" font-size="12" fill="currentColor">Pilihan Ganda (${jmlPg})</text>
              <rect x="0" y="27" width="320" height="14" rx="7" fill="var(--green-100)"></rect>
              <rect x="0" y="27" width="${((jmlPg / milikSoal.length) * 320).toFixed(1)}" height="14" rx="7" fill="var(--green-600)"></rect>
              <text x="0" y="64" font-size="12" fill="currentColor">Esai (${jmlEsai})</text>
              <rect x="0" y="71" width="320" height="14" rx="7" fill="var(--green-100)"></rect>
              <rect x="0" y="71" width="${((jmlEsai / milikSoal.length) * 320).toFixed(1)}" height="14" rx="7" fill="var(--green-400)"></rect>
            </svg>
          `
      }
        </div>
        <div class="glass-card">
          <h3 style="margin:0 0 10px;font-size:16px;">Aksi Cepat</h3>
          <div style="display:flex;flex-direction:column;gap:8px;">
            <button class="btn btn-soft btn-block" data-go-hash="#dosen/soal">📝 Kelola Bank Soal Saya ›</button>
            <button class="btn btn-soft btn-block" data-go-hash="#dosen/token">🔑 Buat &amp; Kelola Token Ujian ›</button>
            <button class="btn btn-soft btn-block" data-go-hash="#dosen/koreksi">✍️ Koreksi Esai Menunggu (${pendingEsai}) ›</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderDosenBankSoal() {
    const milik = soalMilikDosen(ui.data.bank_soal, ui.dosenSession.id_dosen);
    let filtered = milik.filter((s) => {
      if (ui.soalFilter !== "SEMUA" && s.jenis !== ui.soalFilter) return false;
      if (ui.soalSearch && !s.pertanyaan.toLowerCase().includes(ui.soalSearch.toLowerCase())) return false;
      return true;
    });

    filtered.sort((a, b) => {
      if (ui.soalSort === "id_desc") return b.id_soal - a.id_soal;
      if (ui.soalSort === "bobot_desc") return b.bobot - a.bobot;
      if (ui.soalSort === "bobot_asc") return a.bobot - b.bobot;
      return a.id_soal - b.id_soal;
    });

    const nextId = buatIdSoalBaru(ui.data.bank_soal);
    const totalBobot = milik.reduce((acc, s) => acc + Number(s.bobot), 0);

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Dosen › Bank Soal Saya (F1)</div>
          <h2 class="large-title">Bank Soal Milik ${escapeHtml(ui.dosenSession.nama)}</h2>
          <div class="muted tabular-nums">${milik.length} soal · Total bobot ${totalBobot} · ID baru otomatis #${nextId} (max + 1)</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" id="btnTestIsolasiSoal" title="Uji Skenario F1-3 akses ID dosen lain">🔒 Uji Akses ID</button>
          <button class="btn btn-soft btn-sm" id="btnImportSoalPdf">⬆ Impor PDF</button>
          <button class="btn btn-primary" id="btnTambahSoal">+ Tambah Soal</button>
        </div>
      </div>

      <div class="glass-card" style="padding:14px;">
        <div class="grid-3" style="align-items:center;">
          <input id="inputSearchSoal" class="ios-input" placeholder="Cari pertanyaan..." value="${escapeHtml(ui.soalSearch)}" />
          <div class="segmented-wrap" style="grid-template-columns:repeat(3,1fr);margin-bottom:0;">
            <div class="segmented-indicator"></div>
            <button type="button" class="seg-btn ${ui.soalFilter === "SEMUA" ? "active" : ""}" data-soal-filter="SEMUA">Semua</button>
            <button type="button" class="seg-btn ${ui.soalFilter === "PG" ? "active" : ""}" data-soal-filter="PG">PG</button>
            <button type="button" class="seg-btn ${ui.soalFilter === "ESAI" ? "active" : ""}" data-soal-filter="ESAI">ESAI</button>
          </div>
          <select id="selectSortSoal" class="ios-select">
            <option value="id_asc" ${ui.soalSort === "id_asc" ? "selected" : ""}>Urutkan: ID Terkecil</option>
            <option value="id_desc" ${ui.soalSort === "id_desc" ? "selected" : ""}>Urutkan: ID Terbaru</option>
            <option value="bobot_desc" ${ui.soalSort === "bobot_desc" ? "selected" : ""}>Urutkan: Bobot Tertinggi</option>
            <option value="bobot_asc" ${ui.soalSort === "bobot_asc" ? "selected" : ""}>Urutkan: Bobot Terendah</option>
          </select>
        </div>
      </div>

      ${filtered.length === 0
        ? `
        <div class="glass-card" style="text-align:center;padding:34px 20px;">
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true"><circle cx="32" cy="32" r="28" fill="var(--green-100)"/><path d="M22 24h20M22 32h14M22 40h10" stroke="var(--green-600)" stroke-width="3" stroke-linecap="round"/></svg>
          <p class="muted">Belum ada soal yang cocok pada akun ${escapeHtml(ui.dosenSession.nama)}.</p>
        </div>
      `
        : filtered
          .map(
            (s) => `
          <div class="glass-card interactive">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
              <div style="display:flex;gap:6px;align-items:center;">
                <span class="badge badge-gray tabular-nums">ID #${s.id_soal}</span>
                <span class="badge ${s.jenis === "PG" ? "badge-info" : "badge-peach"}">${s.jenis}</span>
                <span class="badge badge-green tabular-nums">Bobot ${s.bobot}</span>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-soft btn-sm" data-preview-soal="${s.id_soal}">👁 Pratinjau</button>
                <button class="btn btn-soft btn-sm" data-edit-soal="${s.id_soal}">Ubah</button>
                <button class="btn btn-danger-soft btn-sm" data-del-soal="${s.id_soal}">Hapus</button>
              </div>
            </div>
            <div style="font-size:15px;font-weight:600;margin-bottom:${s.jenis === "PG" ? "10px" : "0"};">${escapeHtml(s.pertanyaan)}</div>
            ${s.jenis === "PG"
                ? `
              <div class="grid-2" style="gap:6px;">
                ${["A", "B", "C", "D"]
                  .map(
                    (h) => `
                  <div style="padding:7px 11px;border-radius:10px;font-size:13px;background:${s.kunci === h ? "var(--green-200)" : "var(--surface-muted)"};font-weight:${s.kunci === h ? "700" : "400"};">
                    ${h}. ${escapeHtml(s.opsi?.[h] || "")} ${s.kunci === h ? "✓" : ""}
                  </div>
                `
                  )
                  .join("")}
              </div>
            `
                : ""
              }
              ${isFinal
                ? `<div style="margin-top:10px;" class="no-print"><button type="button" class="btn btn-soft btn-sm" data-dl-nilai-pdf="${escapeHtml(r.token)}__${escapeHtml(r.nim)}">⬇ Unduh Laporan PDF</button></div>`
                : ""
              }
          </div>
        `
          )
          .join("")
      }
    `;
  }

  function renderDosenToken() {
    const id = ui.dosenSession.id_dosen;
    const milikUjian = ui.data.ujian.filter((u) => u.id_dosen === id);
    const milikSoal = soalMilikDosen(ui.data.bank_soal, id);
    const totalBobot = milikSoal.reduce((a, s) => a + Number(s.bobot), 0);

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Dosen › Jadwal dan Ruangan (F1)</div>
          <h2 class="large-title">Jadwal dan Ruangan</h2>
          <div class="muted tabular-nums">Terhubung ke ${milikSoal.length} soal milik Anda · Total bobot ${totalBobot}</div>
        </div>
        <button class="btn btn-primary" id="btnBuatToken">+ Buat Ruang Ujian</button>
      </div>

      ${milikUjian.length === 0
        ? `<div class="glass-card"><p class="muted">Anda belum memiliki ruang ujian. Klik <strong>+ Buat Ruang Ujian</strong>.</p></div>`
        : milikUjian
          .map((raw) => {
            const u = normalisasiRuangUjian(raw);
            return `
        <div class="glass-card interactive">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;">
            <div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
                <strong class="tabular-nums" style="font-size:19px;letter-spacing:0.06em;">${escapeHtml(u.token)}</strong>
                <span class="badge ${u.status === "AKTIF" ? "badge-green" : "badge-gray"}">${escapeHtml(u.status)}</span>
              </div>
              <div style="font-weight:600;margin-bottom:4px;">${escapeHtml(u.nama_ujian)}</div>
              <div style="display:flex;gap:6px;flex-wrap:wrap;font-size:11.5px;">
                <span class="badge badge-info tabular-nums">⏱ ${u.durasi_menit} menit</span>
                <span class="badge badge-warn tabular-nums">🚨 Maks. ${u.max_pelanggaran} pelanggaran</span>
                <span class="badge badge-gray">${u.acak_soal === "1" ? "🔀 Acak Soal" : "Urut Soal"}</span>
                <span class="badge badge-gray">${u.acak_opsi === "1" ? "🔀 Acak Opsi" : "Urut Opsi"}</span>
              </div>
              <div style="margin-top:10px;">
                <strong style="font-size:12px;">Jadwal dan Sesi (${u.jadwal_sesi.length}/3)</strong>
                ${u.jadwal_sesi.length
                  ? `<div style="display:grid;gap:5px;margin-top:5px;font-size:12px;">
                    ${u.jadwal_sesi.map((sesi, index) => `
                      <div class="muted">${escapeHtml(sesi.nama_sesi || `Sesi ${index + 1}`)} · ${escapeHtml(sesi.tanggal)} · ${escapeHtml(sesi.jam_mulai)}–${escapeHtml(sesi.jam_selesai)} · ${escapeHtml(sesi.ruangan)}</div>
                    `).join("")}
                  </div>`
                  : `<div class="muted" style="font-size:12px;margin-top:3px;">Belum ada jadwal sesi.</div>`
                }
              </div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <button class="btn btn-soft btn-sm" data-qr-token="${escapeHtml(u.token)}">📱 QR Code</button>
              <button class="btn btn-soft btn-sm" data-edit-token="${escapeHtml(u.token)}">⚙️ Atur</button>
              <button class="btn btn-soft btn-sm" data-copy-token="${escapeHtml(u.token)}">Salin Kode</button>
              <button type="button" class="ios-switch ${u.status === "AKTIF" ? "on" : ""}" data-toggle-token="${escapeHtml(u.token)}" aria-label="Aktifkan atau nonaktifkan ${escapeHtml(u.token)}"></button>
            </div>
          </div>
        </div>
      `;
          })
          .join("")
      }
    `;
  }

  function renderDosenKoreksi() {
    const id = ui.dosenSession.id_dosen;
    const belum = daftarEsaiBelumDinilai(id, ui.data.ujian, ui.data.jawaban_esai);
    const sudah = daftarEsaiSudahDinilai(id, ui.data.ujian, ui.data.jawaban_esai);
    const list = ui.koreksiTab === "belum" ? belum : sudah;

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Dosen › Koreksi Esai (F2)</div>
          <h2 class="large-title">Koreksi Jawaban Esai</h2>
        </div>
      </div>

      <div class="segmented-wrap" style="grid-template-columns:repeat(2,1fr);">
        <div class="segmented-indicator"></div>
        <button type="button" class="seg-btn ${ui.koreksiTab === "belum" ? "active" : ""}" data-koreksi-tab="belum">Menunggu Koreksi (${belum.length})</button>
        <button type="button" class="seg-btn ${ui.koreksiTab === "sudah" ? "active" : ""}" data-koreksi-tab="sudah">Sudah Dinilai (${sudah.length})</button>
      </div>

      ${list.length === 0
        ? `<div class="glass-card"><p class="muted" style="margin:0;">${ui.koreksiTab === "belum" ? "Semua jawaban esai untuk token Anda sudah dinilai." : "Belum ada esai yang dinilai."}</p></div>`
        : list
          .map((item, idx) => {
            const soal = ui.data.bank_soal.find((s) => Number(s.id_soal) === Number(item.id_soal));
            const ujian = ui.data.ujian.find((u) => u.token === item.token);
            const bobot = soal ? Number(soal.bobot) : 100;
            const key = `${item.token}__${item.nim}__${item.id_soal}`;
            const nama = (ui.data.rekap_nilai.find((r) => r.token === item.token && r.nim === item.nim) || ui.data.pembayaran.find((p) => p.nim === item.nim))?.nama || item.nim;
            return `
                  <div class="glass-card">
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                      <div style="display:flex;gap:6px;">
                        <span class="badge badge-peach">${escapeHtml(nama)}</span>
                        <span class="badge badge-gray">${escapeHtml(item.token)} · ${escapeHtml(ujian?.nama_ujian || "")}</span>
                      </div>
                      <span class="badge badge-green tabular-nums">Bobot Maks: ${bobot}</span>
                    </div>
                    <div style="font-weight:600;margin-bottom:8px;">${escapeHtml(soal ? soal.pertanyaan : "Soal #" + item.id_soal)}</div>
                    ${soal?.kunci_esai ? `<div style="font-size:12px;margin-bottom:8px;padding:8px 11px;border-radius:10px;background:var(--green-100);color:var(--green-900);"><strong>Kunci/Rubrik:</strong> ${escapeHtml(soal.kunci_esai)}</div>` : ""}
                    <div style="background:var(--surface-muted);padding:12px 14px;border-radius:14px;border-left:4px solid var(--green-600);margin-bottom:12px;font-size:14px;white-space:pre-wrap;">${escapeHtml(item.jawaban)}</div>
                    ${ui.koreksiTab === "belum"
                ? (() => {
                    return `
                      <form class="form-grade-essay" data-essay-key="${escapeHtml(key)}" data-bobot="${bobot}" novalidate>
                        <div class="grid-2">
                          <div class="field">
                            <label>Skor Akhir Dosen (Bilangan Bulat 0–${bobot})</label>
                            <input name="skor" type="text" class="ios-input tabular-nums" placeholder="0 - ${bobot}" required />
                          </div>
                          <div class="field">
                            <label>Catatan Dosen (Opsional)</label>
                            <input name="catatan" class="ios-input" placeholder="Contoh: Penjelasan sudah tepat" />
                          </div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-block">Simpan Nilai Esai</button>
                      </form>
                    `;
                  })()
                : `
                      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                        <span class="muted">Catatan: ${escapeHtml(item.catatan || "-")}</span>
                        <span class="badge badge-green tabular-nums">Skor: ${escapeHtml(item.skor)} / ${bobot}</span>
                      </div>
                    `
              }
                  </div>
                `;
          })
          .join("")
      }
    `;
  }

  function renderDosenStatistik() {
    const id = ui.dosenSession.id_dosen;
    const milikUjian = ui.data.ujian.filter((u) => u.id_dosen === id);
    const stat = hitungStatistikKelas(id, ui.data.ujian, ui.data.rekap_nilai, ui.statToken);

    const searchedRows = stat.rows.filter(
      (r) =>
        !ui.statSearch ||
        r.nim.includes(ui.statSearch) ||
        r.nama.toLowerCase().includes(ui.statSearch.toLowerCase())
    );
    const pageSize = 6;
    const totalPages = Math.max(1, Math.ceil(searchedRows.length / pageSize));
    ui.statPage = Math.min(ui.statPage, totalPages);
    const pageRows = searchedRows.slice((ui.statPage - 1) * pageSize, ui.statPage * pageSize);

    // Donut SVG segments
    const predColors = {
      "Sangat Baik": "#344C3D",
      Baik: "#738A6E",
      Cukup: "#8EA58C",
      "Perlu Perbaikan": "#D9A7A5",
    };

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Dosen › Statistik Kelas (F2)</div>
          <h2 class="large-title">Statistik Nilai FINAL</h2>
          <div class="muted">Hanya menghitung nilai berstatus FINAL dari ujian Anda.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <select id="selectStatToken" class="ios-select" style="width:auto;min-width:190px;">
            <option value="SEMUA" ${ui.statToken === "SEMUA" ? "selected" : ""}>Semua Ujian Saya</option>
            ${milikUjian.map((u) => `<option value="${escapeHtml(u.token)}" ${ui.statToken === u.token ? "selected" : ""}>${escapeHtml(u.token)} · ${escapeHtml(u.nama_ujian)}</option>`).join("")}
          </select>
          <button class="btn btn-soft" id="btnExportRekapPdf">⬇ Ekspor Rekap PDF</button>
        </div>
      </div>

      <div class="grid-4">
        <div class="glass-card"><div class="muted" style="font-size:12px;">Peserta FINAL</div><div class="tabular-nums" style="font-size:26px;font-weight:700;" data-countup="${stat.count}">${stat.count}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Rata-rata</div><div class="tabular-nums" style="font-size:26px;font-weight:700;color:var(--green-700);" data-countup="${stat.avg}" data-decimals="2">${stat.avg.toFixed(2)}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Tertinggi</div><div class="tabular-nums" style="font-size:26px;font-weight:700;" data-countup="${stat.max}" data-decimals="2">${stat.max.toFixed(2)}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Terendah</div><div class="tabular-nums" style="font-size:26px;font-weight:700;" data-countup="${stat.min}" data-decimals="2">${stat.min.toFixed(2)}</div></div>
      </div>

      ${stat.count === 0
        ? `<div class="glass-card"><p class="muted" style="margin:0;">Belum ada nilai berstatus FINAL untuk filter ini.</p></div>`
        : `
        <div class="glass-card">
          <h3 style="margin:0 0 12px;font-size:16px;">Distribusi Predikat</h3>
          ${Object.entries(stat.dist)
          .map(([label, jumlah]) => {
            const pct = stat.count ? (jumlah / stat.count) * 100 : 0;
            return `
                <div style="display:flex;align-items:center;gap:10px;margin-bottom:9px;font-size:13px;">
                  <div style="width:125px;font-weight:600;">${label}</div>
                  <div class="progress-track" style="flex:1;height:12px;">
                    <div class="progress-fill" style="width:${pct.toFixed(1)}%;background:${predColors[label]};"></div>
                  </div>
                  <div class="tabular-nums" style="width:45px;text-align:right;font-weight:700;">${jumlah}</div>
                </div>
              `;
          })
          .join("")}
        </div>

        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <strong style="font-size:15px;">Tabel Rekap FINAL</strong>
            <input id="inputStatSearch" class="ios-input" style="max-width:240px;min-height:38px;" placeholder="Cari NIM / nama..." value="${escapeHtml(ui.statSearch)}" />
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>NIM</th><th>Nama</th><th>Token</th><th>PG</th><th>Esai</th><th>Bobot</th><th>Nilai Akhir</th><th>Predikat</th><th>Detail</th></tr></thead>
              <tbody>
                ${pageRows
          .map(
            (r) => `
                  <tr>
                    <td class="tabular-nums">${escapeHtml(r.nim)}</td>
                    <td>${escapeHtml(r.nama)}</td>
                    <td><code>${escapeHtml(r.token)}</code></td>
                    <td class="tabular-nums">${escapeHtml(r.poin_pg)}</td>
                    <td class="tabular-nums">${escapeHtml(r.poin_esai)}</td>
                    <td class="tabular-nums">${escapeHtml(r.total_bobot)}</td>
                    <td class="tabular-nums"><strong>${escapeHtml(r.nilai_akhir)}</strong></td>
                    <td>${predikatBadge(r.predikat)}</td>
                    <td><button type="button" class="btn btn-soft btn-sm" data-detail-nilai="${escapeHtml(r.token)}__${escapeHtml(r.nim)}">Detail</button></td>
                  </tr>
                `
          )
          .join("")}
              </tbody>
            </table>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12.5px;">
            <span class="muted">Halaman ${ui.statPage} dari ${totalPages}</span>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-soft btn-sm" id="btnStatPrev" ${ui.statPage <= 1 ? "disabled" : ""}>‹ Prev</button>
              <button class="btn btn-soft btn-sm" id="btnStatNext" ${ui.statPage >= totalPages ? "disabled" : ""}>Next ›</button>
            </div>
          </div>
        </div>
      `
      }

      ${(() => {
        const analisis = hitungAnalisisButirPg(
          id,
          ui.data.ujian,
          ui.data.bank_soal,
          ui.data.detail_jawaban_pg || [],
          ui.statToken
        );
        const hasAttempt = analisis.some((a) => a.total > 0);
        return `
        <div class="glass-card">
          <h3 style="margin:0 0 6px;font-size:16px;">Analisis Butir Soal PG Paling Sering Salah</h3>
          <div class="muted" style="font-size:12.5px;margin-bottom:12px;">Diurutkan dari persentase salah tertinggi agar dosen mudah mengidentifikasi materi tersulit.</div>
          ${!hasAttempt
            ? `<p class="muted" style="margin:0;">Belum ada data jawaban PG yang tercatat dari sesi ujian baru untuk filter ini. Mulai sesi ujian peserta untuk melihat analisis otomatis.</p>`
            : `
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr><th>ID</th><th>Pertanyaan</th><th>Kunci</th><th>Benar</th><th>Salah</th><th>% Salah</th></tr></thead>
                <tbody>
                  ${analisis.map((a) => `
                    <tr>
                      <td class="tabular-nums">#${a.id_soal}</td>
                      <td style="white-space:normal;min-width:220px;">${escapeHtml(a.pertanyaan)}</td>
                      <td><span class="badge badge-green">${escapeHtml(a.kunci)}</span></td>
                      <td class="tabular-nums">${a.benar}</td>
                      <td class="tabular-nums"><strong>${a.salah}</strong></td>
                      <td style="min-width:140px;">
                        <div style="display:flex;align-items:center;gap:8px;">
                          <div class="progress-track" style="flex:1;height:8px;"><div class="progress-fill" style="width:${a.pctSalah.toFixed(0)}%;background:${a.pctSalah >= 50 ? "var(--danger-line)" : "var(--sage-moss)"};"></div></div>
                          <span class="tabular-nums" style="font-weight:700;font-size:12px;">${a.pctSalah.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `
          }
        </div>
        `;
      })()}
    `;
  }

  /* ========================================================================
     HALAMAN 3: PERAN ADMIN KEUANGAN (F3)
     ======================================================================== */

  function renderAdminRoute() {
    if (ui.route === "#admin/daftar") return renderAdminDaftar();
    if (ui.route === "#admin/data") return renderAdminDataBayar();
    if (ui.route === "#admin/aktivitas") return renderAktivitasLog();
    return renderAdminVerifikasi();
  }

  function renderAdminBanner() {
    return `
      <div class="callout warn">
        <span>⚠️</span>
        <div><strong>Pembayaran hanya simulasi:</strong> Jangan pernah meminta atau menyimpan nomor rekening, nomor kartu, atau PIN bank asli.</div>
      </div>
    `;
  }

  function renderAdminVerifikasi() {
    const antrean = Object.values(ui.data.pembayaran || {}).filter((p) => p.status === "MENUNGGU");
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Admin Keuangan › Verifikasi Pembayaran (F3)</div>
          <h2 class="large-title">Antrean Verifikasi (${antrean.length})</h2>
        </div>
      </div>
      ${renderAdminBanner()}
      ${antrean.length === 0
        ? `<div class="glass-card"><p class="muted" style="margin:0;">Tidak ada konfirmasi pembayaran berstatus MENUNGGU.</p></div>`
        : antrean
          .map(
            (p) => `
        <div class="glass-card interactive">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <div style="font-size:16.5px;font-weight:700;">${escapeHtml(p.nama)}</div>
              <div class="muted tabular-nums">NIM ${escapeHtml(p.nim)} · Nominal ${formatRupiah(p.nominal)}</div>
              <div class="muted" style="font-size:12.5px;margin-top:4px;">Kode Bukti: <code>${escapeHtml(p.kode_bukti)}</code> · Waktu: ${escapeHtml(p.waktu_konfirmasi)}</div>
            </div>
            ${statusBayarBadge(p.status)}
          </div>
          <div style="margin-bottom:12px;">${renderPaymentProof(p)}</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" style="flex:1;" data-verify-nim="${escapeHtml(p.nim)}" data-verify-status="LUNAS">✓ Verifikasi LUNAS</button>
            <button class="btn btn-danger-soft" style="flex:1;" data-verify-nim="${escapeHtml(p.nim)}" data-verify-status="DITOLAK">✕ Tolak (DITOLAK)</button>
          </div>
        </div>
      `
          )
          .join("")
      }
    `;
  }

  function renderAdminDaftar() {
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Admin Keuangan › Daftarkan Peserta (F3)</div>
          <h2 class="large-title">Daftarkan Peserta Baru</h2>
        </div>
      </div>
      ${renderAdminBanner()}
      <div class="glass-card">
        <form id="formDaftarPeserta" novalidate>
          <div class="field">
            <label for="inputPesertaNim">NIM Mahasiswa (10 Digit Angka, Unik)</label>
            <input id="inputPesertaNim" class="ios-input tabular-nums" maxlength="10" placeholder="Contoh: 6725301070" required />
          </div>
          <div class="field">
            <label for="inputPesertaNama">Nama Lengkap Mahasiswa</label>
            <input id="inputPesertaNama" class="ios-input" placeholder="Contoh: Raka Pratama" required />
          </div>
          <div class="field">
            <label for="inputPesertaKelas">Kelas</label>
            <input id="inputPesertaKelas" class="ios-input" placeholder="Contoh: A" required />
          </div>
          <div class="field">
            <label for="inputPesertaProdi">Program Studi</label>
            <input id="inputPesertaProdi" class="ios-input" placeholder="Contoh: Informatika" required />
          </div>
          <div class="field">
            <label for="inputPesertaNominal">Nominal Biaya Ujian (Simulasi)</label>
            <input id="inputPesertaNominal" type="number" min="1" class="ios-input tabular-nums" value="50000" required />
          </div>
          <button type="submit" class="btn btn-primary btn-block">Daftarkan dengan Status BELUM</button>
        </form>
      </div>
    `;
  }

  function renderAdminDataBayar() {
    const all = Object.values(ui.data.pembayaran || {});
    const counts = {
      BELUM: all.filter((p) => p.status === "BELUM").length,
      MENUNGGU: all.filter((p) => p.status === "MENUNGGU").length,
      LUNAS: all.filter((p) => p.status === "LUNAS").length,
      DITOLAK: all.filter((p) => p.status === "DITOLAK").length,
    };

    let filtered = all.filter((p) => {
      if (ui.bayarFilter !== "SEMUA" && p.status !== ui.bayarFilter) return false;
      if (
        ui.bayarSearch &&
        !p.nim.includes(ui.bayarSearch) &&
        !p.nama.toLowerCase().includes(ui.bayarSearch.toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) =>
      ui.bayarSort === "nim_asc" ? a.nim.localeCompare(b.nim) : a.nama.localeCompare(b.nama)
    );
    const pageSize = 8;
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    ui.bayarPage = Math.min(ui.bayarPage, totalPages);
    const pageRows = filtered.slice((ui.bayarPage - 1) * pageSize, ui.bayarPage * pageSize);

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Admin Keuangan › Data Pembayaran (F3)</div>
          <h2 class="large-title">Data Pembayaran Mahasiswa</h2>
        </div>
      </div>
      ${renderAdminBanner()}

      <div class="grid-4">
        <div class="glass-card"><div class="muted" style="font-size:12px;">BELUM</div><div class="tabular-nums" style="font-size:24px;font-weight:700;">${counts.BELUM}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">MENUNGGU</div><div class="tabular-nums" style="font-size:24px;font-weight:700;">${counts.MENUNGGU}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">LUNAS</div><div class="tabular-nums" style="font-size:24px;font-weight:700;color:var(--green-700);">${counts.LUNAS}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">DITOLAK</div><div class="tabular-nums" style="font-size:24px;font-weight:700;color:var(--danger-text);">${counts.DITOLAK}</div></div>
      </div>

      <div class="glass-card" style="padding:14px;">
        <div class="grid-2" style="margin-bottom:10px;">
          <input id="inputSearchBayar" class="ios-input" placeholder="Cari NIM atau nama..." value="${escapeHtml(ui.bayarSearch)}" />
          <select id="selectBayarSort" class="ios-select">
            <option value="nama_asc" ${ui.bayarSort === "nama_asc" ? "selected" : ""}>Urutkan: Nama A–Z</option>
            <option value="nim_asc" ${ui.bayarSort === "nim_asc" ? "selected" : ""}>Urutkan: NIM</option>
          </select>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${["SEMUA", "BELUM", "MENUNGGU", "LUNAS", "DITOLAK"]
        .map(
          (st) => `<button type="button" class="btn btn-sm ${ui.bayarFilter === st ? "btn-primary" : "btn-soft"}" data-bayar-filter="${st}">${st}</button>`
        )
        .join("")}
        </div>
      </div>

      <div class="glass-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>NIM</th><th>Nama</th><th>Kelas</th><th>Program Studi</th><th>Nominal</th><th>Kode Bukti</th><th>Waktu Konfirmasi</th><th>Status</th><th>Aksi Cepat</th></tr></thead>
            <tbody>
              ${pageRows.length === 0
        ? `<tr><td colspan="9" class="muted">Tidak ada data yang cocok.</td></tr>`
        : pageRows
          .map(
            (p) => `
                <tr data-pay-row="${escapeHtml(p.nim)}">
                  <td class="tabular-nums">${escapeHtml(p.nim)}</td>
                  <td><strong>${escapeHtml(p.nama)}</strong></td>
                  <td>${escapeHtml(p.kelas || "-")}</td>
                  <td>${escapeHtml(p.prodi || "-")}</td>
                  <td class="tabular-nums">${formatRupiah(p.nominal)}</td>
                  <td><code>${escapeHtml(p.kode_bukti || "-")}</code></td>
                  <td class="tabular-nums">${escapeHtml(p.waktu_konfirmasi || "-")}</td>
                  <td data-pay-badge="${escapeHtml(p.nim)}">${statusBayarBadge(p.status)}</td>
                  <td>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;">
                      <button type="button" class="btn btn-soft btn-sm" data-inspect-pay="${escapeHtml(p.nim)}">Cek Bukti</button>
                      ${p.status !== "LUNAS"
                ? `<button type="button" class="btn btn-primary btn-sm" data-instant-lunas="${escapeHtml(p.nim)}">✓ LUNAS</button>`
                : ""
              }
                      ${p.status === "MENUNGGU"
                ? `<button type="button" class="btn btn-danger-soft btn-sm" data-instant-tolak="${escapeHtml(p.nim)}">Tolak</button>`
                : ""
              }
                      <button type="button" class="btn btn-danger-soft btn-sm" data-delete-peserta="${escapeHtml(p.nim)}">Hapus Akun</button>
                    </div>
                  </td>
                </tr>
              `
          )
          .join("")
      }
            </tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12.5px;">
          <span class="muted">Halaman ${ui.bayarPage} dari ${totalPages}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-soft btn-sm" id="btnBayarPrev" ${ui.bayarPage <= 1 ? "disabled" : ""}>‹ Prev</button>
            <button class="btn btn-soft btn-sm" id="btnBayarNext" ${ui.bayarPage >= totalPages ? "disabled" : ""}>Next ›</button>
          </div>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     HALAMAN 4: PERAN MAHASISWA (F3 + F1 + F2)
     ======================================================================== */

  function renderMahasiswaRoute() {
    if (ui.route === "#mhs/ujian") return renderMhsUjian();
    if (ui.route === "#mhs/nilai") return renderMhsNilai();
    return renderMhsKonfirmasi();
  }

  function renderMhsKonfirmasi() {
    const nimVal = ui.mhsNim;
    const peserta = nimVal ? cariDataBayar(nimVal, ui.data.pembayaran) : null;
    const st = (peserta?.status || "").toUpperCase();

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Mahasiswa › Konfirmasi Pembayaran (F3)</div>
          <h2 class="large-title">Konfirmasi Pembayaran</h2>
        </div>
      </div>

      <div class="callout warn">
        <span>⚠️</span>
        <div><strong>Simulasi — bukti gambar tersimpan di bucket Supabase publik dan siapa pun yang memiliki URL dapat melihatnya.</strong> Jangan unggah bukti atau data keuangan asli. Gunakan gambar fiktif (JPG, PNG, atau WebP, maksimal 5 MB).</div>
      </div>

      <div class="glass-card">
        <div class="field">
          <label for="inputKonfNim">NIM Mahasiswa (10 Digit)</label>
          <div style="display:flex;gap:8px;">
            <input id="inputKonfNim" class="ios-input tabular-nums" maxlength="10" placeholder="Contoh: 6725301050" value="${escapeHtml(nimVal)}" />
            <button type="button" id="btnCekNimKonf" class="btn btn-primary">Cek Status</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${Object.values(ui.data.pembayaran || {})
        .map(
          (p) => `<button type="button" class="btn btn-soft btn-sm" data-quick-nim="${escapeHtml(p.nim)}">${escapeHtml(p.nama.split(" ")[0])} (${escapeHtml(p.status)})</button>`
        )
        .join("")}
        </div>
      </div>

      ${nimVal && !/^\d{10}$/.test(nimVal)
        ? `<div class="callout danger">NIM harus tepat 10 digit angka.</div>`
        : ""
      }

      ${nimVal && /^\d{10}$/.test(nimVal) && !peserta
        ? `<div class="callout danger">NIM <strong>${escapeHtml(nimVal)}</strong> belum terdaftar. Hubungi Admin Keuangan untuk mendaftarkan peserta.</div>`
        : ""
      }

      ${peserta
        ? `
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;">
            <div>
              <div style="font-size:17px;font-weight:700;">${escapeHtml(peserta.nama)}</div>
              <div class="muted tabular-nums">NIM ${escapeHtml(peserta.nim)} · Biaya ${formatRupiah(peserta.nominal)}</div>
            </div>
            ${statusBayarBadge(st)}
          </div>

          <div class="stepper">
            <div class="step-box done">1. Terdaftar (BELUM)</div>
            <div class="step-box ${st === "MENUNGGU" ? "active" : st === "LUNAS" ? "done" : st === "DITOLAK" ? "rejected" : ""}">2. Konfirmasi</div>
            <div class="step-box ${st === "LUNAS" ? "done" : st === "DITOLAK" ? "rejected" : ""}">3. ${st === "DITOLAK" ? "DITOLAK" : "LUNAS"}</div>
          </div>

          ${st === "LUNAS"
          ? `
                <div class="callout green">Pembayaran Anda sudah terverifikasi LUNAS (<code>${escapeHtml(peserta.kode_bukti)}</code>).</div>
                  ${peserta.bukti_pembayaran ? `<div style="margin:12px 0;">${renderPaymentProof(peserta)}</div>` : ""}
                <button type="button" class="btn btn-primary btn-block" data-go-hash="#mhs/ujian">Lanjut ke Mulai Ujian ›</button>
              `
          : st === "MENUNGGU"
            ? `
                <div class="callout warn" style="margin-bottom:0;">
                  Kode bukti <code>${escapeHtml(peserta.kode_bukti)}</code> dikirim pada ${escapeHtml(peserta.waktu_konfirmasi)}. Sedang menunggu verifikasi Admin Keuangan.
                </div>
                ${peserta.bukti_pembayaran ? `<div style="margin-top:12px;">${renderPaymentProof(peserta)}</div>` : ""}
              `
            : `
                ${st === "DITOLAK"
              ? `<div class="callout danger">Bukti pembayaran sebelumnya (<code>${escapeHtml(peserta.kode_bukti)}</code>) ditolak admin. Silakan konfirmasi ulang.</div>`
              : ""
            }
                <form id="formKonfirmasiBayar" novalidate>
                  <div class="field">
                    <label for="inputKodeBukti">Kode Bukti Bayar Fiktif</label>
                    <input id="inputKodeBukti" class="ios-input" placeholder="Misal: TRX-0002" required />
                  </div>
                  <div class="field">
                    <label for="inputBuktiPembayaran">Upload Foto Bukti Pembayaran</label>
                    <input id="inputBuktiPembayaran" class="ios-input" type="file" accept="image/jpeg,image/png,image/webp" required />
                    <div id="labelNamaBukti" class="muted" style="font-size:12px;margin-top:6px;">Pilih gambar JPG, PNG, atau WebP (maksimal 5 MB).</div>
                  </div>
                  <button type="submit" class="btn btn-primary btn-block">Kirim Konfirmasi Pembayaran</button>
                </form>
              `
        }
        </div>
      `
        : ""
      }
    `;
  }

  function renderMhsUjian() {
    const ex = ui.exam;
    if (ex.step === "running") return renderMhsExamRunning();
    if (ex.step === "result") return renderMhsExamResult();

    if (ex.step === "token") {
      const sisa = Math.max(0, 3 - ex.tokenAttempts);
      return `
        <div class="page-header">
          <div>
            <div class="breadcrumb">Mahasiswa › Validasi Token Ujian (F1)</div>
            <h2 class="large-title">Masukkan Token Ujian</h2>
          </div>
        </div>
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <div>
              <strong>${escapeHtml(ex.peserta.nama)}</strong>
              <div class="muted tabular-nums">NIM ${escapeHtml(ex.nim)}</div>
            </div>
            <span class="badge badge-green">LUNAS ✓</span>
          </div>
          <div class="callout green">Pembayaran terverifikasi. Silakan lanjut ke token ujian (Sisa percobaan: <strong class="tabular-nums">${sisa}x</strong>).</div>
          ${ex.tokenLocked
          ? `
                <div class="callout danger shake"><strong>Akses ditolak!</strong> Salah memasukkan token 3 kali. Sesi ujian tidak dapat dimulai.</div>
                <button type="button" id="btnResetExamGate" class="btn btn-soft btn-block">Kembali ke Pemeriksaan NIM</button>
              `
          : `
                <form id="formTokenUjian" novalidate>
                  <div class="field">
                    <label for="inputTokenUjian">Kode Ruang / Token Ujian (6–10 Karakter)</label>
                    <div style="display:flex;gap:8px;">
                      <input id="inputTokenUjian" class="ios-input" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;" placeholder="Contoh: DPUTS01" value="${escapeHtml(ex.tokenPrefill || "")}" required />
                      <button type="button" id="btnScanQr" class="btn btn-soft">📷 Scan QR</button>
                    </div>
                  </div>
                  <div style="display:flex;gap:8px;">
                    <button type="button" id="btnResetExamGate" class="btn btn-soft">Ganti NIM</button>
                    <button type="submit" class="btn btn-primary" style="flex:1;">Mulai Kerjakan Soal</button>
                  </div>
                </form>
              `
        }
        </div>
      `;
    }

    // Step NIM — Gerbang cekIzinUjian SEBELUM token diminta!
    let izin = null;
    if (ui.mhsNim && /^\d{10}$/.test(ui.mhsNim)) {
      izin = cekIzinUjian(ui.mhsNim, ui.data.pembayaran);
    }

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Mahasiswa › Gerbang Mulai Ujian (F3)</div>
          <h2 class="large-title">Mulai Ujian</h2>
        </div>
      </div>

      <div class="glass-card">
        <p class="muted" style="margin-top:0;">Pemeriksaan status pembayaran (<strong>LUNAS</strong>) dilakukan sebelum token ujian diminta.</p>
        <form id="formCekIzinUjian" novalidate>
          <div class="field">
            <label for="inputExamNim">NIM Mahasiswa (10 Digit)</label>
            <input id="inputExamNim" class="ios-input tabular-nums" maxlength="10" placeholder="Contoh: 6725301065" value="${escapeHtml(ui.mhsNim)}" required />
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
            ${Object.values(ui.data.pembayaran || {})
        .map(
          (p) => `<button type="button" class="btn btn-soft btn-sm" data-quick-exam-nim="${escapeHtml(p.nim)}">${escapeHtml(p.nama.split(" ")[0])} (${escapeHtml(p.status)})</button>`
        )
        .join("")}
          </div>
          <button type="submit" class="btn btn-primary btn-block">Periksa Status Pembayaran</button>
        </form>
      </div>

      ${izin && !izin[0]
        ? `
        <div class="glass-card">
          <div class="callout danger">${escapeHtml(izin[1])}</div>
          <button type="button" class="btn btn-soft btn-block" data-go-hash="#mhs/konfirmasi">Buka Konfirmasi Pembayaran ›</button>
        </div>
      `
        : ""
      }
    `;
  }

  function formatTimer(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }

  function renderMhsExamRunning() {
    const ex = ui.exam;
    const soal = ex.soalList[ex.currentIndex];
    const total = ex.soalList.length;
    const answeredCount = ex.soalList.filter((s) =>
      s.jenis === "PG" ? Boolean(ex.pgAnswers[s.id_soal]) : Boolean((ex.esaiAnswers[s.id_soal] || "").trim())
    ).length;
    const pct = total ? (answeredCount / total) * 100 : 0;
    const isFlagged = Boolean(ex.flagged[soal.id_soal]);
    const isFs = Boolean(document.fullscreenElement);
    const optionOrder = (ex.optionOrderMap && ex.optionOrderMap[soal.id_soal]) || ["A", "B", "C", "D"];
    const displayLetters = ["A", "B", "C", "D"];

    return `
      ${ex.violations > 0
        ? `<div class="callout danger" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>⚠️ Peringatan Pelanggaran (${ex.violations}/${ex.maxViolations}):</strong> Jangan berpindah tab, aplikasi, atau keluar dari layar penuh. Pada pelanggaran ke-${ex.maxViolations}, jawaban otomatis dikumpulkan.</div>
          </div>`
        : ""
      }

      ${!isFs
        ? `<div class="callout warn" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div><strong>Mode Layar Penuh Disarankan:</strong> Aktifkan layar penuh agar terhindar dari catatan pelanggaran.</div>
            <button type="button" class="btn btn-primary btn-sm" id="btnEnterFullscreen">⛶ Masuk Layar Penuh</button>
          </div>`
        : ""
      }

      <div class="glass-card" style="padding:14px 16px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:8px;">
          <div>
            <strong style="font-size:16px;">${escapeHtml(ex.ujian.nama_ujian)}</strong>
            <div class="muted tabular-nums" style="font-size:12px;">
              Kode ${escapeHtml(ex.ujian.token)} · Terjawab ${answeredCount}/${total}
              ${ex.lastSavedAt ? `· Autosave ${escapeHtml(ex.lastSavedAt)}` : ""}
            </div>
          </div>
          <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
            <span class="badge ${ex.violations > 0 ? "badge-danger" : "badge-gray"} tabular-nums" id="examViolBadge">⚠️ ${ex.violations}/${ex.maxViolations}</span>
            <span class="badge ${ex.secondsLeft < 120 ? "badge-danger" : "badge-green"} tabular-nums" id="examTimerBadge">⏱ ${formatTimer(ex.secondsLeft)}</span>
            <button type="button" class="btn btn-danger-soft btn-sm" id="btnLeaveExam">Keluar</button>
          </div>
        </div>
        <div class="progress-track" style="margin-bottom:10px;"><div class="progress-fill" style="width:${pct.toFixed(1)}%;"></div></div>
        <div class="q-grid">
          ${ex.soalList
        .map((s, idx) => {
          const ans = s.jenis === "PG" ? Boolean(ex.pgAnswers[s.id_soal]) : Boolean((ex.esaiAnswers[s.id_soal] || "").trim());
          const flg = Boolean(ex.flagged[s.id_soal]);
          const cls = idx === ex.currentIndex ? "current" : flg ? "flagged" : ans ? "answered" : "";
          return `<button type="button" class="q-pill ${cls}" data-jump-q="${idx}">${idx + 1}</button>`;
        })
        .join("")}
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:9px;font-size:11px;color:var(--text-muted);">
          <span>■ Aktif</span>
          <span style="color:var(--green-700);">■ Sudah Dijawab</span>
          <span style="color:var(--warn-text);">■ Ragu-ragu</span>
          <span>□ Belum Dijawab</span>
        </div>
      </div>

      <div class="glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
          <div style="display:flex;gap:6px;">
            <span class="badge ${soal.jenis === "PG" ? "badge-info" : "badge-peach"}">Soal ${ex.currentIndex + 1} · ${soal.jenis}</span>
            <span class="badge badge-green tabular-nums">Bobot ${soal.bobot}</span>
          </div>
          <button type="button" class="btn btn-sm ${isFlagged ? "btn-warn-soft" : "btn-soft"}" id="btnToggleFlag">
            ${isFlagged ? "⚑ Ditandai Ragu" : "⚐ Tandai Ragu"}
          </button>
        </div>

        <div style="font-size:16px;font-weight:600;line-height:1.5;margin-bottom:16px;">${escapeHtml(soal.pertanyaan)}</div>

        ${soal.jenis === "PG"
        ? optionOrder
          .map(
            (origKey, i) => `
              <div class="pg-choice ${ex.pgAnswers[soal.id_soal] === origKey ? "selected" : ""}" data-choose-pg="${origKey}" role="button" tabindex="0">
                <div class="pg-letter">${displayLetters[i]}</div>
                <div style="font-size:14.5px;font-weight:500;">${escapeHtml(soal.opsi[origKey] || "")}</div>
              </div>
            `
          )
          .join("")
        : `
              <div class="field" style="margin-bottom:0;">
                <label for="inputEssayAnswer">
                  <span>Jawaban Esai (Wajib Diisi)</span>
                  <span class="muted tabular-nums" id="essayCharCount">${(ex.esaiAnswers[soal.id_soal] || "").length} karakter</span>
                </label>
                <textarea id="inputEssayAnswer" class="ios-textarea" rows="5" placeholder="Ketik jawaban Anda...">${escapeHtml(ex.esaiAnswers[soal.id_soal] || "")}</textarea>
              </div>
            `
      }
      </div>

      <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <button type="button" id="btnPrevQ" class="btn btn-soft" ${ex.currentIndex === 0 ? "disabled" : ""}>‹ Sebelumnya</button>
        <div style="display:flex;gap:8px;">
          ${ex.currentIndex < total - 1 ? `<button type="button" id="btnNextQ" class="btn btn-primary">Berikutnya ›</button>` : ""}
          <button type="button" id="btnSubmitExam" class="btn btn-primary">Kumpulkan Ujian ✓</button>
        </div>
      </div>
    `;
  }

  function renderMhsExamResult() {
    const r = ui.exam.lastResult;
    const isFinal = r.status_nilai === "FINAL";
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Mahasiswa › Hasil Pengerjaan</div>
          <h2 class="large-title">Ujian Selesai</h2>
        </div>
      </div>
      <div class="glass-card">
        <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;">
          ${isFinal
        ? renderScoreRing(r.nilai_akhir, "Nilai Akhir")
        : `<div style="width:92px;height:92px;border-radius:26px;background:var(--warn-soft);color:var(--warn-text);display:grid;place-items:center;font-size:34px;">⏳</div>`
      }
          <div style="flex:1;min-width:200px;">
            <span class="badge ${isFinal ? "badge-green" : "badge-peach"}">${escapeHtml(r.status_nilai)}</span>
            <h3 style="margin:6px 0 4px;">${escapeHtml(r.nama)} · Token <code>${escapeHtml(r.token)}</code></h3>
            ${isFinal
        ? `<div class="muted">Predikat: ${predikatBadge(r.predikat)} · Total Bobot ${escapeHtml(r.total_bobot)}</div>`
        : `<div class="muted">Skor PG sementara: <strong class="tabular-nums">${escapeHtml(r.poin_pg)}</strong> (dari total bobot ${escapeHtml(r.total_bobot)}).<br/>Nilai esai sedang dikoreksi dosen.</div>`
      }
          </div>
        </div>
        <div style="display:flex;gap:8px;margin-top:16px;">
          <button type="button" class="btn btn-primary" style="flex:1;" data-go-hash="#mhs/nilai">Buka Halaman Lihat Nilai</button>
          <button type="button" class="btn btn-soft" id="btnResetExamGate">Ujian Lain</button>
        </div>
      </div>
    `;
  }

  function renderMhsNilai() {
    const nimVal = ui.mhsNim;
    const list = nimVal ? ui.data.rekap_nilai.filter((r) => r.nim === nimVal) : [];
    const hasFinal = list.some((r) => r.status_nilai === "FINAL");

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Mahasiswa › Lihat Nilai (F2)</div>
          <h2 class="large-title">Hasil &amp; Nilai Ujian</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${hasFinal ? `<button type="button" class="btn btn-primary no-print" id="btnDownloadAllNilaiPdf">⬇ Unduh Nilai PDF</button>` : ""}
          ${hasFinal ? `<button type="button" class="btn btn-soft no-print" onclick="window.print()">🖨 Cetak</button>` : ""}
        </div>
      </div>

      <div class="glass-card no-print">
        <div class="field" style="margin-bottom:10px;">
          <label for="inputNilaiNim">NIM Mahasiswa (10 Digit)</label>
          <div style="display:flex;gap:8px;">
            <input id="inputNilaiNim" class="ios-input tabular-nums" maxlength="10" placeholder="Contoh: 6725301045" value="${escapeHtml(nimVal)}" />
            <button type="button" id="btnCariNilai" class="btn btn-primary">Lihat</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${ui.data.rekap_nilai
        .map((r) => `<button type="button" class="btn btn-soft btn-sm" data-quick-nilai-nim="${escapeHtml(r.nim)}">${escapeHtml(r.nama)} (${escapeHtml(r.status_nilai)})</button>`)
        .join("")}
        </div>
      </div>

      ${nimVal && list.length === 0
        ? `<div class="glass-card"><p class="muted" style="margin:0;">Belum ada riwayat ujian untuk NIM <strong>${escapeHtml(nimVal)}</strong>.</p></div>`
        : ""
      }

      ${list
        .map((r) => {
          const ujian = ui.data.ujian.find((u) => u.token === r.token);
          const isFinal = r.status_nilai === "FINAL";
          const esaiList = ui.data.jawaban_esai.filter((e) => e.token === r.token && e.nim === r.nim);
          return `
            <div class="glass-card">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
                <div>
                  <strong style="font-size:17px;">${escapeHtml(ujian?.nama_ujian || r.token)}</strong>
                  <div class="muted tabular-nums" style="font-size:12.5px;">NIM ${escapeHtml(r.nim)} (${escapeHtml(r.nama)}) · Token <code>${escapeHtml(r.token)}</code> · Selesai ${escapeHtml(r.waktu_selesai)}</div>
                </div>
                <span class="badge ${isFinal ? "badge-green" : "badge-peach"}">${escapeHtml(r.status_nilai)}</span>
              </div>

              ${!isFinal
              ? `
                <div class="callout warn" style="margin-bottom:0;">
                  <div>
                    <strong>Nilai esai sedang dikoreksi dosen.</strong><br/>
                    Skor PG sementara Anda: <strong class="tabular-nums">${escapeHtml(r.poin_pg)}</strong> dari total bobot <strong class="tabular-nums">${escapeHtml(r.total_bobot)}</strong>. Nilai akhir hanya tampil setelah berstatus FINAL.
                  </div>
                </div>
              `
              : `
                <div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap;margin-bottom:12px;">
                  ${renderScoreRing(r.nilai_akhir, "Nilai Akhir")}
                  <div style="flex:1;min-width:200px;">
                    <div style="margin-bottom:10px;">Predikat: ${predikatBadge(r.predikat)}</div>
                    <div class="grid-3">
                      <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11.5px;">Poin PG</div><strong class="tabular-nums">${escapeHtml(r.poin_pg)}</strong></div>
                      <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11.5px;">Poin Esai</div><strong class="tabular-nums">${escapeHtml(r.poin_esai)}</strong></div>
                      <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11.5px;">Total Bobot</div><strong class="tabular-nums">${escapeHtml(r.total_bobot)}</strong></div>
                    </div>
                  </div>
                </div>
                ${esaiList.length > 0
                ? `
                  <div style="font-size:12px;font-weight:700;color:var(--text-secondary);margin-bottom:6px;">CATATAN KOREKSI DOSEN</div>
                  ${esaiList
                  .map((e) => {
                    const soal = ui.data.bank_soal.find((s) => Number(s.id_soal) === Number(e.id_soal));
                    return `
                        <div style="background:var(--surface-muted);padding:10px 12px;border-radius:12px;margin-bottom:6px;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                          <div>
                            <div style="font-weight:600;font-size:13px;">${escapeHtml(soal?.pertanyaan || "Soal #" + e.id_soal)}</div>
                            <div class="muted" style="font-size:12px;">Catatan: ${escapeHtml(e.catatan || "Tidak ada catatan")}</div>
                          </div>
                          <span class="badge badge-green tabular-nums">Skor ${escapeHtml(e.skor)} / ${soal?.bobot || "-"}</span>
                        </div>
                      `;
                  })
                  .join("")}
                `
                : ""
              }
              ${isFinal
                ? `<div style="margin-top:10px;" class="no-print"><button type="button" class="btn btn-soft btn-sm" data-dl-nilai-pdf="${escapeHtml(r.token)}__${escapeHtml(r.nim)}">⬇ Unduh Laporan PDF</button></div>`
                : ""
              }
              `
            }
            </div>
          `;
        })
        .join("")}
    `;
  }

  /* ========================================================================
     HALAMAN 5: PERAN PENGAWAS UJIAN (REAL-TIME MONITORING & LOG PELANGGARAN)
     ======================================================================== */

  function renderPengawasRoute() {
    if (ui.route === "#pengawas/pelanggaran") return renderPengawasPelanggaran();
    if (ui.route === "#pengawas/aktivitas") return renderAktivitasLog();
    return renderPengawasMonitor();
  }

  function renderPengawasMonitor() {
    const allRooms = ui.data.ujian || [];
    const sessions = (ui.data.sesi_ujian || []).filter((s) =>
      ui.proctorToken === "SEMUA" ? true : s.token === ui.proctorToken
    );
    const logs = (ui.data.log_pelanggaran || []).filter((l) =>
      ui.proctorToken === "SEMUA" ? true : l.token === ui.proctorToken
    );
    const aktifCount = sessions.filter((s) => s.status === "MENGERJAKAN").length;
    const autoCount = logs.filter((l) => String(l.tindakan).toUpperCase().includes("AUTO")).length;

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Pengawas Ujian › Pantau Sesi Real-Time</div>
          <h2 class="large-title">Monitoring Ujian Langsung</h2>
          <div class="muted">Sinkronisasi real-time antar tab browser${isHttpOrigin() ? " &amp; server lokal (cbt_ai.py --web)" : ""}.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <select id="selectProctorToken" class="ios-select" style="width:auto;min-width:170px;">
            <option value="SEMUA" ${ui.proctorToken === "SEMUA" ? "selected" : ""}>Semua Ruang Ujian</option>
            ${allRooms.map((u) => `<option value="${escapeHtml(u.token)}" ${ui.proctorToken === u.token ? "selected" : ""}>${escapeHtml(u.token)} · ${escapeHtml(u.nama_ujian)}</option>`).join("")}
          </select>
          <button type="button" class="btn btn-soft btn-sm" id="btnProctorRefresh">↻ Segarkan</button>
        </div>
      </div>

      <div class="grid-4">
        <div class="glass-card"><div class="muted" style="font-size:12px;">Sesi Aktif</div><div class="tabular-nums" style="font-size:26px;font-weight:700;color:var(--green-700);">${aktifCount}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Total Sesi Tercatat</div><div class="tabular-nums" style="font-size:26px;font-weight:700;">${sessions.length}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Total Pelanggaran</div><div class="tabular-nums" style="font-size:26px;font-weight:700;color:var(--danger-text);">${logs.length}</div></div>
        <div class="glass-card"><div class="muted" style="font-size:12px;">Auto-Submit</div><div class="tabular-nums" style="font-size:26px;font-weight:700;">${autoCount}</div></div>
      </div>

      <div class="glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          <strong style="font-size:15.5px;">Daftar Sesi Peserta</strong>
          <span class="badge badge-green"><span class="pulse-dot"></span>Live</span>
        </div>
        ${sessions.length === 0
        ? `<p class="muted" style="margin:0;">Belum ada peserta yang sedang atau telah mengerjakan ujian di filter ini.</p>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Peserta</th><th>NIM</th><th>Ruang</th><th>Status</th><th>Progres</th><th>Sisa Waktu</th><th>Pelanggaran</th><th>Update</th></tr></thead>
              <tbody>
                ${sessions.map((s) => {
                  const pct = Number(s.total_soal) > 0 ? (Number(s.terjawab) / Number(s.total_soal)) * 100 : 0;
                  const viol = Number(s.pelanggaran) || 0;
                  const batas = Number(s.max_pelanggaran) || 3;
                  const st = String(s.status || "MENGERJAKAN").toUpperCase();
                  return `
                    <tr>
                      <td><strong>${escapeHtml(s.nama)}</strong></td>
                      <td class="tabular-nums">${escapeHtml(s.nim)}</td>
                      <td><code>${escapeHtml(s.token)}</code></td>
                      <td><span class="badge ${st === "MENGERJAKAN" ? "badge-info" : st.includes("AUTO") ? "badge-danger" : "badge-green"}">${escapeHtml(st)}</span></td>
                      <td style="min-width:120px;">
                        <div class="tabular-nums" style="font-size:11.5px;margin-bottom:3px;">${escapeHtml(s.terjawab)}/${escapeHtml(s.total_soal)}</div>
                        <div class="progress-track" style="height:6px;"><div class="progress-fill" style="width:${pct.toFixed(0)}%;"></div></div>
                      </td>
                      <td class="tabular-nums">${st === "MENGERJAKAN" ? formatTimer(Number(s.sisa_detik) || 0) : "-"}</td>
                      <td><span class="badge ${viol >= batas ? "badge-danger" : viol > 0 ? "badge-warn" : "badge-gray"} tabular-nums">${viol}/${batas}</span></td>
                      <td class="tabular-nums" style="font-size:11.5px;">${escapeHtml(s.waktu_update || "-")}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          </div>
        `
      }
      </div>

      <div class="glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
          <strong style="font-size:15.5px;">Pelanggaran Terbaru (${Math.min(logs.length, 8)} dari ${logs.length})</strong>
          <button type="button" class="btn btn-soft btn-sm" data-go-hash="#pengawas/pelanggaran">Lihat Semua Log ›</button>
        </div>
        ${logs.length === 0
        ? `<p class="muted" style="margin:0;">Belum ada pelanggaran tercatat. Semua sesi bersih.</p>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Waktu</th><th>Nama Peserta</th><th>Ruang</th><th>Jenis Pelanggaran</th><th>Ke</th><th>Tindakan</th></tr></thead>
              <tbody>
                ${logs.slice(0, 8).map((l) => `
                  <tr>
                    <td class="tabular-nums">${escapeHtml(l.waktu)}</td>
                    <td><strong>${escapeHtml(l.nama)}</strong> <span class="muted tabular-nums">(${escapeHtml(l.nim)})</span></td>
                    <td><code>${escapeHtml(l.token)}</code></td>
                    <td>${escapeHtml(l.jenis)}</td>
                    <td><span class="badge badge-danger tabular-nums">${escapeHtml(l.pelanggaran_ke)}/${escapeHtml(l.batas)}</span></td>
                    <td><span class="badge ${String(l.tindakan).toUpperCase().includes("AUTO") ? "badge-danger" : "badge-warn"}">${escapeHtml(l.tindakan)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `
      }
      </div>
    `;
  }

  function renderPengawasPelanggaran() {
    const allRooms = ui.data.ujian || [];
    const logs = (ui.data.log_pelanggaran || []).filter((l) => {
      if (ui.proctorToken !== "SEMUA" && l.token !== ui.proctorToken) return false;
      if (
        ui.proctorSearch &&
        !String(l.nama).toLowerCase().includes(ui.proctorSearch.toLowerCase()) &&
        !String(l.nim).includes(ui.proctorSearch) &&
        !String(l.jenis).toLowerCase().includes(ui.proctorSearch.toLowerCase())
      ) return false;
      return true;
    });

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Pengawas Ujian › Log Pelanggaran Real-Time</div>
          <h2 class="large-title">Log Pelanggaran (${logs.length})</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft btn-sm" id="btnProctorRefresh">↻ Segarkan</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnExportViolPdf">⬇ Ekspor PDF</button>
        </div>
      </div>

      <div class="glass-card" style="padding:14px;">
        <div class="grid-2">
          <input id="inputProctorSearch" class="ios-input" placeholder="Cari nama, NIM, atau jenis pelanggaran..." value="${escapeHtml(ui.proctorSearch)}" />
          <select id="selectProctorToken" class="ios-select">
            <option value="SEMUA" ${ui.proctorToken === "SEMUA" ? "selected" : ""}>Semua Ruang Ujian</option>
            ${allRooms.map((u) => `<option value="${escapeHtml(u.token)}" ${ui.proctorToken === u.token ? "selected" : ""}>${escapeHtml(u.token)} · ${escapeHtml(u.nama_ujian)}</option>`).join("")}
          </select>
        </div>
      </div>

      <div class="glass-card">
        ${logs.length === 0
        ? `<p class="muted" style="margin:0;">Tidak ada catatan pelanggaran untuk filter ini.</p>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Waktu</th><th>Nama</th><th>NIM</th><th>Ruang</th><th>Jenis Pelanggaran</th><th>Ke</th><th>Tindakan</th></tr></thead>
              <tbody>
                ${logs.map((l) => `
                  <tr>
                    <td class="tabular-nums">${escapeHtml(l.waktu)}</td>
                    <td><strong>${escapeHtml(l.nama)}</strong></td>
                    <td class="tabular-nums">${escapeHtml(l.nim)}</td>
                    <td><code>${escapeHtml(l.token)}</code></td>
                    <td>${escapeHtml(l.jenis)}</td>
                    <td><span class="badge badge-danger tabular-nums">${escapeHtml(l.pelanggaran_ke)}/${escapeHtml(l.batas)}</span></td>
                    <td><span class="badge ${String(l.tindakan).toUpperCase().includes("AUTO") ? "badge-danger" : "badge-warn"}">${escapeHtml(l.tindakan)}</span></td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        `
      }
      </div>
    `;
  }

  /* ========================================================================
     HALAMAN 6: DATABASE & CLOUD (EKSPOR/IMPOR PDF, BACKUP JSON, SYNC & RESET)
     ======================================================================== */

  function renderDatabaseCloud() {
    const tables = Object.keys(EXPECTED_HEADERS);
    if (!tables.includes(ui.dbTable)) ui.dbTable = "bank_soal";
    const activeTable = ui.dbTable;
    const csvText = tableToCSVText(activeTable, ui.data);
    const parsed = window.CBTCSV.parseCSVWithHeaders(csvText);
    const headers = EXPECTED_HEADERS[activeTable];

    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Sistem › Database &amp; Cloud</div>
          <h2 class="large-title">Database &amp; Cloud</h2>
          <div class="muted">Lihat/ekspor/impor PDF, backup JSON, sinkronisasi server/cloud, atau reset data.</div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft btn-sm" id="btnDbDlAllPdf">⬇ Ekspor Semua PDF (${tables.length} Tabel)</button>
          <button type="button" class="btn btn-danger-soft btn-sm" id="btnDbResetSeed">Reset Data</button>
        </div>
      </div>

      <div class="grid-2">
        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <h3 style="margin:0;font-size:16px;">Backup &amp; Restore Snapshot</h3>
            <span class="badge badge-green">Lokal</span>
          </div>
          <p class="muted" style="font-size:12.5px;margin:0 0 12px;">
            Backup terakhir: <strong class="tabular-nums">${escapeHtml(ui.cloud.lastBackupAt || "Belum pernah")}</strong>
          </p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary btn-sm" id="btnDbBackupJson">⬇ Unduh Backup JSON</button>
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              ⬆ Pulihkan JSON
              <input id="inputDbRestoreJson" type="file" accept=".json,application/json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="glass-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
            <h3 style="margin:0;font-size:16px;">Sinkronisasi Server &amp; Cloud</h3>
            <span class="badge ${isHttpOrigin() ? "badge-green" : "badge-gray"}">${isHttpOrigin() ? "Server Terdeteksi" : "Mode Offline"}</span>
          </div>
          <div class="muted" style="font-size:12px;margin-bottom:8px;">
            Status: <strong>${escapeHtml(ui.cloud.lastSyncStatus || "Belum disinkronkan")}</strong>
            ${ui.cloud.lastSyncAt ? `· <span class="tabular-nums">${escapeHtml(ui.cloud.lastSyncAt)}</span>` : ""}
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
            <button type="button" class="btn btn-primary btn-sm" id="btnDbPushServer">⬆ Simpan ke Server Lokal</button>
            <button type="button" class="btn btn-soft btn-sm" id="btnDbPullServer">⬇ Muat dari Server Lokal</button>
          </div>
          <div class="field" style="margin-bottom:0;">
            <label for="inputCloudUrl">URL Endpoint Cloud Opsional (mis. Google Apps Script / REST)</label>
            <div style="display:flex;gap:6px;">
              <input id="inputCloudUrl" class="ios-input" style="min-height:38px;font-size:12.5px;" placeholder="https://script.google.com/macros/s/.../exec" value="${escapeHtml(ui.cloud.cloudUrl || "")}" />
              <button type="button" class="btn btn-soft btn-sm" id="btnDbSyncCloud">Sync</button>
            </div>
          </div>
        </div>
      </div>

      ${(() => {
        const sbCfg = window.CBTSupabase ? window.CBTSupabase.getConfig() : { url: "", anonKey: "" };
        const sbReady = window.CBTSupabase && window.CBTSupabase.isConfigured();
        return `
      <div class="glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div>
            <h3 style="margin:0;font-size:16px;">Supabase Database (Vercel Cloud)</h3>
            <div class="muted" style="font-size:12px;">Gunakan Project URL dan <strong>anon public key</strong> dari Dashboard Supabase (jangan pakai <code>service_role</code> key).</div>
            <div class="muted" style="font-size:12px;margin-top:4px;">
              ${sbReady ? "Sinkronisasi otomatis aktif: data dimuat saat aplikasi dibuka dan perubahan tersimpan otomatis." : "Simpan konfigurasi Supabase untuk mengaktifkan sinkronisasi otomatis."}
            </div>
          </div>
          <span class="badge ${sbReady ? "badge-green" : "badge-gray"}">${sbReady ? "Terhubung" : "Belum Dikonfigurasi"}</span>
        </div>
        <div class="grid-2" style="margin-bottom:10px;">
          <div class="field" style="margin-bottom:0;">
            <label for="inputSbUrl">Project URL</label>
            <input id="inputSbUrl" class="ios-input" style="min-height:38px;font-size:12.5px;" placeholder="https://xxxxxxxx.supabase.co" value="${escapeHtml(sbCfg.url || "")}" />
          </div>
          <div class="field" style="margin-bottom:0;">
            <label for="inputSbAnonKey">Anon Public Key</label>
            <input id="inputSbAnonKey" type="password" class="ios-input" style="min-height:38px;font-size:12.5px;" placeholder="eyJhbGciOiJIUzI1NiIs..." value="${escapeHtml(sbCfg.anonKey || "")}" />
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-soft btn-sm" id="btnSbSave">Simpan Config</button>
          <button type="button" class="btn btn-soft btn-sm" id="btnSbTest">Tes Koneksi</button>
          <button type="button" class="btn btn-primary btn-sm" id="btnSbPush">⬆ Sinkronisasi Sekarang</button>
          <button type="button" class="btn btn-soft btn-sm" id="btnSbPull">⬇ Muat dari Supabase</button>
        </div>
      </div>
        `;
      })()}

      <div class="glass-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
          <div>
            <h3 style="margin:0;font-size:16px;">Explorer Tabel Data (${escapeHtml(activeTable)})</h3>
            <div class="muted" style="font-size:11.5px;">Kolom: <code>${headers.join(", ")}</code></div>
          </div>
          <span class="badge badge-info tabular-nums">${parsed.rows.length} baris</span>
        </div>

        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
          ${tables.map((t) => `<button type="button" class="btn btn-sm ${activeTable === t ? "btn-primary" : "btn-soft"}" data-db-tab="${t}">${t}</button>`).join("")}
        </div>

        <div class="segmented-wrap" style="grid-template-columns:repeat(2,1fr);margin-bottom:10px;">
          <div class="segmented-indicator"></div>
          <button type="button" class="seg-btn ${ui.dbViewMode === "table" ? "active" : ""}" data-db-view="table">Tampilan Tabel</button>
          <button type="button" class="seg-btn ${ui.dbViewMode === "raw" ? "active" : ""}" data-db-view="raw">Ringkasan Teks</button>
        </div>

        ${ui.dbViewMode === "table"
        ? `
          <div class="table-wrap" style="max-height:320px;overflow:auto;margin-bottom:12px;">
            <table class="data-table">
              <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
              <tbody>
                ${parsed.rows.length === 0
            ? `<tr><td colspan="${headers.length}" class="muted">Tabel kosong (0 baris).</td></tr>`
            : parsed.rows.map((r) => `<tr>${headers.map((h) => `<td>${escapeHtml(r[h])}</td>`).join("")}</tr>`).join("")
          }
              </tbody>
            </table>
          </div>
        `
        : `<textarea class="ios-textarea" readonly style="font-family:monospace;font-size:12px;min-height:240px;margin-bottom:12px;">${escapeHtml(csvText)}</textarea>`
      }

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="btnDbDlOnePdf" class="btn btn-primary btn-sm">⬇ Ekspor ${escapeHtml(activeTable)}.pdf</button>
          <label class="btn btn-soft btn-sm" style="cursor:pointer;">
            ⬆ Impor ${escapeHtml(activeTable)} (.pdf)
            <input id="inputDbImportPdf" type="file" accept=".pdf,application/pdf" style="display:none;" />
          </label>
          ${activeTable === "pembayaran"
        ? `<button type="button" id="btnDbClearPayTest" class="btn btn-warn-soft btn-sm">Simulasi Kosongkan Bayar (F3-7)</button>`
        : ""
      }
        </div>
      </div>
    `;
  }

  /* ========================================================================
     HALAMAN TAMBAHAN: AKTIVITAS, BANTUAN K3, DOKUMENTASI & UJI (K2)
     ======================================================================== */

  function renderAktivitasLog() {
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Sistem › Riwayat Aktivitas</div>
          <h2 class="large-title">Log Aktivitas</h2>
        </div>
        <button type="button" class="btn btn-soft btn-sm" id="btnBackRoleHome">‹ Kembali</button>
      </div>
      <div class="glass-card">
        ${ui.logs.length === 0
        ? `<p class="muted" style="margin:0;">Belum ada aktivitas tercatat di sesi ini.</p>`
        : `
          <div class="table-wrap">
            <table class="data-table">
              <thead><tr><th>Waktu</th><th>Aktor</th><th>Aksi</th><th>Detail</th></tr></thead>
              <tbody>
                ${ui.logs
          .map(
            (l) => `<tr><td class="tabular-nums">${escapeHtml(l.waktu)}</td><td><strong>${escapeHtml(l.aktor)}</strong></td><td>${escapeHtml(l.aksi)}</td><td>${escapeHtml(l.detail)}</td></tr>`
          )
          .join("")}
              </tbody>
            </table>
          </div>
        `
      }
      </div>
    `;
  }

  function renderBantuan() {
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Panduan Proyek Akhir › Bantuan &amp; K3</div>
          <h2 class="large-title">Bantuan, Akun Demo &amp; K3</h2>
        </div>
        <button type="button" class="btn btn-soft" data-go-hash="#login">‹ Kembali ke Portal</button>
      </div>

      <div class="grid-3">
        <div class="glass-card">
          <h3 style="margin-top:0;">1. Alur Mahasiswa (F3→F2)</h3>
          <p class="muted">Daftar di Admin → Konfirmasi kode bukti simulasi (<code>TRX-0002</code>) → Admin verifikasi LUNAS → Masukkan NIM &amp; Token AKTIF → Kerjakan soal PG &amp; Esai → Lihat Nilai setelah FINAL.</p>
        </div>
        <div class="glass-card">
          <h3 style="margin-top:0;">2. Alur Dosen (F1 &amp; F2)</h3>
          <p class="muted">Login (maks. 3x) → Susun soal PG/Esai milik sendiri → Buat token 6–10 kapital &amp; atur AKTIF/NONAKTIF → Koreksi esai secara anonim → Pantau Statistik kelas FINAL.</p>
        </div>
        <div class="glass-card">
          <h3 style="margin-top:0;">3. Alur Admin Keuangan (F3)</h3>
          <p class="muted">Login Admin → Daftarkan peserta NIM 10 digit (status awal BELUM) → Verifikasi antrean MENUNGGU menjadi LUNAS atau DITOLAK.</p>
        </div>
      </div>

      <div class="glass-card">
        <h3 style="margin-top:0;">Akun Demo Fiktif</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>Peran</th><th>ID / NIM</th><th>PIN / Status</th><th>Keterangan</th></tr></thead>
            <tbody>
              <tr><td>Dosen</td><td><code>D01</code></td><td>PIN <code>4821</code></td><td>Bu Rina (12 soal contoh, token <code>DPUTS01</code>)</td></tr>
              <tr><td>Dosen</td><td><code>D02</code></td><td>PIN <code>7390</code></td><td>Pak Hadi (3 soal contoh, token <code>DPKUIZ2</code>)</td></tr>
              <tr><td>Admin Keuangan</td><td><code>A01</code></td><td>PIN <code>2468</code></td><td>Admin Keuangan (F3)</td></tr>
              <tr><td>Pengawas Ujian</td><td><code>P01</code></td><td>PIN <code>1357</code></td><td>Pengawas Ruang (Pantau &amp; Log Pelanggaran Real-Time)</td></tr>
              <tr><td>Mahasiswa</td><td><code>6725301065</code></td><td><code>LUNAS</code></td><td>Citra Lestari (siap ujian langsung)</td></tr>
              <tr><td>Mahasiswa</td><td><code>6725301045</code></td><td><code>LUNAS</code></td><td>Ani Puspita (DPUTS01 menunggu koreksi esai)</td></tr>
              <tr><td>Mahasiswa</td><td><code>6725301050</code></td><td><code>BELUM</code></td><td>Dimas (belum bayar)</td></tr>
              <tr><td>Mahasiswa</td><td><code>6725301055</code></td><td><code>MENUNGGU</code></td><td>Siti Rahma (siap diverifikasi admin)</td></tr>
              <tr><td>Mahasiswa</td><td><code>6725301060</code></td><td><code>DITOLAK</code></td><td>Budi Santoso (bisa konfirmasi ulang)</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="glass-card">
        <h3 style="margin-top:0;">Keselamatan &amp; Kesehatan Kerja (K3) + Keamanan Demo</h3>
        <ul class="muted" style="margin:0;padding-left:20px;">
          <li>Atur posisi duduk ergonomis dan jarak pandang layar.</li>
          <li>Terapkan aturan <strong>20-20-20</strong>: setiap 20 menit, lihat objek sejauh 20 kaki selama 20 detik.</li>
          <li>Cadangkan berkas PDF atau backup JSON secara berkala melalui menu <strong>Database &amp; Cloud</strong>.</li>
          <li>Jangan membagikan token ujian aktif, PIN dosen, atau PIN admin secara sembarangan saat demo.</li>
        </ul>
      </div>
    `;
  }

  function renderUjiK2() {
    const passedCount = SCENARIOS_K2.filter((s) => ui.testChecklist[s.id]?.passed).length;
    return `
      <div class="page-header">
        <div>
          <div class="breadcrumb">Luaran K2 · Pengujian F1, F2, F3 &amp; End-to-End</div>
          <h2 class="large-title">Dokumentasi &amp; Uji Skenario (${passedCount}/${SCENARIOS_K2.length})</h2>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" id="btnRunAutoTests">▶ Jalankan Uji Otomatis Logika</button>
          <button type="button" class="btn btn-soft" id="btnExportTestPdf">⬇ Ekspor Laporan K2 (PDF)</button>
          <button type="button" class="btn btn-soft" data-go-hash="#login">‹ Portal</button>
        </div>
      </div>

      <div class="glass-card">
        <div class="table-wrap">
          <table class="data-table">
            <thead><tr><th>ID</th><th>Fitur</th><th>Skenario Uji</th><th>Hasil Diharapkan</th><th>Hasil Aktual</th><th>Lolos</th></tr></thead>
            <tbody>
              ${SCENARIOS_K2.map((s) => {
      const st = ui.testChecklist[s.id] || { actual: "", passed: false };
      return `
                  <tr>
                    <td><strong>${s.id}</strong></td>
                    <td><span class="badge badge-green">${s.fitur}</span></td>
                    <td style="white-space:normal;min-width:210px;">${escapeHtml(s.skenario)}</td>
                    <td style="white-space:normal;min-width:210px;">${escapeHtml(s.expected)}</td>
                    <td style="min-width:200px;">
                      <input class="ios-input test-actual-input" style="min-height:36px;padding:6px 10px;font-size:12px;" data-test-id="${s.id}" value="${escapeHtml(st.actual)}" placeholder="Catat hasil aktual..." />
                    </td>
                    <td style="text-align:center;">
                      <input type="checkbox" class="test-pass-check" style="width:20px;height:20px;accent-color:var(--green-600);" data-test-id="${s.id}" ${st.passed ? "checked" : ""} />
                    </td>
                  </tr>
                `;
    }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  /* ========================================================================
     MODALS & SHEETS (SOAL, TOKEN, PREVIEW, CSV STUDIO, KONFIRMASI)
     ======================================================================== */

  function closeModal() {
    document.getElementById("modalRoot").innerHTML = "";
  }

  function openConfirmModal(title, message, okLabel, onOk, danger = false) {
    const root = document.getElementById("modalRoot");
    root.innerHTML = `
      <div class="sheet-backdrop" id="modalBackdrop">
        <div class="ios-sheet" style="max-width:400px;text-align:center;padding-top:22px;">
          <h3 style="margin:0 0 8px;">${escapeHtml(title)}</h3>
          <p class="muted" style="margin:0 0 18px;">${escapeHtml(message)}</p>
          <div style="display:flex;gap:8px;">
            <button type="button" class="btn btn-soft" style="flex:1;" id="btnModalCancel">Batal</button>
            <button type="button" class="btn ${danger ? "btn-danger-soft" : "btn-primary"}" style="flex:1;" id="btnModalOk">${escapeHtml(okLabel)}</button>
          </div>
        </div>
      </div>
    `;
    document.getElementById("btnModalCancel").onclick = closeModal;
    document.getElementById("modalBackdrop").onclick = (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    };
    document.getElementById("btnModalOk").onclick = () => {
      closeModal();
      onOk();
    };
  }

  function openSoalSheet(existingSoal = null) {
    const isEdit = Boolean(existingSoal);
    let jenis = isEdit ? existingSoal.jenis : "PG";
    const root = document.getElementById("modalRoot");

    const draw = () => {
      const autoId = isEdit ? existingSoal.id_soal : buatIdSoalBaru(ui.data.bank_soal);
      root.innerHTML = `
        <div class="sheet-backdrop" id="modalBackdrop">
          <div class="ios-sheet">
            <div class="sheet-handle"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
              <h3 style="margin:0;">${isEdit ? `Ubah Soal #${autoId}` : `Tambah Soal Baru (ID #${autoId})`}</h3>
              <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
            </div>
            <form id="formSoalSheet" novalidate>
              ${!isEdit
          ? `
                <div class="field">
                  <label>Jenis Soal</label>
                  <div class="segmented-wrap" style="grid-template-columns:repeat(2,1fr);margin-bottom:4px;">
                    <div class="segmented-indicator"></div>
                    <button type="button" class="seg-btn ${jenis === "PG" ? "active" : ""}" data-sheet-jenis="PG">Pilihan Ganda (PG)</button>
                    <button type="button" class="seg-btn ${jenis === "ESAI" ? "active" : ""}" data-sheet-jenis="ESAI">Esai (ESAI)</button>
                  </div>
                </div>
              `
          : ""
        }
              <div class="field">
                <label for="sheetPertanyaan">Pertanyaan</label>
                <textarea id="sheetPertanyaan" class="ios-textarea" placeholder="Tulis pertanyaan...">${escapeHtml(existingSoal?.pertanyaan || "")}</textarea>
              </div>
              <div id="sheetPgFields" style="display:${jenis === "PG" ? "block" : "none"};animation:fadeSlideUp 0.25s ease;">
                <div class="grid-2">
                  <div class="field"><label>Opsi A</label><input id="sheetOpsiA" class="ios-input" value="${escapeHtml(existingSoal?.opsi?.A || "")}" /></div>
                  <div class="field"><label>Opsi B</label><input id="sheetOpsiB" class="ios-input" value="${escapeHtml(existingSoal?.opsi?.B || "")}" /></div>
                  <div class="field"><label>Opsi C</label><input id="sheetOpsiC" class="ios-input" value="${escapeHtml(existingSoal?.opsi?.C || "")}" /></div>
                  <div class="field"><label>Opsi D</label><input id="sheetOpsiD" class="ios-input" value="${escapeHtml(existingSoal?.opsi?.D || "")}" /></div>
                </div>
                <div class="field">
                  <label>Kunci Jawaban (A/B/C/D)</label>
                  <select id="sheetKunci" class="ios-select">
                    ${["A", "B", "C", "D"].map((h) => `<option value="${h}" ${(existingSoal?.kunci || "A") === h ? "selected" : ""}>${h}</option>`).join("")}
                  </select>
                </div>
              </div>
              ${jenis === "ESAI"
                ? `
                <div class="field">
                  <label for="sheetKunciEsai">Kunci Jawaban / Rubrik Esai (Opsional — untuk Referensi &amp; Saran AI)</label>
                  <textarea id="sheetKunciEsai" class="ios-textarea" style="min-height:76px;" placeholder="Poin-poin utama jawaban benar...">${escapeHtml(existingSoal?.kunci_esai || "")}</textarea>
                </div>
                <div class="callout info">Soal ESAI disimpan tanpa opsi A–D. Kunci/rubrik ini membantu dosen dan saran nilai AI anonim.</div>
              `
                : ""
              }
              <div class="field">
                <label for="sheetBobot">Bobot Soal (Bilangan Bulat 1–100)</label>
                <input id="sheetBobot" type="text" class="ios-input tabular-nums" value="${existingSoal ? existingSoal.bobot : 10}" />
                <div class="field-error" id="sheetErr" style="display:none;"></div>
              </div>
              <button type="submit" class="btn btn-primary btn-block">${isEdit ? "Simpan Perubahan" : "Simpan Soal"}</button>
            </form>
          </div>
        </div>
      `;
      updateSegmentedIndicator();

      document.getElementById("btnCloseSheet").onclick = closeModal;
      document.getElementById("modalBackdrop").onclick = (e) => {
        if (e.target.id === "modalBackdrop") closeModal();
      };
      root.querySelectorAll("[data-sheet-jenis]").forEach((b) => {
        b.onclick = () => {
          jenis = b.dataset.sheetJenis;
          draw();
        };
      });
      document.getElementById("formSoalSheet").onsubmit = (e) => {
        e.preventDefault();
        const payload = {
          jenis,
          pertanyaan: document.getElementById("sheetPertanyaan").value.trim(),
          opsi:
            jenis === "PG"
              ? {
                A: document.getElementById("sheetOpsiA").value.trim(),
                B: document.getElementById("sheetOpsiB").value.trim(),
                C: document.getElementById("sheetOpsiC").value.trim(),
                D: document.getElementById("sheetOpsiD").value.trim(),
              }
              : {},
          kunci: jenis === "PG" ? document.getElementById("sheetKunci").value : "",
          kunci_esai: jenis === "ESAI" ? (document.getElementById("sheetKunciEsai")?.value || "").trim() : "",
          bobot: document.getElementById("sheetBobot").value,
        };
        const check = validasiSoalInput(payload);
        if (!check.valid) {
          const err = document.getElementById("sheetErr");
          err.textContent = check.message;
          err.style.display = "block";
          showToast(check.message, "error");
          return;
        }
        if (isEdit) {
          const res = ubahSoalMilikDosen(ui.data.bank_soal, ui.dosenSession.id_dosen, existingSoal.id_soal, payload);
          if (!res.ok) {
            showToast(res.message, "error");
            return;
          }
          logAction(ui.dosenSession.id_dosen, "Ubah Soal", `ID #${existingSoal.id_soal}`);
        } else {
          const newId = buatIdSoalBaru(ui.data.bank_soal);
          ui.data.bank_soal.push({
            id_soal: newId,
            id_dosen: ui.dosenSession.id_dosen,
            jenis,
            pertanyaan: payload.pertanyaan,
            opsi: payload.opsi,
            kunci: payload.kunci,
            kunci_esai: payload.kunci_esai,
            bobot: Number(payload.bobot),
          });
          logAction(ui.dosenSession.id_dosen, "Tambah Soal", `ID #${newId} (${jenis}, bobot ${payload.bobot})`);
        }
        persist();
        closeModal();
        showToast("Tersimpan", "success");
        render();
      };
    };
    draw();
  }

  function openTokenSheet(existingUjian = null) {
    const isEdit = Boolean(existingUjian);
    const cur = isEdit
      ? normalisasiRuangUjian(existingUjian)
      : { token: "", nama_ujian: "", durasi_menit: 20, max_pelanggaran: 3, acak_soal: "1", acak_opsi: "1", jadwal_sesi: [] };
    const milikSoal = soalMilikDosen(ui.data.bank_soal, ui.dosenSession.id_dosen);
    const totalBobot = milikSoal.reduce((a, s) => a + Number(s.bobot), 0);
    const root = document.getElementById("modalRoot");
    root.innerHTML = `
      <div class="sheet-backdrop" id="modalBackdrop">
        <div class="ios-sheet">
          <div class="sheet-handle"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h3 style="margin:0;">${isEdit ? `Pengaturan Ruang ${escapeHtml(cur.token)}` : "Buat Ruang Ujian &amp; Kode"}</h3>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
          </div>
          <div class="callout green">Ujian akan memakai <strong>${milikSoal.length} soal</strong> milik Anda (total bobot <strong>${totalBobot}</strong>).</div>
          <form id="formTokenSheet" novalidate>
            <div class="field">
              <label for="sheetNamaUjian">Nama Ujian</label>
              <input id="sheetNamaUjian" class="ios-input" placeholder="Contoh: UAS Dasar Pemrograman" value="${escapeHtml(cur.nama_ujian)}" required />
            </div>
            <div class="field">
              <label for="sheetTokenKode">Kode Ruang / Token (6–10 Huruf/Angka Kapital)</label>
              <div style="display:flex;gap:8px;">
                <input id="sheetTokenKode" class="ios-input" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;" placeholder="Contoh: DPUAS01" value="${escapeHtml(cur.token)}" ${isEdit ? "readonly" : ""} required />
                ${!isEdit ? `<button type="button" class="btn btn-soft" id="btnGenToken">Acak</button>` : ""}
              </div>
              <div class="field-error" id="tokenErr" style="display:none;"></div>
            </div>
            <div class="grid-2">
              <div class="field">
                <label for="sheetDurasi">Durasi Ujian (Menit)</label>
                <input id="sheetDurasi" type="number" min="1" max="300" class="ios-input tabular-nums" value="${cur.durasi_menit}" required />
              </div>
              <div class="field">
                <label for="sheetMaxViol">Batas Pelanggaran (Auto-Submit)</label>
                <input id="sheetMaxViol" type="number" min="1" max="20" class="ios-input tabular-nums" value="${cur.max_pelanggaran}" required />
              </div>
            </div>
            <div style="margin-bottom:14px;">
              <strong>Jadwal dan Sesi Ujian (maksimal 3)</strong>
              <div class="muted" style="font-size:12px;margin:3px 0 10px;">Kosongkan sesi yang tidak digunakan. Setiap sesi memerlukan tanggal, waktu, dan ruangan.</div>
              ${[0, 1, 2].map((index) => {
                const sesi = cur.jadwal_sesi[index] || {};
                return `
                  <div class="glass-card" style="padding:12px 14px;margin-bottom:8px;">
                    <strong style="font-size:13px;">Sesi ${index + 1}</strong>
                    <div class="grid-2" style="margin-top:8px;">
                      <div class="field">
                        <label for="sheetSesiTanggal${index}">Tanggal</label>
                        <input id="sheetSesiTanggal${index}" type="date" class="ios-input" value="${escapeHtml(sesi.tanggal || "")}" />
                      </div>
                      <div class="field">
                        <label for="sheetSesiRuangan${index}">Ruangan</label>
                        <input id="sheetSesiRuangan${index}" class="ios-input" placeholder="Contoh: Lab Komputer 1" value="${escapeHtml(sesi.ruangan || "")}" />
                      </div>
                      <div class="field">
                        <label for="sheetSesiMulai${index}">Jam Mulai</label>
                        <input id="sheetSesiMulai${index}" type="time" class="ios-input" value="${escapeHtml(sesi.jam_mulai || "")}" />
                      </div>
                      <div class="field">
                        <label for="sheetSesiSelesai${index}">Jam Selesai</label>
                        <input id="sheetSesiSelesai${index}" type="time" class="ios-input" value="${escapeHtml(sesi.jam_selesai || "")}" />
                      </div>
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div class="glass-card" style="padding:12px 14px;margin-bottom:14px;">
              <label style="display:flex;align-items:center;gap:10px;cursor:pointer;margin-bottom:8px;font-size:13.5px;font-weight:600;">
                <input id="sheetAcakSoal" type="checkbox" style="width:18px;height:18px;accent-color:var(--green-600);" ${cur.acak_soal === "1" ? "checked" : ""} />
                Acak urutan soal untuk tiap peserta
              </label>
              <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-size:13.5px;font-weight:600;">
                <input id="sheetAcakOpsi" type="checkbox" style="width:18px;height:18px;accent-color:var(--green-600);" ${cur.acak_opsi === "1" ? "checked" : ""} />
                Acak urutan pilihan jawaban (A–D)
              </label>
            </div>
            <button type="submit" class="btn btn-primary btn-block">${isEdit ? "Simpan Pengaturan Ruang" : "Terbitkan Ruang &amp; Kode AKTIF"}</button>
          </form>
        </div>
      </div>
    `;
    document.getElementById("btnCloseSheet").onclick = closeModal;
    document.getElementById("modalBackdrop").onclick = (e) => {
      if (e.target.id === "modalBackdrop") closeModal();
    };
    const btnGen = document.getElementById("btnGenToken");
    if (btnGen) {
      btnGen.onclick = () => {
        document.getElementById("sheetTokenKode").value = buatTokenAcak(ui.data.ujian);
      };
    }
    document.getElementById("formTokenSheet").onsubmit = (e) => {
      e.preventDefault();
      const namaUjian = document.getElementById("sheetNamaUjian").value.trim();
      const tokenRaw = document.getElementById("sheetTokenKode").value;
      const durasi = Math.max(1, Math.min(300, Number(document.getElementById("sheetDurasi").value) || 20));
      const maxViol = Math.max(1, Math.min(20, Number(document.getElementById("sheetMaxViol").value) || 3));
      const acakSoal = document.getElementById("sheetAcakSoal").checked ? "1" : "0";
      const acakOpsi = document.getElementById("sheetAcakOpsi").checked ? "1" : "0";
      const jadwalSesi = [];
      for (let index = 0; index < 3; index++) {
        const tanggal = document.getElementById(`sheetSesiTanggal${index}`).value;
        const ruangan = document.getElementById(`sheetSesiRuangan${index}`).value.trim();
        const jamMulai = document.getElementById(`sheetSesiMulai${index}`).value;
        const jamSelesai = document.getElementById(`sheetSesiSelesai${index}`).value;
        if (!tanggal && !ruangan && !jamMulai && !jamSelesai) continue;
        if (!tanggal || !ruangan || !jamMulai || !jamSelesai) {
          showToast(`Lengkapi tanggal, waktu, dan ruangan untuk Sesi ${index + 1}.`, "error");
          return;
        }
        if (jamMulai >= jamSelesai) {
          showToast(`Jam selesai Sesi ${index + 1} harus setelah jam mulai.`, "error");
          return;
        }
        jadwalSesi.push({
          nama_sesi: `Sesi ${index + 1}`,
          tanggal,
          jam_mulai: jamMulai,
          jam_selesai: jamSelesai,
          ruangan,
        });
      }

      if (isEdit) {
        if (!namaUjian) {
          showToast("Nama ujian tidak boleh kosong.", "error");
          return;
        }
        existingUjian.nama_ujian = namaUjian;
        existingUjian.durasi_menit = durasi;
        existingUjian.max_pelanggaran = maxViol;
        existingUjian.acak_soal = acakSoal;
        existingUjian.acak_opsi = acakOpsi;
        existingUjian.jadwal_sesi = jadwalSesi;
        persist();
        logAction(ui.dosenSession.id_dosen, "Ubah Ruang Ujian", `${existingUjian.token} (${durasi} mnt, maks ${maxViol} pelanggaran)`);
        closeModal();
        showToast(`Pengaturan ruang ${existingUjian.token} disimpan`, "success");
        render();
        return;
      }

      const check = validasiTokenBaru(tokenRaw, namaUjian, ui.data.ujian);
      if (!check.valid) {
        const err = document.getElementById("tokenErr");
        err.textContent = check.message;
        err.style.display = "block";
        showToast(check.message, "error");
        return;
      }
      ui.data.ujian.push({
        token: check.token,
        id_dosen: ui.dosenSession.id_dosen,
        nama_ujian: namaUjian,
        status: "AKTIF",
        durasi_menit: durasi,
        max_pelanggaran: maxViol,
        acak_soal: acakSoal,
        acak_opsi: acakOpsi,
        jadwal_sesi: jadwalSesi,
      });
      persist();
      logAction(ui.dosenSession.id_dosen, "Buat Ruang Ujian", `${check.token} (${namaUjian})`);
      closeModal();
      showToast(`Ruang ${check.token} terbit & AKTIF`, "success");
      render();
    };
  }

  function openQrModal(ujian) {
    const u = normalisasiRuangUjian(ujian);
    const joinUrl = `${window.location.origin}${window.location.pathname}#mhs/ujian?kode=${encodeURIComponent(u.token)}`;
    const qrPayload = isHttpOrigin() ? joinUrl : u.token;
    const root = document.getElementById("modalRoot");
    root.innerHTML = `
      <div class="sheet-backdrop" id="modalBackdrop">
        <div class="ios-sheet" style="max-width:440px;text-align:center;">
          <div class="sheet-handle"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h3 style="margin:0;">QR Code Ruang Ujian</h3>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
          </div>
          <div style="font-weight:700;font-size:16px;margin-bottom:2px;">${escapeHtml(u.nama_ujian)}</div>
          <div class="muted tabular-nums" style="font-size:12.5px;margin-bottom:14px;">Kode Ruang: <strong style="font-size:18px;letter-spacing:0.08em;color:var(--green-700);">${escapeHtml(u.token)}</strong></div>
          <div style="display:inline-block;padding:12px;background:#FFFFFF;border-radius:18px;box-shadow:var(--shadow-sm);margin-bottom:12px;">
            <canvas id="qrModalCanvas" width="240" height="240"></canvas>
          </div>
          <div class="muted" style="font-size:11.5px;margin-bottom:14px;word-break:break-all;">
            ${isHttpOrigin() ? `Tautan scan: <code>${escapeHtml(joinUrl)}</code>` : `Payload QR (mode offline): <code>${escapeHtml(u.token)}</code>`}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="flex:1;" id="btnDownloadQrPng">⬇ Unduh PNG</button>
            <button type="button" class="btn btn-soft" style="flex:1;" id="btnCopyQrCode">Salin Kode</button>
          </div>
        </div>
      </div>
    `;
    const canvas = document.getElementById("qrModalCanvas");
    if (window.CBTQR && canvas) {
      window.CBTQR.renderQRToCanvas(canvas, qrPayload, 240, "#344C3D", "#FFFFFF");
    }
    document.getElementById("btnCloseSheet").onclick = closeModal;
    document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };
    document.getElementById("btnDownloadQrPng").onclick = () => {
      if (window.CBTQR) window.CBTQR.downloadQRPng(qrPayload, `QR-${u.token}.png`, 420);
      showToast(`QR-${u.token}.png diunduh`, "success");
    };
    document.getElementById("btnCopyQrCode").onclick = async () => {
      try { await navigator.clipboard.writeText(u.token); showToast(`Kode ${u.token} disalin`, "success"); }
      catch { showToast(`Kode Ruang: ${u.token}`, "info"); }
    };
  }

  function stopQrScanner() {
    if (qrScannerRaf) {
      cancelAnimationFrame(qrScannerRaf);
      qrScannerRaf = null;
    }
    if (qrScannerStream) {
      qrScannerStream.getTracks().forEach((t) => t.stop());
      qrScannerStream = null;
    }
  }

  function extractTokenFromQrText(raw) {
    const s = String(raw || "").trim();
    const matchParam = s.match(/[?&]kode=([A-Za-z0-9]{4,16})/i);
    if (matchParam) return matchParam[1].toUpperCase();
    const clean = s.toUpperCase().replace(/[^A-Z0-9]/g, "");
    return clean.slice(0, 10);
  }

  function openQrScannerModal(onDecoded) {
    const root = document.getElementById("modalRoot");
    const hasDetector = typeof window.BarcodeDetector !== "undefined";
    root.innerHTML = `
      <div class="sheet-backdrop" id="modalBackdrop">
        <div class="ios-sheet" style="max-width:440px;text-align:center;">
          <div class="sheet-handle"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;">Scan QR Kode Ruang</h3>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseScanner">Tutup</button>
          </div>
          <video id="qrVideoPreview" playsinline muted style="width:100%;max-height:240px;border-radius:16px;background:var(--evergreen-hover);object-fit:cover;margin-bottom:10px;display:none;"></video>
          <div id="qrScanStatus" class="callout info" style="text-align:left;font-size:12.5px;">
            ${hasDetector
              ? "Klik <strong>Aktifkan Kamera</strong> untuk memindai QR Code dari layar dosen, atau unggah gambar QR."
              : "Browser ini belum mendukung deteksi QR kamera langsung (BarcodeDetector). Anda tetap bisa mengunggah gambar QR atau mengetik Kode Ruang secara manual."
            }
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
            ${hasDetector ? `<button type="button" class="btn btn-primary btn-sm" id="btnStartCamQr">📷 Aktifkan Kamera</button>` : ""}
            <label class="btn btn-soft btn-sm" style="cursor:pointer;">
              🖼 Pilih Gambar QR
              <input id="inputQrImage" type="file" accept="image/*" style="display:none;" />
            </label>
          </div>
        </div>
      </div>
    `;

    const finish = (code) => {
      stopQrScanner();
      closeModal();
      onDecoded(code);
    };

    document.getElementById("btnCloseScanner").onclick = () => { stopQrScanner(); closeModal(); };
    document.getElementById("modalBackdrop").onclick = (e) => {
      if (e.target.id === "modalBackdrop") { stopQrScanner(); closeModal(); }
    };

    const btnStart = document.getElementById("btnStartCamQr");
    if (btnStart && hasDetector) {
      btnStart.onclick = async () => {
        const video = document.getElementById("qrVideoPreview");
        const status = document.getElementById("qrScanStatus");
        try {
          qrScannerStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
          video.srcObject = qrScannerStream;
          video.style.display = "block";
          await video.play();
          status.textContent = "Arahkan kamera ke QR Code ruang ujian...";
          const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          const scanLoop = async () => {
            if (!qrScannerStream) return;
            try {
              const codes = await detector.detect(video);
              if (codes.length > 0 && codes[0].rawValue) {
                const tok = extractTokenFromQrText(codes[0].rawValue);
                if (tok) {
                  finish(tok);
                  return;
                }
              }
            } catch {
              // Abaikan frame yang gagal
            }
            qrScannerRaf = requestAnimationFrame(scanLoop);
          };
          scanLoop();
        } catch (err) {
          status.className = "callout danger";
          status.textContent = `Kamera tidak dapat dibuka: ${err.message}`;
        }
      };
    }

    const inpImg = document.getElementById("inputQrImage");
    if (inpImg) {
      inpImg.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const status = document.getElementById("qrScanStatus");
        if (!hasDetector) {
          status.className = "callout warn";
          status.textContent = "Browser belum mendukung BarcodeDetector untuk membaca gambar QR. Silakan gunakan Chrome/Edge terbaru atau ketik Kode Ruang manual.";
          return;
        }
        try {
          const bmp = await createImageBitmap(file);
          const detector = new window.BarcodeDetector({ formats: ["qr_code"] });
          const codes = await detector.detect(bmp);
          if (codes.length > 0 && codes[0].rawValue) {
            finish(extractTokenFromQrText(codes[0].rawValue));
          } else {
            status.className = "callout warn";
            status.textContent = "QR Code tidak terdeteksi di gambar tersebut. Pastikan gambar jelas.";
          }
        } catch (err) {
          status.className = "callout danger";
          status.textContent = `Gagal membaca gambar QR: ${err.message}`;
        }
      };
    }
  }

  function loadSheetJSLazy() {
    return new Promise((resolve, reject) => {
      if (window.XLSX) { resolve(window.XLSX); return; }
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js";
      s.onload = () => resolve(window.XLSX);
      s.onerror = () => reject(new Error("Tidak dapat memuat pustaka Excel (.xlsx) saat offline. Silakan simpan Excel sebagai CSV (.csv) lalu impor."));
      document.head.appendChild(s);
    });
  }

  function openImportSoalSheet() {
    let previewValid = [];
    let previewErrors = [];
    const root = document.getElementById("modalRoot");

    const draw = () => {
      root.innerHTML = `
        <div class="sheet-backdrop" id="modalBackdrop">
          <div class="ios-sheet" style="max-width:720px;">
            <div class="sheet-handle"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h3 style="margin:0;">Impor Soal dari PDF</h3>
              <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
            </div>
            <div class="callout info" style="font-size:12.5px;">
              <div>
                Unggah berkas <strong>.pdf</strong> hasil ekspor Bank Soal CBT-AI, Template PDF CBT, atau PDF teks berformat soal bernomor.<br/>
                Semua soal yang diimpor otomatis menjadi milik <strong>${escapeHtml(ui.dosenSession.nama)} (${escapeHtml(ui.dosenSession.id_dosen)})</strong>.
              </div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;">
              <button type="button" class="btn btn-soft btn-sm" id="btnDlSoalTemplate">⬇ Unduh Template PDF</button>
              <label class="btn btn-primary btn-sm" style="cursor:pointer;">
                ⬆ Pilih File PDF (.pdf)
                <input id="inputImportSoalFile" type="file" accept=".pdf,application/pdf" style="display:none;" />
              </label>
            </div>
            ${previewErrors.length
              ? `<div class="callout danger" style="font-size:12px;flex-direction:column;gap:4px;">
                  <strong>${previewErrors.length} baris dilewati karena tidak valid:</strong>
                  ${previewErrors.slice(0, 6).map((err) => `<div>• ${escapeHtml(err)}</div>`).join("")}
                </div>`
              : ""
            }
            ${previewValid.length
              ? `
                <div class="table-wrap" style="max-height:220px;overflow:auto;margin-bottom:12px;">
                  <table class="data-table">
                    <thead><tr><th>ID Baru</th><th>Jenis</th><th>Pertanyaan</th><th>Kunci</th><th>Bobot</th></tr></thead>
                    <tbody>
                      ${previewValid.map((s) => `
                        <tr>
                          <td class="tabular-nums">#${s.id_soal}</td>
                          <td><span class="badge ${s.jenis === "PG" ? "badge-info" : "badge-peach"}">${s.jenis}</span></td>
                          <td style="white-space:normal;min-width:220px;">${escapeHtml(s.pertanyaan)}</td>
                          <td>${escapeHtml(s.kunci || (s.kunci_esai ? "Rubrik ✓" : "-"))}</td>
                          <td class="tabular-nums">${s.bobot}</td>
                        </tr>
                      `).join("")}
                    </tbody>
                  </table>
                </div>
                <button type="button" class="btn btn-primary btn-block" id="btnConfirmImportSoal">Impor ${previewValid.length} Soal ke Bank Soal Saya</button>
              `
              : `<p class="muted" style="font-size:12.5px;margin:0;">Pilih berkas PDF (.pdf) untuk melihat pratinjau sebelum menyimpan.</p>`
            }
          </div>
        </div>
      `;

      document.getElementById("btnCloseSheet").onclick = closeModal;
      document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };
      document.getElementById("btnDlSoalTemplate").onclick = () => {
        window.CBTPDF.exportSoalTemplatePDF();
        showToast("template_soal_cbt.pdf diunduh", "success");
      };
      document.getElementById("inputImportSoalFile").onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const parsedPdf = await window.CBTPDF.readPDFFile(file);
          if (!parsedPdf.ok) {
            showToast(parsedPdf.message, "error", 5000);
            return;
          }
          let rows = [];
          if (parsedPdf.mode === "embedded") {
            const p = parsedPdf.payload;
            if (p.multi && p.tables?.bank_soal?.rows) {
              rows = p.tables.bank_soal.rows;
            } else if (Array.isArray(p.rows)) {
              rows = p.rows;
            }
          } else {
            rows = window.CBTPDF.parseSoalLinesFromPDF(parsedPdf.lines);
          }
          if (!rows.length) {
            showToast("Tidak ditemukan soal yang dapat diimpor pada berkas PDF ini.", "warning", 4500);
            return;
          }
          const res = validasiImporSoalBaris(rows, ui.dosenSession.id_dosen, ui.data.bank_soal);
          previewValid = res.validItems;
          previewErrors = res.errors;
          showToast(`${previewValid.length} soal siap diimpor (${previewErrors.length} error)`, previewValid.length ? "info" : "warning");
          draw();
        } catch (err) {
          showToast(err.message || "Gagal membaca file PDF soal", "error", 4500);
        }
      };
      const btnConfirm = document.getElementById("btnConfirmImportSoal");
      if (btnConfirm) {
        btnConfirm.onclick = () => {
          ui.data.bank_soal.push(...previewValid);
          persist();
          logAction(ui.dosenSession.id_dosen, "Impor Soal", `${previewValid.length} soal dari PDF`);
          closeModal();
          showToast(`${previewValid.length} soal berhasil diimpor!`, "success");
          render();
        };
      }
    };
    draw();
  }

  function openDetailNilaiModal(token, nim) {
    const r = ui.data.rekap_nilai.find((x) => x.token === token && x.nim === nim);
    if (!r) return;
    const ujian = ui.data.ujian.find((u) => u.token === token);
    const esaiList = ui.data.jawaban_esai.filter((e) => e.token === token && e.nim === nim);
    const viols = (ui.data.log_pelanggaran || []).filter((l) => l.token === token && l.nim === nim);
    const root = document.getElementById("modalRoot");
    root.innerHTML = `
      <div class="sheet-backdrop" id="modalBackdrop">
        <div class="ios-sheet" style="max-width:620px;">
          <div class="sheet-handle"></div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <h3 style="margin:0;">Detail Nilai Peserta</h3>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
          </div>
          <div style="margin-bottom:12px;">
            <div style="font-size:17px;font-weight:700;">${escapeHtml(r.nama)}</div>
            <div class="muted tabular-nums">NIM ${escapeHtml(r.nim)} · ${escapeHtml(ujian?.nama_ujian || r.token)} (<code>${escapeHtml(r.token)}</code>)</div>
          </div>
          <div class="grid-4" style="margin-bottom:14px;">
            <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Poin PG</div><strong class="tabular-nums">${escapeHtml(r.poin_pg)}</strong></div>
            <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Poin Esai</div><strong class="tabular-nums">${escapeHtml(r.poin_esai || "0")}</strong></div>
            <div style="background:var(--green-100);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Nilai Final</div><strong class="tabular-nums" style="color:var(--green-700);">${escapeHtml(r.nilai_akhir)}</strong></div>
            <div style="background:var(--surface-muted);padding:10px;border-radius:12px;"><div class="muted" style="font-size:11px;">Pelanggaran</div><strong class="tabular-nums" style="color:${viols.length ? "var(--danger-text)" : "inherit"};">${viols.length}x</strong></div>
          </div>
          <div style="font-size:12.5px;margin-bottom:10px;">
            Predikat: ${predikatBadge(r.predikat)} · Rumus: <code>(${escapeHtml(r.poin_pg)} + ${escapeHtml(r.poin_esai || 0)}) / ${escapeHtml(r.total_bobot)} × 100</code>
          </div>
          ${esaiList.length
            ? `
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;">RINCIAN JAWABAN &amp; SKOR ESAI</div>
            ${esaiList.map((e) => {
              const s = ui.data.bank_soal.find((x) => Number(x.id_soal) === Number(e.id_soal));
              return `
                <div style="background:var(--surface-muted);padding:10px 12px;border-radius:12px;margin-bottom:8px;">
                  <div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;">
                    <strong style="font-size:13px;">${escapeHtml(s?.pertanyaan || "Soal #" + e.id_soal)}</strong>
                    <span class="badge badge-green tabular-nums">${escapeHtml(e.skor)} / ${s?.bobot || "-"}</span>
                  </div>
                  <div class="muted" style="font-size:12.5px;white-space:pre-wrap;margin-bottom:4px;">${escapeHtml(e.jawaban)}</div>
                  <div style="font-size:11.5px;">Catatan dosen: ${escapeHtml(e.catatan || "-")}</div>
                </div>
              `;
            }).join("")}
          `
            : `<p class="muted" style="font-size:12.5px;">Ujian ini tidak memiliki soal esai.</p>`
          }
          ${viols.length
            ? `<div style="margin-top:10px;font-size:12px;"><strong>Catatan Pelanggaran:</strong> ${viols.map((v) => `${escapeHtml(v.waktu)} (${escapeHtml(v.jenis)})`).join("; ")}</div>`
            : ""
          }
        </div>
      </div>
    `;
    document.getElementById("btnCloseSheet").onclick = closeModal;
    document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };
  }

  function openPayInspectModal(nim) {
    const rec = cariDataBayar(nim, ui.data.pembayaran);
    if (!rec) return;
    const root = document.getElementById("modalRoot");
    const proofUrl = paymentProofUrl(rec);
    root.innerHTML = `
      <div class="sheet-backdrop payment-receipt-backdrop" id="modalBackdrop">
        <div class="ios-sheet payment-receipt-sheet" id="paymentReceipt">
          <div class="payment-receipt-toolbar no-print">
            <h3 style="margin:0;">Kuitansi Pembayaran</h3>
            <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
          </div>
          <article class="payment-receipt-paper">
            <header class="payment-receipt-header">
              <div class="payment-receipt-mark" aria-hidden="true">CBT</div>
              <div>
                <div class="payment-receipt-university">UNIVERSITAS PANCASAKTI TEGAL</div>
                <div class="payment-receipt-title">KUITANSI PEMBAYARAN UJIAN</div>
              </div>
            </header>
            <div class="payment-receipt-meta">
              <span>No. kuitansi: <strong>KWT-${escapeHtml(rec.nim)}</strong></span>
              <span>Tanggal: <strong>${escapeHtml(rec.waktu_konfirmasi || "-")}</strong></span>
            </div>
            <div class="payment-receipt-details">
              <div><span>Nama peserta</span><strong>${escapeHtml(rec.nama)}</strong></div>
              <div><span>NIM</span><strong class="tabular-nums">${escapeHtml(rec.nim)}</strong></div>
              <div><span>Kelas</span><strong>${escapeHtml(rec.kelas || "-")}</strong></div>
              <div><span>Program studi</span><strong>${escapeHtml(rec.prodi || "-")}</strong></div>
              <div><span>Kode bukti pembayaran</span><strong>${escapeHtml(rec.kode_bukti || "-")}</strong></div>
              <div><span>Status verifikasi</span><strong>${statusBayarBadge(rec.status)}</strong></div>
            </div>
            <div class="payment-receipt-total">
              <span>Jumlah pembayaran</span>
              <strong>${formatRupiah(rec.nominal)}</strong>
            </div>
            <section class="payment-receipt-proof">
              <h4>Foto bukti pembayaran</h4>
              ${proofUrl
                ? `<a class="payment-proof-image-link" href="${escapeHtml(proofUrl)}" target="_blank" rel="noopener noreferrer" aria-label="Buka foto bukti pembayaran">
                    <img class="payment-proof-image" src="${escapeHtml(proofUrl)}" alt="Foto bukti pembayaran ${escapeHtml(rec.nama)}" />
                  </a>
                  <a class="payment-proof-open no-print" href="${escapeHtml(proofUrl)}" target="_blank" rel="noopener noreferrer">Buka foto bukti di tab baru ↗</a>`
                : `<div class="payment-receipt-no-proof">Foto bukti belum tersedia.</div>`
              }
            </section>
            <footer class="payment-receipt-footer">
              Dokumen simulasi pembayaran untuk keperluan akademik. Bukan kuitansi transaksi keuangan resmi.
            </footer>
          </article>
          <div class="payment-receipt-actions no-print">
            <button type="button" class="btn btn-primary" id="btnPrintPaymentReceipt">🖨 Cetak / Simpan PDF</button>
            ${rec.status !== "LUNAS"
              ? `<button type="button" class="btn btn-soft" id="btnModalSetLunas">✓ Ubah ke LUNAS</button>`
              : ""
            }
            ${rec.status === "MENUNGGU"
              ? `<button type="button" class="btn btn-danger-soft" id="btnModalSetTolak">✕ Tolak</button>`
              : ""
            }
          </div>
        </div>
      </div>
    `;
    document.getElementById("btnCloseSheet").onclick = closeModal;
    document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };
    document.getElementById("btnPrintPaymentReceipt").onclick = () => {
      const cleanup = () => document.body.classList.remove("printing-payment-receipt");
      document.body.classList.add("printing-payment-receipt");
      window.addEventListener("afterprint", cleanup, { once: true });
      window.print();
      window.setTimeout(cleanup, 1500);
    };
    const bLunas = document.getElementById("btnModalSetLunas");
    if (bLunas) bLunas.onclick = () => { updatePaymentStatusInstant(nim, "LUNAS"); closeModal(); };
    const bTolak = document.getElementById("btnModalSetTolak");
    if (bTolak) bTolak.onclick = () => { updatePaymentStatusInstant(nim, "DITOLAK"); closeModal(); };
  }

  function updatePaymentStatusInstant(nim, statusBaru) {
    const rec = cariDataBayar(nim, ui.data.pembayaran);
    if (!rec) return;
    rec.status = statusBaru;
    if (!rec.waktu_konfirmasi) rec.waktu_konfirmasi = formatWaktuSekarang();
    persist();
    broadcastRealtime("pembayaran_updated", { nim, status: statusBaru });
    logAction(ui.adminSession?.id_admin || "Admin", "Verifikasi Pembayaran", `${nim} -> ${statusBaru}`);
    if (statusBaru === "LUNAS") launchConfetti();
    showToast(`${rec.nama} (${nim}) kini ${statusBaru} (tanpa refresh)`, statusBaru === "LUNAS" ? "success" : "warning");
    render();
  }

  function getTableDataForPDF(tableName) {
    const csvText = tableToCSVText(tableName, ui.data);
    const parsed = window.CBTCSV.parseCSVWithHeaders(csvText);
    return {
      headers: EXPECTED_HEADERS[tableName] || parsed.headers,
      rows: parsed.rows || [],
    };
  }

  const TABLE_TITLES = {
    akun_dosen: "Akun Dosen",
    akun_admin: "Akun Admin Keuangan",
    akun_pengawas: "Akun Pengawas Ujian",
    bank_soal: "Bank Soal",
    ujian: "Daftar Ruang & Kode Ujian",
    pembayaran: "Data Pembayaran Peserta",
    jawaban_esai: "Jawaban & Koreksi Esai",
    rekap_nilai: "Rekap Nilai Peserta",
    sesi_ujian: "Sesi Ujian Real-Time",
    log_pelanggaran: "Log Pelanggaran Ujian",
    detail_jawaban_pg: "Detail Jawaban Pilihan Ganda",
  };

  function exportTableAsPDF(tableName, filenameOverride = null) {
    const { headers, rows } = getTableDataForPDF(tableName);
    const title = TABLE_TITLES[tableName] || tableName;
    window.CBTPDF.exportTableToPDF({
      filename: filenameOverride || `${tableName}.pdf`,
      title,
      subtitle: `CBT-AI · Universitas Pancasakti Tegal · Tabel ${tableName} (${rows.length} baris)`,
      tableName,
      headers,
      rows,
    });
  }

  function exportAllTablesAsPDF() {
    const tables = Object.keys(EXPECTED_HEADERS);
    const sections = tables.map((t) => {
      const { headers, rows } = getTableDataForPDF(t);
      return {
        tableName: t,
        title: `${TABLE_TITLES[t] || t} (${t})`,
        subtitle: `${rows.length} baris data`,
        headers,
        rows,
      };
    });
    window.CBTPDF.exportMultiTableToPDF({
      filename: "database_cbt_lengkap.pdf",
      docTitle: "Database Lengkap CBT-AI",
      docSubtitle: `CBT-AI · Universitas Pancasakti Tegal · ${tables.length} tabel data (dapat diimpor kembali)`,
      sections,
    });
  }

  async function importPDFIntoTable(tableName, file) {
    const parsedPdf = await window.CBTPDF.readPDFFile(file);
    if (!parsedPdf.ok) {
      return { ok: false, message: parsedPdf.message };
    }
    if (parsedPdf.mode === "embedded") {
      const p = parsedPdf.payload;
      if (p.multi && p.tables && typeof p.tables === "object") {
        // Jika user mengunggah PDF database lengkap, pulihkan semua tabel yang ada di dalamnya
        let totalRows = 0;
        let restoredTables = 0;
        Object.keys(p.tables).forEach((tName) => {
          if (!EXPECTED_HEADERS[tName]) return;
          const tbl = p.tables[tName];
          if (Array.isArray(tbl?.rows)) {
            const csvText = window.CBTCSV.serializeCSV(tbl.headers || EXPECTED_HEADERS[tName], tbl.rows);
            const res = importCSVIntoState(tName, csvText, ui.data);
            if (res.ok) {
              totalRows += res.count || 0;
              restoredTables++;
            }
          }
        });
        if (restoredTables === 0) {
          return { ok: false, message: "Tidak ada tabel yang cocok di dalam berkas PDF tersebut." };
        }
        return {
          ok: true,
          count: totalRows,
          message: `${restoredTables} tabel (${totalRows} baris) berhasil diimpor dari PDF database.`,
        };
      }
      if (p.table && p.table !== tableName) {
        return {
          ok: false,
          message: `Berkas PDF ini berisi tabel "${p.table}", sedangkan tab aktif adalah "${tableName}". Pindah ke tab "${p.table}" terlebih dahulu.`,
        };
      }
      const csvText = window.CBTCSV.serializeCSV(p.headers || EXPECTED_HEADERS[tableName], p.rows || []);
      return importCSVIntoState(tableName, csvText, ui.data);
    }

    // Fallback: PDF eksternal berbasis teks (format CSV/pipe/tab)
    const lines = parsedPdf.lines.map((l) => l.replace(/\s*\|\s*/g, ",").replace(/\t/g, ",")).join("\n");
    const res = importCSVIntoState(tableName, lines, ui.data);
    if (!res.ok) {
      return {
        ok: false,
        message: `Struktur tabel PDF tidak sesuai untuk "${tableName}". Gunakan berkas PDF hasil ekspor dari CBT-AI.`,
      };
    }
    return res;
  }

  function openCsvStudio() {
    let activeTable = "bank_soal";
    let viewMode = "table"; // "table" | "raw"
    const tables = Object.keys(EXPECTED_HEADERS);
    const root = document.getElementById("modalRoot");

    const draw = () => {
      const csvText = tableToCSVText(activeTable, ui.data);
      const parsed = window.CBTCSV.parseCSVWithHeaders(csvText);
      const headers = EXPECTED_HEADERS[activeTable];

      root.innerHTML = `
        <div class="sheet-backdrop" id="modalBackdrop">
          <div class="ios-sheet" style="max-width:820px;">
            <div class="sheet-handle"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
              <div>
                <h3 style="margin:0;">Pusat Dokumen PDF</h3>
                <div class="muted" style="font-size:12px;">Kolom: <code>${headers.join(", ")}</code></div>
              </div>
              <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
            </div>

            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px;">
              ${tables.map((t) => `<button type="button" class="btn btn-sm ${activeTable === t ? "btn-primary" : "btn-soft"}" data-csv-tab="${t}">${t}</button>`).join("")}
            </div>

            <div class="segmented-wrap" style="grid-template-columns:repeat(2,1fr);margin-bottom:10px;">
              <div class="segmented-indicator"></div>
              <button type="button" class="seg-btn ${viewMode === "table" ? "active" : ""}" data-csv-view="table">Tampilan Tabel</button>
              <button type="button" class="seg-btn ${viewMode === "raw" ? "active" : ""}" data-csv-view="raw">Ringkasan Teks</button>
            </div>

            ${viewMode === "table"
          ? `
              <div class="table-wrap" style="max-height:260px;overflow:auto;margin-bottom:12px;">
                <table class="data-table">
                  <thead><tr>${headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr></thead>
                  <tbody>
                    ${parsed.rows.length === 0
            ? `<tr><td colspan="${headers.length}" class="muted">Berkas kosong (0 baris).</td></tr>`
            : parsed.rows.map((r) => `<tr>${headers.map((h) => `<td>${escapeHtml(r[h])}</td>`).join("")}</tr>`).join("")
          }
                  </tbody>
                </table>
              </div>
            `
          : `<textarea class="ios-textarea" readonly style="font-family:monospace;font-size:12px;min-height:220px;margin-bottom:12px;">${escapeHtml(csvText)}</textarea>`
        }

            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" id="btnDlOneCsv" class="btn btn-primary btn-sm">⬇ Ekspor ${activeTable}.pdf</button>
              <button type="button" id="btnDlAllCsv" class="btn btn-soft btn-sm">⬇ Ekspor Semua PDF</button>
              <label class="btn btn-soft btn-sm" style="cursor:pointer;">
                ⬆ Impor ${activeTable} (.pdf)
                <input id="inputImportCsv" type="file" accept=".pdf,application/pdf" style="display:none;" />
              </label>
              ${activeTable === "pembayaran"
          ? `<button type="button" id="btnClearPayTest" class="btn btn-warn-soft btn-sm">Simulasi Kosongkan Bayar (F3-7)</button>`
          : ""
        }
              <button type="button" id="btnResetSeed" class="btn btn-danger-soft btn-sm" style="margin-left:auto;">Reset Data Contoh</button>
            </div>
          </div>
        </div>
      `;
      updateSegmentedIndicator();

      document.getElementById("btnCloseSheet").onclick = closeModal;
      document.getElementById("modalBackdrop").onclick = (e) => {
        if (e.target.id === "modalBackdrop") closeModal();
      };
      root.querySelectorAll("[data-csv-tab]").forEach((b) => {
        b.onclick = () => {
          activeTable = b.dataset.csvTab;
          draw();
        };
      });
      root.querySelectorAll("[data-csv-view]").forEach((b) => {
        b.onclick = () => {
          viewMode = b.dataset.csvView;
          draw();
        };
      });
      document.getElementById("btnDlOneCsv").onclick = () => {
        exportTableAsPDF(activeTable);
        showToast(`${activeTable}.pdf diunduh`, "success");
      };
      document.getElementById("btnDlAllCsv").onclick = () => {
        exportAllTablesAsPDF();
        showToast("database_cbt_lengkap.pdf diunduh", "success");
      };
      document.getElementById("inputImportCsv").onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const res = await importPDFIntoTable(activeTable, file);
        if (!res.ok) {
          showToast(res.message, "error", 4800);
          return;
        }
        persist();
        logAction("Database", `Impor ${activeTable}.pdf`, res.message);
        showToast(res.message, "success");
        draw();
        render();
      };
      const btnClearPay = document.getElementById("btnClearPayTest");
      if (btnClearPay) {
        btnClearPay.onclick = () => {
          ui.data.pembayaran = {};
          persist();
          showToast("Data pembayaran dikosongkan sementara untuk uji F3-7", "warning");
          draw();
          render();
        };
      }
      document.getElementById("btnResetSeed").onclick = () => {
        openConfirmModal(
          "Reset ke Data Contoh?",
          "Seluruh perubahan soal, token, pembayaran, dan nilai akan dikembalikan ke data awal fiktif.",
          "Ya, Reset",
          () => {
            ui.data = resetToDefaultSeed();
            persist();
            ui.dosenSession = null;
            ui.adminSession = null;
            logAction("Sistem", "Reset Data", "Kembali ke data awal fiktif");
            showToast("Data berhasil direset ke contoh awal", "info");
            navigate("#login");
          },
          true
        );
      };
    };
    draw();
  }

  function downloadTextFile(filename, text) {
    const blob = new Blob([text], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  /* ========================================================================
     EVENT BINDING
     ======================================================================== */

  function bindEvents() {
    // Ripple on buttons
    document.querySelectorAll(".btn").forEach((btn) => {
      btn.addEventListener("click", (e) => triggerRipple(btn, e));
    });

    // Route links
    document.querySelectorAll("[data-go-hash]").forEach((el) => {
      el.onclick = () => navigate(el.dataset.goHash);
    });

    const btnSwitchRole = document.getElementById("btnSwitchRole");
    const btnDockSwitchRole = document.getElementById("btnDockSwitchRole");
    const doSwitchRole = () => {
      if (ui.exam.step === "running") {
        showToast("Selesaikan atau keluar dari sesi ujian sebelum ganti peran.", "warning");
        return;
      }
      ui.dosenSession = null;
      ui.adminSession = null;
      ui.pengawasSession = null;
      ui.mhsNim = "";
      navigate("#login");
    };
    if (btnSwitchRole) btnSwitchRole.onclick = doSwitchRole;
    if (btnDockSwitchRole) btnDockSwitchRole.onclick = doSwitchRole;

    const btnSidebarLogout = document.getElementById("btnSidebarLogout");
    if (btnSidebarLogout) {
      btnSidebarLogout.onclick = () => {
        if (ui.route.startsWith("#dosen/") || ui.dosenSession) {
          persist();
          logAction(ui.dosenSession.id_dosen, "Simpan & Keluar", "Logout sesi dosen");
          ui.dosenSession = null;
        } else if (ui.route.startsWith("#admin/") || ui.adminSession) {
          persist();
          logAction(ui.adminSession.id_admin, "Keluar", "Logout sesi admin");
          ui.adminSession = null;
        } else if (ui.route.startsWith("#pengawas/") || ui.pengawasSession) {
          persist();
          logAction(ui.pengawasSession.id_pengawas, "Keluar", "Logout sesi pengawas");
          ui.pengawasSession = null;
        }
        showToast("Perubahan disimpan & keluar", "info");
        navigate("#login");
      };
    }

    /* ---- Portal Login ---- */
    document.querySelectorAll("[data-login-role]").forEach((b) => {
      b.onclick = () => {
        ui.loginRole = b.dataset.loginRole;
        render();
      };
    });

    document.querySelectorAll("[data-demo-nim]").forEach((b) => {
      b.onclick = () => {
        const inp = document.getElementById("portalNim");
        if (inp) {
          inp.value = b.dataset.demoNim;
          inp.dispatchEvent(new Event("input"));
        }
      };
    });

    document.querySelectorAll("[data-demo-staff]").forEach((b) => {
      b.onclick = () => {
        const [id, pin] = b.dataset.demoStaff.split(":");
        document.getElementById("portalStaffId").value = id;
        document.getElementById("portalStaffPin").value = pin;
      };
    });

    const btnShowPin = document.getElementById("btnToggleShowPin");
    if (btnShowPin) {
      btnShowPin.onclick = () => {
        const curId = document.getElementById("portalStaffId")?.value || "";
        const curPin = document.getElementById("portalStaffPin")?.value || "";
        ui.showPin = !ui.showPin;
        render();
        const idEl = document.getElementById("portalStaffId");
        const pinEl = document.getElementById("portalStaffPin");
        if (idEl) idEl.value = curId;
        if (pinEl) pinEl.value = curPin;
      };
    }

    const portalNim = document.getElementById("portalNim");
    if (portalNim) {
      portalNim.oninput = () => {
        const val = portalNim.value.trim();
        const icon = document.getElementById("nimValidIcon");
        const err = document.getElementById("portalNimErr");
        if (/^\d{10}$/.test(val)) {
          portalNim.classList.remove("is-invalid");
          if (icon) { icon.textContent = "✓"; icon.style.color = "var(--green-700)"; }
          if (err) err.style.display = "none";
        } else {
          if (icon) { icon.textContent = val ? "✕" : ""; icon.style.color = "var(--danger-text)"; }
        }
      };
    }

    const formPortalMhs = document.getElementById("formPortalMhs");
    if (formPortalMhs) {
      formPortalMhs.onsubmit = (e) => {
        e.preventDefault();
        const nimRaw = document.getElementById("portalNim").value;
        const cek = validasiNim10Digit(nimRaw);
        if (!cek.valid) {
          const inp = document.getElementById("portalNim");
          const err = document.getElementById("portalNimErr");
          inp.classList.add("is-invalid", "shake");
          setTimeout(() => inp.classList.remove("shake"), 450);
          err.textContent = cek.message;
          err.style.display = "block";
          showToast(cek.message, "error");
          return;
        }
        const btn = document.getElementById("btnPortalSubmit");
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> Memproses...`;
        setTimeout(() => {
          ui.mhsNim = cek.nim;
          ui.exam.step = "nim";
          logAction(cek.nim, "Masuk Portal", "Mahasiswa membuka menu utama");
          navigate("#mhs/konfirmasi");
        }, 280);
      };
    }

    const formPortalStaff = document.getElementById("formPortalStaff");
    if (formPortalStaff) {
      formPortalStaff.onsubmit = (e) => {
        e.preventDefault();
        const id = document.getElementById("portalStaffId").value.trim().toUpperCase();
        const pin = document.getElementById("portalStaffPin").value.trim();
        const isDosen = ui.loginRole === "dosen";
        const btn = document.getElementById("btnPortalSubmit");
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner"></span> Memproses...`;

        setTimeout(() => {
          if (isDosen) {
            const found = ui.data.akun_dosen.find((d) => d.id_dosen === id && d.pin === pin);
            if (found) {
              ui.dosenSession = { id_dosen: found.id_dosen, nama: found.nama };
              ui.dosenAttempts = 0;
              ui.dosenLockUntil = 0;
              logAction(found.id_dosen, "Login Dosen", `Berhasil masuk (${found.nama})`);
              showToast(`Selamat datang, ${found.nama}`, "success");
              navigate("#dosen/dashboard");
              return;
            }
            ui.dosenAttempts += 1;
            if (ui.dosenAttempts >= 3) {
              ui.dosenLockUntil = Date.now() + 30000;
              ui.dosenAttempts = 0;
              startLockTicker();
              showToast("Akses ditolak! Dikunci 30 detik", "error");
            } else {
              showToast(`ID atau PIN dosen salah (Sisa ${3 - ui.dosenAttempts}x)`, "error");
            }
          } else if (ui.loginRole === "admin") {
            const found = ui.data.akun_admin.find((a) => a.id_admin === id && a.pin === pin);
            if (found) {
              ui.adminSession = { id_admin: found.id_admin, nama: found.nama };
              ui.adminAttempts = 0;
              ui.adminLockUntil = 0;
              logAction(found.id_admin, "Login Admin", "Berhasil masuk Admin Keuangan");
              showToast(`Selamat datang, ${found.nama}`, "success");
              navigate("#admin/verifikasi");
              return;
            }
            ui.adminAttempts += 1;
            if (ui.adminAttempts >= 3) {
              ui.adminLockUntil = Date.now() + 30000;
              ui.adminAttempts = 0;
              startLockTicker();
              showToast("Akses ditolak! Dikunci 30 detik", "error");
            } else {
              showToast(`ID atau PIN admin salah (Sisa ${3 - ui.adminAttempts}x)`, "error");
            }
          } else {
            const found = (ui.data.akun_pengawas || []).find((p) => p.id_pengawas === id && p.pin === pin);
            if (found) {
              ui.pengawasSession = { id_pengawas: found.id_pengawas, nama: found.nama };
              ui.pengawasAttempts = 0;
              ui.pengawasLockUntil = 0;
              logAction(found.id_pengawas, "Login Pengawas", `Berhasil masuk (${found.nama})`);
              showToast(`Selamat datang, ${found.nama}`, "success");
              navigate("#pengawas/monitor");
              return;
            }
            ui.pengawasAttempts += 1;
            if (ui.pengawasAttempts >= 3) {
              ui.pengawasLockUntil = Date.now() + 30000;
              ui.pengawasAttempts = 0;
              startLockTicker();
              showToast("Akses ditolak! Dikunci 30 detik", "error");
            } else {
              showToast(`ID atau PIN pengawas salah (Sisa ${3 - ui.pengawasAttempts}x)`, "error");
            }
          }
          render();
          const card = document.querySelector(".portal-split, .portal-card");
          if (card) {
            card.classList.add("shake");
            setTimeout(() => card.classList.remove("shake"), 450);
          }
        }, 280);
      };
    }

    /* ---- Dosen ---- */
    const btnQuickAddSoal = document.getElementById("btnQuickAddSoal");
    if (btnQuickAddSoal) btnQuickAddSoal.onclick = () => { navigate("#dosen/soal"); openSoalSheet(null); };

    const btnTambahSoal = document.getElementById("btnTambahSoal");
    if (btnTambahSoal) btnTambahSoal.onclick = () => openSoalSheet(null);

    const btnImportSoalPdf = document.getElementById("btnImportSoalPdf");
    if (btnImportSoalPdf) btnImportSoalPdf.onclick = () => openImportSoalSheet();

    const btnTestIsolasi = document.getElementById("btnTestIsolasiSoal");
    if (btnTestIsolasi) {
      btnTestIsolasi.onclick = () => {
        const other = ui.data.bank_soal.find((s) => s.id_dosen !== ui.dosenSession.id_dosen);
        if (!other) {
          showToast("Tidak ada soal milik dosen lain untuk diuji", "info");
          return;
        }
        const res = ubahSoalMilikDosen(ui.data.bank_soal, ui.dosenSession.id_dosen, other.id_soal, {
          pertanyaan: "Uji",
          bobot: 10,
        });
        showToast(`Uji akses ID #${other.id_soal} (${other.id_dosen}): "${res.message}"`, "warning", 3800);
      };
    }

    const inputSearchSoal = document.getElementById("inputSearchSoal");
    if (inputSearchSoal) {
      inputSearchSoal.oninput = (e) => {
        ui.soalSearch = e.target.value;
        render();
        const el = document.getElementById("inputSearchSoal");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
    }

    document.querySelectorAll("[data-soal-filter]").forEach((b) => {
      b.onclick = () => { ui.soalFilter = b.dataset.soalFilter; render(); };
    });

    const selectSortSoal = document.getElementById("selectSortSoal");
    if (selectSortSoal) selectSortSoal.onchange = (e) => { ui.soalSort = e.target.value; render(); };

    document.querySelectorAll("[data-preview-soal]").forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.previewSoal);
        const soal = ui.data.bank_soal.find((s) => Number(s.id_soal) === id && s.id_dosen === ui.dosenSession.id_dosen);
        if (!soal) { showToast("Soal tidak ditemukan.", "error"); return; }
        const root = document.getElementById("modalRoot");
        root.innerHTML = `
          <div class="sheet-backdrop" id="modalBackdrop">
            <div class="ios-sheet">
              <div class="sheet-handle"></div>
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <span class="badge badge-green">Pratinjau Soal #${soal.id_soal} · ${soal.jenis} · Bobot ${soal.bobot}</span>
                <button type="button" class="btn btn-soft btn-sm" id="btnCloseSheet">Tutup</button>
              </div>
              <div style="font-size:16px;font-weight:600;margin-bottom:12px;">${escapeHtml(soal.pertanyaan)}</div>
              ${soal.jenis === "PG" ? ["A", "B", "C", "D"].map((h) => `<div class="pg-choice ${soal.kunci === h ? "selected" : ""}"><div class="pg-letter">${h}</div><div>${escapeHtml(soal.opsi[h])}</div></div>`).join("") : `<div class="callout info">Mahasiswa akan menjawab pada kolom teks esai.</div>`}
            </div>
          </div>
        `;
        document.getElementById("btnCloseSheet").onclick = closeModal;
        document.getElementById("modalBackdrop").onclick = (e) => { if (e.target.id === "modalBackdrop") closeModal(); };
      };
    });

    document.querySelectorAll("[data-edit-soal]").forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.editSoal);
        const soal = ui.data.bank_soal.find((s) => Number(s.id_soal) === id && s.id_dosen === ui.dosenSession.id_dosen);
        if (!soal) { showToast("Soal tidak ditemukan.", "error"); return; }
        openSoalSheet(soal);
      };
    });

    document.querySelectorAll("[data-del-soal]").forEach((b) => {
      b.onclick = () => {
        const id = Number(b.dataset.delSoal);
        openConfirmModal(
          `Hapus Soal #${id}?`,
          "Soal yang dihapus tidak dapat dikembalikan. ID soal baru selanjutnya memakai ID terbesar + 1.",
          "Hapus",
          () => {
            const res = hapusSoalMilikDosen(ui.data.bank_soal, ui.dosenSession.id_dosen, id);
            if (!res.ok) { showToast(res.message, "error"); return; }
            persist();
            logAction(ui.dosenSession.id_dosen, "Hapus Soal", `ID #${id}`);
            showToast("Tersimpan · Soal dihapus", "info");
            render();
          },
          true
        );
      };
    });

    const btnBuatToken = document.getElementById("btnBuatToken");
    if (btnBuatToken) btnBuatToken.onclick = () => openTokenSheet(null);

    document.querySelectorAll("[data-qr-token]").forEach((b) => {
      b.onclick = () => {
        const u = ui.data.ujian.find((x) => x.token === b.dataset.qrToken && x.id_dosen === ui.dosenSession.id_dosen);
        if (u) openQrModal(u);
      };
    });

    document.querySelectorAll("[data-edit-token]").forEach((b) => {
      b.onclick = () => {
        const u = ui.data.ujian.find((x) => x.token === b.dataset.editToken && x.id_dosen === ui.dosenSession.id_dosen);
        if (u) openTokenSheet(u);
      };
    });

    document.querySelectorAll("[data-copy-token]").forEach((b) => {
      b.onclick = async () => {
        try {
          await navigator.clipboard.writeText(b.dataset.copyToken);
          showToast(`Token ${b.dataset.copyToken} disalin`, "success");
        } catch {
          showToast(`Token: ${b.dataset.copyToken}`, "info");
        }
      };
    });

    document.querySelectorAll("[data-toggle-token]").forEach((b) => {
      b.onclick = () => {
        const u = ui.data.ujian.find((x) => x.token === b.dataset.toggleToken && x.id_dosen === ui.dosenSession.id_dosen);
        if (!u) return;
        u.status = u.status === "AKTIF" ? "NONAKTIF" : "AKTIF";
        persist();
        logAction(ui.dosenSession.id_dosen, "Ubah Status Ujian", `${u.token} -> ${u.status}`);
        showToast(`Token ${u.token} kini ${u.status}`, u.status === "AKTIF" ? "success" : "warning");
        render();
      };
    });

    document.querySelectorAll("[data-koreksi-tab]").forEach((b) => {
      b.onclick = () => { ui.koreksiTab = b.dataset.koreksiTab; render(); };
    });

    document.querySelectorAll("[data-ai-suggest]").forEach((btn) => {
      btn.onclick = async () => {
        const key = btn.dataset.aiSuggest;
        const [token, nim, idSoalStr] = key.split("__");
        const esaiObj = ui.data.jawaban_esai.find(
          (x) => x.token === token && x.nim === nim && Number(x.id_soal) === Number(idSoalStr)
        );
        const soal = ui.data.bank_soal.find((s) => Number(s.id_soal) === Number(idSoalStr));
        if (!esaiObj || !soal) return;

        ui.aiSuggestions[key] = { loading: true };
        render();

        try {
          if (!isHttpOrigin()) {
            throw new Error("Saran nilai AI memerlukan server lokal agar API key tetap aman di server. Jalankan: python cbt_ai.py --web (dengan GEMINI_API_KEY atau OPENAI_API_KEY).");
          }
          // Privasi ketat: TIDAK mengirim nama maupun NIM peserta!
          const resp = await fetch("/api/ai/suggest-essay", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pertanyaan: soal.pertanyaan,
              kunci_jawaban: soal.kunci_esai || "",
              jawaban_mahasiswa: esaiObj.jawaban,
              bobot_maks: Number(soal.bobot) || 10,
            }),
          });
          const data = await resp.json();
          if (!resp.ok || !data.ok) {
            throw new Error(data.error || "Gagal mendapatkan saran nilai dari AI server.");
          }
          ui.aiSuggestions[key] = {
            score: data.suggested_score,
            reasoning: data.reasoning,
            provider: data.provider,
            applied: false,
          };
          showToast(`Saran AI diterima: ${data.suggested_score}/${soal.bobot}`, "success");
        } catch (err) {
          ui.aiSuggestions[key] = { error: err.message };
          showToast("Saran AI tidak tersedia — dosen tetap dapat menilai manual", "warning", 3800);
        }
        render();
      };
    });

    document.querySelectorAll("[data-apply-ai]").forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.applyAi;
        const score = btn.dataset.applyScore;
        if (ui.aiSuggestions[key]) ui.aiSuggestions[key].applied = true;
        const form = document.querySelector(`.form-grade-essay[data-essay-key="${CSS.escape(key)}"]`);
        if (form) {
          const inp = form.querySelector("[name='skor']");
          if (inp) { inp.value = String(score); inp.focus(); }
        }
        showToast("Skor saran AI diterapkan — silakan tinjau lalu simpan", "info");
      };
    });

    document.querySelectorAll("[data-detail-nilai]").forEach((btn) => {
      btn.onclick = () => {
        const [token, nim] = btn.dataset.detailNilai.split("__");
        openDetailNilaiModal(token, nim);
      };
    });

    document.querySelectorAll(".form-grade-essay").forEach((form) => {
      form.onsubmit = (e) => {
        e.preventDefault();
        const [token, nim, idSoalStr] = form.dataset.essayKey.split("__");
        const bobot = Number(form.dataset.bobot);
        const skorRaw = form.querySelector("[name='skor']").value;
        const catatan = form.querySelector("[name='catatan']").value.trim();

        const cek = bacaSkorEsai(skorRaw, bobot);
        if (!cek.valid) {
          showToast(cek.message, "error");
          return;
        }
        const esaiObj = ui.data.jawaban_esai.find(
          (x) => x.token === token && x.nim === nim && Number(x.id_soal) === Number(idSoalStr)
        );
        if (!esaiObj) return;
        esaiObj.skor = String(cek.skor);
        esaiObj.catatan = catatan;

        const semuaPeserta = ui.data.jawaban_esai.filter((x) => x.token === token && x.nim === nim);
        if (semuaPeserta.every((x) => String(x.skor).trim() !== "")) {
          const poinEsai = semuaPeserta.reduce((acc, x) => acc + Number(x.skor), 0);
          const rekap = ui.data.rekap_nilai.find((r) => r.token === token && r.nim === nim);
          if (rekap) {
            const nilaiAkhir = hitungNilaiAkhir(rekap.poin_pg, poinEsai, rekap.total_bobot);
            const predikat = tentukanPredikat(nilaiAkhir);
            perbaruiRekap(ui.data.rekap_nilai, { token, nim, poinEsai, nilaiAkhir, predikat });
            persist();
            logAction(ui.dosenSession.id_dosen, "Finalisasi Nilai", `Token ${token} · Nilai ${nilaiAkhir.toFixed(2)} (${predikat})`);
            showToast(`Koreksi selesai! Nilai akhir ${nilaiAkhir.toFixed(2)} (${predikat}) · Status FINAL`, "success", 4200);
            render();
            return;
          }
        }
        persist();
        logAction(ui.dosenSession.id_dosen, "Koreksi Esai", `Token ${token} · Soal #${idSoalStr} -> ${cek.skor}`);
        showToast("Tersimpan · Skor esai diperbarui", "success");
        render();
      };
    });

    const selectStatToken = document.getElementById("selectStatToken");
    if (selectStatToken) selectStatToken.onchange = (e) => { ui.statToken = e.target.value; ui.statPage = 1; render(); };

    const inputStatSearch = document.getElementById("inputStatSearch");
    if (inputStatSearch) {
      inputStatSearch.oninput = (e) => {
        ui.statSearch = e.target.value;
        ui.statPage = 1;
        render();
        const el = document.getElementById("inputStatSearch");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
    }
    const btnStatPrev = document.getElementById("btnStatPrev");
    if (btnStatPrev) btnStatPrev.onclick = () => { ui.statPage = Math.max(1, ui.statPage - 1); render(); };
    const btnStatNext = document.getElementById("btnStatNext");
    if (btnStatNext) btnStatNext.onclick = () => { ui.statPage += 1; render(); };
    const btnExportRekap = document.getElementById("btnExportRekapPdf");
    if (btnExportRekap) {
      btnExportRekap.onclick = () => {
        exportTableAsPDF("rekap_nilai", "rekap_nilai.pdf");
        showToast("rekap_nilai.pdf diunduh", "success");
      };
    }

    const btnDownloadAllNilaiPdf = document.getElementById("btnDownloadAllNilaiPdf");
    if (btnDownloadAllNilaiPdf) {
      btnDownloadAllNilaiPdf.onclick = () => {
        const list = ui.mhsNim
          ? ui.data.rekap_nilai.filter((r) => r.nim === ui.mhsNim && r.status_nilai === "FINAL")
          : [];
        if (!list.length) return;
        const headers = ["token", "nim", "nama", "poin_pg", "poin_esai", "total_bobot", "nilai_akhir", "predikat", "waktu_selesai"];
        window.CBTPDF.exportTableToPDF({
          filename: `hasil_nilai_${ui.mhsNim}.pdf`,
          title: `Laporan Nilai - NIM ${ui.mhsNim}`,
          subtitle: `${list.length} ujian berstatus FINAL`,
          tableName: null,
          headers,
          rows: list,
        });
        showToast(`hasil_nilai_${ui.mhsNim}.pdf diunduh`, "success");
      };
    }

    document.querySelectorAll("[data-dl-nilai-pdf]").forEach((btn) => {
      btn.onclick = () => {
        const [token, nim] = btn.dataset.dlNilaiPdf.split("__");
        const r = ui.data.rekap_nilai.find((x) => x.token === token && x.nim === nim);
        if (!r) return;
        const ujian = ui.data.ujian.find((u) => u.token === token);
        const esaiList = ui.data.jawaban_esai.filter((e) => e.token === token && e.nim === nim);
        window.CBTPDF.exportNilaiPesertaPDF(r, ujian, esaiList, ui.data.bank_soal);
        showToast(`nilai_${nim}_${token}.pdf diunduh`, "success");
      };
    });

    /* ---- Admin ---- */
    document.querySelectorAll("[data-verify-nim]").forEach((btn) => {
      btn.onclick = () => {
        const nim = btn.dataset.verifyNim;
        const statusBaru = btn.dataset.verifyStatus;
        const rec = cariDataBayar(nim, ui.data.pembayaran);
        if (!rec) return;
        openConfirmModal(
          `Ubah Status ke ${statusBaru}?`,
          `Peserta ${rec.nama} (${nim}) dengan kode bukti ${rec.kode_bukti} akan diubah menjadi ${statusBaru}.`,
          `Ya, Set ${statusBaru}`,
          () => {
            rec.status = statusBaru;
            persist();
            logAction(ui.adminSession.id_admin, "Verifikasi Pembayaran", `${nim} -> ${statusBaru}`);
            if (statusBaru === "LUNAS") launchConfetti();
            showToast(`${rec.nama} (${nim}) kini ${statusBaru}`, statusBaru === "LUNAS" ? "success" : "warning");
            render();
          },
          statusBaru === "DITOLAK"
        );
      };
    });

    const formDaftarPeserta = document.getElementById("formDaftarPeserta");
    if (formDaftarPeserta) {
      formDaftarPeserta.onsubmit = (e) => {
        e.preventDefault();
        const cek = validasiNim10Digit(document.getElementById("inputPesertaNim").value);
        if (!cek.valid) { showToast(cek.message, "error"); return; }
        if (cariDataBayar(cek.nim, ui.data.pembayaran)) {
          showToast(`NIM ${cek.nim} sudah terdaftar.`, "error");
          return;
        }
        const nama = document.getElementById("inputPesertaNama").value.trim();
        const kelas = document.getElementById("inputPesertaKelas").value.trim();
        const prodi = document.getElementById("inputPesertaProdi").value.trim();
        const nominal = document.getElementById("inputPesertaNominal").value.trim();
        if (!nama) { showToast("Nama lengkap wajib diisi.", "error"); return; }
        if (!kelas) { showToast("Kelas wajib diisi.", "error"); return; }
        if (!prodi) { showToast("Program studi wajib diisi.", "error"); return; }
        if (!/^\d+$/.test(nominal) || Number(nominal) <= 0) {
          showToast("Nominal harus bilangan bulat positif.", "error");
          return;
        }
        ui.data.pembayaran[cek.nim] = {
          nim: cek.nim,
          nama,
          kelas,
          prodi,
          nominal,
          kode_bukti: "",
          status: "BELUM",
          waktu_konfirmasi: "",
        };
        persist();
        logAction(ui.adminSession.id_admin, "Daftarkan Peserta", `${nama} (${cek.nim}) -> BELUM`);
        showToast(`${nama} terdaftar dengan status BELUM`, "success");
        formDaftarPeserta.reset();
        document.getElementById("inputPesertaNominal").value = "50000";
      };
    }

    const inputSearchBayar = document.getElementById("inputSearchBayar");
    if (inputSearchBayar) {
      inputSearchBayar.oninput = (e) => {
        ui.bayarSearch = e.target.value;
        ui.bayarPage = 1;
        render();
        const el = document.getElementById("inputSearchBayar");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
    }
    const selectBayarSort = document.getElementById("selectBayarSort");
    if (selectBayarSort) selectBayarSort.onchange = (e) => { ui.bayarSort = e.target.value; render(); };
    document.querySelectorAll("[data-bayar-filter]").forEach((b) => {
      b.onclick = () => { ui.bayarFilter = b.dataset.bayarFilter; ui.bayarPage = 1; render(); };
    });
    const btnBayarPrev = document.getElementById("btnBayarPrev");
    if (btnBayarPrev) btnBayarPrev.onclick = () => { ui.bayarPage = Math.max(1, ui.bayarPage - 1); render(); };
    const btnBayarNext = document.getElementById("btnBayarNext");
    if (btnBayarNext) btnBayarNext.onclick = () => { ui.bayarPage += 1; render(); };

    document.querySelectorAll("[data-inspect-pay]").forEach((btn) => {
      btn.onclick = () => openPayInspectModal(btn.dataset.inspectPay);
    });
    document.querySelectorAll("[data-instant-lunas]").forEach((btn) => {
      btn.onclick = () => updatePaymentStatusInstant(btn.dataset.instantLunas, "LUNAS");
    });
    document.querySelectorAll("[data-instant-tolak]").forEach((btn) => {
      btn.onclick = () => updatePaymentStatusInstant(btn.dataset.instantTolak, "DITOLAK");
    });
    document.querySelectorAll("[data-delete-peserta]").forEach((btn) => {
      btn.onclick = () => {
        const nim = btn.dataset.deletePeserta;
        const peserta = cariDataBayar(nim, ui.data.pembayaran);
        if (!peserta) return;
        const supabaseConfigured = window.CBTSupabase && window.CBTSupabase.isConfigured();
        const cakupan = supabaseConfigured
          ? "Akun peserta akan dihapus dari aplikasi dan Supabase."
          : "Akun peserta akan dihapus dari data lokal saja. Data Supabase tidak berubah.";
        openConfirmModal(
          `Hapus akun ${peserta.nama}?`,
          `${cakupan} Riwayat ujian, jawaban, dan nilai tetap disimpan. Tindakan ini tidak dapat dibatalkan.`,
          "Hapus Akun",
          async () => {
            try {
              if (supabaseConfigured) {
                await window.CBTSupabase.deleteParticipant(nim);
              }
              delete ui.data.pembayaran[nim];
              persist();
              logAction(ui.adminSession.id_admin, "Hapus Akun Peserta", `${peserta.nama} (${nim})`);
              showToast(
                supabaseConfigured
                  ? `Akun ${peserta.nama} berhasil dihapus dari aplikasi dan Supabase.`
                  : `Akun ${peserta.nama} dihapus dari data lokal.`,
                supabaseConfigured ? "success" : "warning"
              );
              render();
            } catch (err) {
              showToast(`Gagal menghapus akun peserta: ${err.message}`, "error", 4500);
            }
          },
          true
        );
      };
    });

    /* ---- Pengawas ---- */
    const selectProctorToken = document.getElementById("selectProctorToken");
    if (selectProctorToken) selectProctorToken.onchange = (e) => { ui.proctorToken = e.target.value; render(); };
    const inputProctorSearch = document.getElementById("inputProctorSearch");
    if (inputProctorSearch) {
      inputProctorSearch.oninput = (e) => {
        ui.proctorSearch = e.target.value;
        render();
        const el = document.getElementById("inputProctorSearch");
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      };
    }
    const btnProctorRefresh = document.getElementById("btnProctorRefresh");
    if (btnProctorRefresh) {
      btnProctorRefresh.onclick = async () => {
        ui.data = loadAppState();
        await pullProctorFromServer();
        showToast("Data pemantauan diperbarui", "info", 1800);
        render();
      };
    }
    const btnExportViolPdf = document.getElementById("btnExportViolPdf");
    if (btnExportViolPdf) {
      btnExportViolPdf.onclick = () => {
        exportTableAsPDF("log_pelanggaran", "log_pelanggaran.pdf");
        showToast("log_pelanggaran.pdf diunduh", "success");
      };
    }

    /* ---- Database & Cloud ---- */
    document.querySelectorAll("[data-db-tab]").forEach((b) => {
      b.onclick = () => { ui.dbTable = b.dataset.dbTab; render(); };
    });
    document.querySelectorAll("[data-db-view]").forEach((b) => {
      b.onclick = () => { ui.dbViewMode = b.dataset.dbView; render(); };
    });
    const btnDbDlOne = document.getElementById("btnDbDlOnePdf");
    if (btnDbDlOne) {
      btnDbDlOne.onclick = () => {
        exportTableAsPDF(ui.dbTable);
        showToast(`${ui.dbTable}.pdf diunduh`, "success");
      };
    }
    const btnDbDlAll = document.getElementById("btnDbDlAllPdf");
    if (btnDbDlAll) {
      btnDbDlAll.onclick = () => {
        exportAllTablesAsPDF();
        showToast("database_cbt_lengkap.pdf diunduh", "success");
      };
    }
    const inpDbImport = document.getElementById("inputDbImportPdf");
    if (inpDbImport) {
      inpDbImport.onchange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const res = await importPDFIntoTable(ui.dbTable, file);
        if (!res.ok) { showToast(res.message, "error", 5000); return; }
        persist();
        logAction("Database", `Impor ${ui.dbTable}.pdf`, res.message);
        showToast(res.message, "success");
        render();
      };
    }
    const btnDbClearPay = document.getElementById("btnDbClearPayTest");
    if (btnDbClearPay) {
      btnDbClearPay.onclick = () => {
        ui.data.pembayaran = {};
        persist();
        showToast("Data pembayaran dikosongkan sementara untuk uji F3-7", "warning");
        render();
      };
    }
    const btnDbBackupJson = document.getElementById("btnDbBackupJson");
    if (btnDbBackupJson) {
      btnDbBackupJson.onclick = () => {
        const json = exportSnapshotJSON(ui.data);
        const blob = new Blob([json], { type: "application/json;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `backup_cbt_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        ui.cloud.lastBackupAt = formatWaktuSekarang();
        saveCloudConfig(ui.cloud);
        showToast("Backup JSON berhasil diunduh", "success");
        render();
      };
    }
    const inpDbRestore = document.getElementById("inputDbRestoreJson");
    if (inpDbRestore) {
      inpDbRestore.onchange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = importSnapshotJSON(String(reader.result || ""));
          if (!res.ok) { showToast(res.message, "error", 4500); return; }
          ui.data = res.state;
          persist();
          ui.cloud.lastBackupAt = formatWaktuSekarang();
          saveCloudConfig(ui.cloud);
          logAction("Database", "Restore JSON", "Memulihkan snapshot penuh");
          showToast(res.message, "success");
          render();
        };
        reader.readAsText(file);
      };
    }
    const btnDbPushServer = document.getElementById("btnDbPushServer");
    if (btnDbPushServer) {
      btnDbPushServer.onclick = async () => {
        if (!isHttpOrigin()) {
          showToast("Jalankan python cbt_ai.py --web untuk menyimpan langsung ke server CSV lokal.", "warning", 4000);
          return;
        }
        try {
          const payload = { ...ui.data, pembayaran: Object.values(ui.data.pembayaran || {}) };
          const resp = await fetch("/api/state", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          });
          const data = await resp.json();
          if (!resp.ok || !data.ok) throw new Error(data.error || "Gagal menyimpan");
          ui.cloud.lastSyncAt = formatWaktuSekarang();
          ui.cloud.lastSyncStatus = "Tersimpan ke server lokal";
          saveCloudConfig(ui.cloud);
          showToast("Semua data tersimpan ke berkas CSV server lokal!", "success");
          render();
        } catch (err) {
          showToast(`Gagal sync server lokal: ${err.message}`, "error");
        }
      };
    }
    const btnDbPullServer = document.getElementById("btnDbPullServer");
    if (btnDbPullServer) {
      btnDbPullServer.onclick = async () => {
        if (!isHttpOrigin()) {
          showToast("Jalankan python cbt_ai.py --web untuk memuat dari server CSV lokal.", "warning", 4000);
          return;
        }
        try {
          const resp = await fetch("/api/state");
          const data = await resp.json();
          if (!resp.ok || !data.ok) throw new Error(data.error || "Gagal memuat");
          ui.data = ensureStateDefaults(data.data);
          persist({ sync: false });
          ui.cloud.lastSyncAt = formatWaktuSekarang();
          ui.cloud.lastSyncStatus = "Dimuat dari server lokal";
          saveCloudConfig(ui.cloud);
          showToast("Data terbaru dimuat dari server lokal!", "success");
          render();
        } catch (err) {
          showToast(`Gagal memuat server lokal: ${err.message}`, "error");
        }
      };
    }
    const btnDbSyncCloud = document.getElementById("btnDbSyncCloud");
    if (btnDbSyncCloud) {
      btnDbSyncCloud.onclick = async () => {
        const url = (document.getElementById("inputCloudUrl")?.value || "").trim();
        ui.cloud.cloudUrl = url;
        saveCloudConfig(ui.cloud);
        if (!url) {
          showToast("Masukkan URL endpoint cloud terlebih dahulu (mis. Google Apps Script).", "warning");
          return;
        }
        try {
          const resp = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: exportSnapshotJSON(ui.data),
          });
          if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
          ui.cloud.lastSyncAt = formatWaktuSekarang();
          ui.cloud.lastSyncStatus = "Tersinkronisasi ke Cloud";
          saveCloudConfig(ui.cloud);
          showToast("Snapshot berhasil dikirim ke endpoint Cloud!", "success");
          render();
        } catch (err) {
          ui.cloud.lastSyncStatus = `Gagal sync (${err.message})`;
          saveCloudConfig(ui.cloud);
          showToast(`Sync cloud gagal: ${err.message}`, "error", 4200);
          render();
        }
      };
    }

    const readSbInputs = () => {
      const url = (document.getElementById("inputSbUrl")?.value || "").trim();
      const anonKey = (document.getElementById("inputSbAnonKey")?.value || "").trim();
      return window.CBTSupabase.saveConfig({ url, anonKey });
    };
    const btnSbSave = document.getElementById("btnSbSave");
    if (btnSbSave && window.CBTSupabase) {
      btnSbSave.onclick = () => {
        readSbInputs();
        beginSupabaseAutoSync();
        showToast("Konfigurasi Supabase disimpan di browser", "success");
        render();
      };
    }
    const btnSbTest = document.getElementById("btnSbTest");
    if (btnSbTest && window.CBTSupabase) {
      btnSbTest.onclick = async () => {
        readSbInputs();
        try {
          const res = await window.CBTSupabase.testConnection();
          showToast(res.message, "success");
          ui.cloud.lastSyncStatus = "Supabase terhubung";
          saveCloudConfig(ui.cloud);
          beginSupabaseAutoSync();
          render();
        } catch (err) {
          showToast(`Koneksi Supabase gagal: ${err.message}`, "error", 4500);
        }
      };
    }
    const btnSbPush = document.getElementById("btnSbPush");
    if (btnSbPush && window.CBTSupabase) {
      btnSbPush.onclick = async () => {
        readSbInputs();
        try {
          const res = await window.CBTSupabase.pushAllState(ui.data);
          ui.cloud.lastSyncAt = formatWaktuSekarang();
          ui.cloud.lastSyncStatus = "Tersinkronisasi ke Supabase";
          saveCloudConfig(ui.cloud);
          logAction("Supabase", "Push Data", res.message);
          showToast(res.message, "success", 4200);
          render();
        } catch (err) {
          ui.cloud.lastSyncStatus = `Gagal Supabase (${err.message})`;
          saveCloudConfig(ui.cloud);
          showToast(`Gagal kirim ke Supabase: ${err.message}`, "error", 4500);
          render();
        }
      };
    }
    const btnSbPull = document.getElementById("btnSbPull");
    if (btnSbPull && window.CBTSupabase) {
      btnSbPull.onclick = async () => {
        readSbInputs();
        try {
          const res = await window.CBTSupabase.pullAllState();
          ui.data = ensureStateDefaults(res.data);
          persist({ sync: false });
          ui.cloud.lastSyncAt = formatWaktuSekarang();
          ui.cloud.lastSyncStatus = "Dimuat dari Supabase";
          saveCloudConfig(ui.cloud);
          logAction("Supabase", "Pull Data", "Data terbaru dimuat dari Supabase");
          showToast("Data terbaru berhasil dimuat dari Supabase!", "success");
          render();
        } catch (err) {
          showToast(`Gagal memuat dari Supabase: ${err.message}`, "error", 4500);
        }
      };
    }
    const btnDbReset = document.getElementById("btnDbResetSeed");
    if (btnDbReset) {
      btnDbReset.onclick = () => {
        openConfirmModal(
          "Reset Seluruh Data?",
          "Semua soal, ruang ujian, pembayaran, nilai, sesi, dan log pelanggaran akan dikembalikan ke data awal fiktif.",
          "Lanjutkan Reset",
          () => {
            openConfirmModal(
              "Konfirmasi Terakhir",
              "Tindakan ini tidak dapat dibatalkan kecuali Anda memiliki file backup JSON/PDF. Yakin reset sekarang?",
              "Ya, Reset Sekarang",
              () => {
                ui.data = resetToDefaultSeed();
                persist();
                ui.dosenSession = null;
                ui.adminSession = null;
                ui.pengawasSession = null;
                logAction("Sistem", "Reset Data", "Kembali ke data awal fiktif");
                broadcastRealtime("data_reset", {});
                showToast("Data berhasil direset ke contoh awal", "info");
                navigate("#login");
              },
              true
            );
          },
          true
        );
      };
    }

    /* ---- Mahasiswa Konfirmasi & Ujian ---- */
    const inputKonfNim = document.getElementById("inputKonfNim");
    const btnCekNimKonf = document.getElementById("btnCekNimKonf");
    if (btnCekNimKonf && inputKonfNim) {
      btnCekNimKonf.onclick = () => { ui.mhsNim = inputKonfNim.value.trim(); render(); };
      inputKonfNim.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); ui.mhsNim = inputKonfNim.value.trim(); render(); } };
    }
    document.querySelectorAll("[data-quick-nim]").forEach((b) => {
      b.onclick = () => { ui.mhsNim = b.dataset.quickNim; render(); };
    });

    const formKonf = document.getElementById("formKonfirmasiBayar");
    if (formKonf) {
      const inputBukti = document.getElementById("inputBuktiPembayaran");
      const labelNamaBukti = document.getElementById("labelNamaBukti");
      inputBukti.onchange = () => {
        const file = inputBukti.files?.[0];
        labelNamaBukti.textContent = file
          ? `${file.name} · ${(file.size / (1024 * 1024)).toFixed(2)} MB`
          : "Pilih gambar JPG, PNG, atau WebP (maksimal 5 MB).";
      };
      formKonf.onsubmit = async (e) => {
        e.preventDefault();
        const kode = document.getElementById("inputKodeBukti").value.trim();
        if (!kode) { showToast("Kode bukti pembayaran tidak boleh kosong.", "error"); return; }
        const file = inputBukti.files?.[0];
        if (!file) { showToast("Pilih foto bukti pembayaran terlebih dahulu.", "error"); return; }
        const peserta = cariDataBayar(ui.mhsNim, ui.data.pembayaran);
        if (!peserta) return;
        const submitButton = formKonf.querySelector('button[type="submit"]');
        if (submitButton) submitButton.disabled = true;
        try {
          const proofUrl = await window.CBTSupabase.uploadPaymentProof(ui.mhsNim, file);
          peserta.kode_bukti = kode;
          peserta.bukti_pembayaran = proofUrl;
          peserta.status = "MENUNGGU";
          peserta.waktu_konfirmasi = formatWaktuSekarang();
          persist();
          logAction(ui.mhsNim, "Konfirmasi Pembayaran", `Kode ${kode} -> MENUNGGU`);
          showToast("Bukti berhasil diunggah · Konfirmasi menunggu verifikasi admin", "success");
          render();
        } catch (err) {
          showToast(`Gagal mengunggah bukti pembayaran: ${err.message}`, "error", 5000);
        } finally {
          if (submitButton) submitButton.disabled = false;
        }
      };
    }

    document.querySelectorAll("[data-quick-exam-nim]").forEach((b) => {
      b.onclick = () => { ui.mhsNim = b.dataset.quickExamNim; render(); };
    });

    const formCekIzin = document.getElementById("formCekIzinUjian");
    if (formCekIzin) {
      formCekIzin.onsubmit = (e) => {
        e.preventDefault();
        const cekNim = validasiNim10Digit(document.getElementById("inputExamNim").value);
        if (!cekNim.valid) { showToast(cekNim.message, "error"); return; }
        ui.mhsNim = cekNim.nim;
        const [boleh, pesan] = cekIzinUjian(cekNim.nim, ui.data.pembayaran);
        if (!boleh) {
          showToast(pesan, "error");
          render();
          return;
        }
        ui.exam = {
          ...ui.exam,
          step: "token",
          nim: cekNim.nim,
          peserta: cariDataBayar(cekNim.nim, ui.data.pembayaran),
          tokenAttempts: 0,
          tokenLocked: false,
        };
        showToast(pesan, "success");
        render();
      };
    }

    const btnResetGate = document.getElementById("btnResetExamGate");
    if (btnResetGate) {
      btnResetGate.onclick = () => {
        stopExamTimer();
        ui.exam.step = "nim";
        ui.exam.tokenAttempts = 0;
        ui.exam.tokenLocked = false;
        render();
      };
    }

    const btnScanQr = document.getElementById("btnScanQr");
    if (btnScanQr) {
      btnScanQr.onclick = () => {
        openQrScannerModal((code) => {
          ui.exam.tokenPrefill = code;
          const inp = document.getElementById("inputTokenUjian");
          if (inp) inp.value = code;
          showToast(`Kode Ruang terbaca: ${code}`, "success");
        });
      };
    }

    const btnEnterFullscreen = document.getElementById("btnEnterFullscreen");
    if (btnEnterFullscreen) {
      btnEnterFullscreen.onclick = () => requestExamFullscreen();
    }

    const formToken = document.getElementById("formTokenUjian");
    if (formToken) {
      formToken.onsubmit = (e) => {
        e.preventDefault();
        const ex = ui.exam;
        const token = document.getElementById("inputTokenUjian").value.trim().toUpperCase();
        const rawUjian = ui.data.ujian.find((u) => u.token === token);

        if (!rawUjian) {
          ex.tokenAttempts += 1;
          if (ex.tokenAttempts >= 3) ex.tokenLocked = true;
          showToast(`Kode Ruang tidak ditemukan (Sisa ${3 - ex.tokenAttempts}x)`, "error");
          render();
          return;
        }
        const ujian = normalisasiRuangUjian(rawUjian);
        if (String(ujian.status).toUpperCase() !== "AKTIF") {
          ex.tokenAttempts += 1;
          if (ex.tokenAttempts >= 3) ex.tokenLocked = true;
          showToast("Kode Ruang ditolak: ujian berstatus NONAKTIF", "error");
          render();
          return;
        }
        if (ui.data.rekap_nilai.some((r) => r.token === token && r.nim === ex.nim)) {
          showToast("Anda sudah pernah mengerjakan ujian dengan kode ruang ini.", "warning");
          return;
        }
        const rawSoal = soalMilikDosen(ui.data.bank_soal, ujian.id_dosen);
        if (rawSoal.length === 0) {
          showToast("Dosen pemilik ruang ujian belum memiliki soal.", "warning");
          return;
        }

        const draft = loadExamDraft(ex.nim, token);
        const shuffleInfo = draft?.soalOrder && draft?.optionOrderMap
          ? { soalOrder: draft.soalOrder, optionOrderMap: draft.optionOrderMap }
          : buatUrutanSoalDanOpsi(
              rawSoal,
              `${ex.nim}:${token}`,
              ujian.acak_soal === "1",
              ujian.acak_opsi === "1"
            );

        const soalById = new Map(rawSoal.map((s) => [Number(s.id_soal), s]));
        const orderedSoal = shuffleInfo.soalOrder
          .map((id) => soalById.get(Number(id)))
          .filter(Boolean);
        rawSoal.forEach((s) => {
          if (!orderedSoal.some((o) => Number(o.id_soal) === Number(s.id_soal))) orderedSoal.push(s);
        });

        ex.ujian = ujian;
        ex.soalList = orderedSoal;
        ex.optionOrderMap = shuffleInfo.optionOrderMap;
        ex.currentIndex = 0;
        ex.pgAnswers = draft?.pgAnswers || {};
        ex.esaiAnswers = draft?.esaiAnswers || {};
        ex.flagged = draft?.flagged || {};
        ex.secondsLeft = draft?.secondsLeft ?? ujian.durasi_menit * 60;
        ex.violations = Number(draft?.violations) || 0;
        ex.maxViolations = ujian.max_pelanggaran;
        ex.startedAt = draft?.startedAt || formatWaktuSekarang();
        ex.lastSavedAt = draft?.lastSavedAt || "";
        ex.isSubmitting = false;
        ex.lastViolationAt = 0;
        ex.lastHiddenAt = 0;
        ex.tokenPrefill = "";
        ex.step = "running";

        startExamTimer();
        autosaveDraft();
        pushExamSessionHeartbeat("MENGERJAKAN");
        requestExamFullscreen();

        // Bila draft menandai peserta sempat me-refresh / menutup halaman saat ujian
        if (draft?.pendingReloadViolation) {
          recordViolation("Menutup / me-refresh halaman ujian");
        } else {
          showToast(draft ? "Draft jawaban & urutan soal dipulihkan" : `Ujian ${ujian.nama_ujian} dimulai`, "info");
        }
        logAction(ex.nim, "Mulai Ujian", `Kode ${token}`);
        render();
      };
    }

    /* ---- Sesi Ujian ---- */
    document.querySelectorAll("[data-jump-q]").forEach((b) => {
      b.onclick = () => { ui.exam.currentIndex = Number(b.dataset.jumpQ); render(); };
    });

    document.querySelectorAll("[data-choose-pg]").forEach((el) => {
      el.onclick = () => {
        const s = ui.exam.soalList[ui.exam.currentIndex];
        ui.exam.pgAnswers[s.id_soal] = el.dataset.choosePg;
        autosaveDraft();
        render();
      };
    });

    const inputEssayAns = document.getElementById("inputEssayAnswer");
    if (inputEssayAns) {
      inputEssayAns.oninput = (e) => {
        const s = ui.exam.soalList[ui.exam.currentIndex];
        ui.exam.esaiAnswers[s.id_soal] = e.target.value;
        const cnt = document.getElementById("essayCharCount");
        if (cnt) cnt.textContent = `${e.target.value.length} karakter`;
        autosaveDraft();
      };
    }

    const btnFlag = document.getElementById("btnToggleFlag");
    if (btnFlag) {
      btnFlag.onclick = () => {
        const s = ui.exam.soalList[ui.exam.currentIndex];
        ui.exam.flagged[s.id_soal] = !ui.exam.flagged[s.id_soal];
        autosaveDraft();
        render();
      };
    }

    const btnPrevQ = document.getElementById("btnPrevQ");
    if (btnPrevQ) btnPrevQ.onclick = () => { ui.exam.currentIndex = Math.max(0, ui.exam.currentIndex - 1); render(); };
    const btnNextQ = document.getElementById("btnNextQ");
    if (btnNextQ) btnNextQ.onclick = () => { ui.exam.currentIndex = Math.min(ui.exam.soalList.length - 1, ui.exam.currentIndex + 1); render(); };

    const btnLeaveExam = document.getElementById("btnLeaveExam");
    if (btnLeaveExam) {
      btnLeaveExam.onclick = () => {
        openConfirmModal(
          "Keluar dari Sesi Ujian?",
          "Jawaban sementara tersimpan otomatis di draft, namun ujian belum dikumpulkan.",
          "Ya, Keluar",
          () => {
            stopExamTimer();
            exitExamFullscreen();
            ui.exam.step = "nim";
            render();
          },
          true
        );
      };
    }

    const btnSubmitExam = document.getElementById("btnSubmitExam");
    if (btnSubmitExam) {
      btnSubmitExam.onclick = () => {
        const ex = ui.exam;
        const missingIdx = ex.soalList.findIndex((s) =>
          s.jenis === "PG" ? !ex.pgAnswers[s.id_soal] : !(ex.esaiAnswers[s.id_soal] || "").trim()
        );
        if (missingIdx !== -1) {
          ex.currentIndex = missingIdx;
          showToast(`Soal #${missingIdx + 1} belum dijawab / esai tidak boleh kosong`, "warning");
          render();
          return;
        }
        const flaggedCount = Object.values(ex.flagged).filter(Boolean).length;
        openConfirmModal(
          "Kumpulkan Ujian?",
          `Terjawab: ${ex.soalList.length}/${ex.soalList.length} soal. Ditandai ragu: ${flaggedCount}. Jawaban tidak dapat diubah setelah dikumpulkan.`,
          "Kumpulkan Sekarang",
          () => finalizeExamSubmission()
        );
      };
    }

    /* ---- Lihat Nilai ---- */
    const inputNilaiNim = document.getElementById("inputNilaiNim");
    const btnCariNilai = document.getElementById("btnCariNilai");
    if (btnCariNilai && inputNilaiNim) {
      btnCariNilai.onclick = () => { ui.mhsNim = inputNilaiNim.value.trim(); render(); };
      inputNilaiNim.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); ui.mhsNim = inputNilaiNim.value.trim(); render(); } };
    }
    document.querySelectorAll("[data-quick-nilai-nim]").forEach((b) => {
      b.onclick = () => { ui.mhsNim = b.dataset.quickNilaiNim; render(); };
    });

    /* ---- Log & Uji K2 ---- */
    const btnBackRoleHome = document.getElementById("btnBackRoleHome");
    if (btnBackRoleHome) {
      btnBackRoleHome.onclick = () => navigate(getActiveRoleHome());
    }

    const btnRunAutoTests = document.getElementById("btnRunAutoTests");
    if (btnRunAutoTests) {
      btnRunAutoTests.onclick = () => {
        const res = runAutomatedScenarioChecks();
        Object.entries(res).forEach(([id, val]) => {
          ui.testChecklist[id] = val;
        });
        saveTestChecklist(ui.testChecklist);
        showToast(`${Object.keys(res).length} skenario logika diverifikasi otomatis!`, "success");
        render();
      };
    }

    document.querySelectorAll(".test-actual-input").forEach((inp) => {
      inp.oninput = (e) => {
        const id = inp.dataset.testId;
        ui.testChecklist[id] = { ...(ui.testChecklist[id] || {}), actual: e.target.value };
        saveTestChecklist(ui.testChecklist);
      };
    });
    document.querySelectorAll(".test-pass-check").forEach((chk) => {
      chk.onchange = (e) => {
        const id = chk.dataset.testId;
        ui.testChecklist[id] = { ...(ui.testChecklist[id] || {}), passed: e.target.checked };
        saveTestChecklist(ui.testChecklist);
        render();
      };
    });

    const btnExportTestPdf = document.getElementById("btnExportTestPdf");
    if (btnExportTestPdf) {
      btnExportTestPdf.onclick = () => {
        const rows = SCENARIOS_K2.map((s) => ({
          no: s.id,
          fitur: s.fitur,
          skenario: s.skenario,
          hasil_diharapkan: s.expected,
          hasil_aktual: ui.testChecklist[s.id]?.actual || "",
          status: ui.testChecklist[s.id]?.passed ? "LOLOS" : "BELUM",
        }));
        window.CBTPDF.exportTableToPDF({
          filename: "laporan_uji_K2.pdf",
          title: "Laporan Uji Skenario K2",
          subtitle: `${rows.length} skenario pengujian CBT-AI`,
          tableName: null,
          headers: ["no", "fitur", "skenario", "hasil_diharapkan", "hasil_aktual", "status"],
          rows,
        });
        showToast("laporan_uji_K2.pdf diunduh", "success");
      };
    }
  }

  function requestExamFullscreen() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => {});
      }
    } catch {
      // Abaikan bila perangkat tidak mendukung
    }
  }

  function exitExamFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch {
      // Abaikan
    }
  }

  function pushExamSessionHeartbeat(statusOverride = null) {
    const ex = ui.exam;
    if (!ex.nim || !ex.ujian || !ex.peserta) return;
    const total = ex.soalList.length;
    const terjawab = ex.soalList.filter((s) =>
      s.jenis === "PG" ? Boolean(ex.pgAnswers[s.id_soal]) : Boolean((ex.esaiAnswers[s.id_soal] || "").trim())
    ).length;
    const status = statusOverride || (ex.step === "running" ? "MENGERJAKAN" : "SELESAI");
    const rec = {
      token: ex.ujian.token,
      nim: ex.nim,
      nama: ex.peserta.nama,
      status,
      terjawab: String(terjawab),
      total_soal: String(total),
      sisa_detik: String(ex.secondsLeft),
      pelanggaran: String(ex.violations || 0),
      max_pelanggaran: String(ex.maxViolations || 3),
      waktu_mulai: ex.startedAt || formatWaktuSekarang(),
      waktu_update: formatWaktuSekarang(),
    };
    if (!Array.isArray(ui.data.sesi_ujian)) ui.data.sesi_ujian = [];
    const idx = ui.data.sesi_ujian.findIndex((s) => s.token === rec.token && s.nim === rec.nim);
    if (idx >= 0) ui.data.sesi_ujian[idx] = rec;
    else ui.data.sesi_ujian.unshift(rec);
    persist({ sync: false });
    broadcastRealtime("session_update", rec);
    if (window.CBTSupabase && window.CBTSupabase.isConfigured()) {
      window.CBTSupabase.pushProctorSession(rec).catch(() => {});
    }
    if (isHttpOrigin()) {
      fetch("/api/proctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ session: rec }),
      }).catch(() => {});
    }
  }

  /**
   * Mencatat pelanggaran dengan deduplikasi sehingga 1 kejadian tidak terhitung dua kali.
   */
  function recordViolation(jenis) {
    const ex = ui.exam;
    if (ex.step !== "running" || ex.isSubmitting || !ex.ujian || !ex.peserta) return;
    const now = Date.now();
    // Deduplikasi: abaikan event susulan dalam jendela 1800ms
    if (now - (ex.lastViolationAt || 0) < 1800) return;
    ex.lastViolationAt = now;

    const evalRes = evaluasiPelanggaran(ex.violations, ex.maxViolations);
    ex.violations = evalRes.nextCount;
    const waktu = formatWaktuSekarang();
    const tindakan = evalRes.shouldAutoSubmit ? "AUTO-SUBMIT" : "PERINGATAN";

    const logEntry = {
      id_log: `V-${now}`,
      waktu,
      token: ex.ujian.token,
      nim: ex.nim,
      nama: ex.peserta.nama,
      jenis,
      pelanggaran_ke: String(evalRes.nextCount),
      batas: String(evalRes.batas),
      tindakan,
    };

    if (!Array.isArray(ui.data.log_pelanggaran)) ui.data.log_pelanggaran = [];
    ui.data.log_pelanggaran.unshift(logEntry);
    autosaveDraft();
    persist({ sync: false });
    pushExamSessionHeartbeat(evalRes.shouldAutoSubmit ? "AUTO-SUBMIT" : "MENGERJAKAN");
    broadcastRealtime("violation", logEntry);
    if (window.CBTSupabase && window.CBTSupabase.isConfigured()) {
      window.CBTSupabase.pushViolation(logEntry).catch(() => {});
    }
    if (isHttpOrigin()) {
      fetch("/api/proctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ violation: logEntry }),
      }).catch(() => {});
    }
    logAction(ex.nim, "Pelanggaran Ujian", `${jenis} (${evalRes.nextCount}/${evalRes.batas})`);

    if (evalRes.shouldAutoSubmit) {
      showToast(`Pelanggaran ke-${evalRes.nextCount}/${evalRes.batas}! Jawaban dikumpulkan otomatis.`, "error", 5000);
      finalizeExamSubmission(false, true);
      return;
    }

    showToast(`Pelanggaran ${evalRes.nextCount}/${evalRes.batas}: ${jenis}`, "warning", 4200);
    render();
    openConfirmModal(
      `⚠️ Peringatan Pelanggaran (${evalRes.nextCount}/${evalRes.batas})`,
      `Terdeteksi: ${jenis}. Mohon tetap berada di halaman ujian dan mode layar penuh. Pada pelanggaran ke-${evalRes.batas}, jawaban akan dikumpulkan otomatis.`,
      "Saya Mengerti",
      () => requestExamFullscreen(),
      true
    );
  }

  function bindExamSecurityMonitors() {
    if (examMonitorsBound) return;
    examMonitorsBound = true;

    document.addEventListener("visibilitychange", () => {
      if (ui.exam.step !== "running" || ui.exam.isSubmitting) return;
      if (document.hidden) {
        ui.exam.lastHiddenAt = Date.now();
        recordViolation("Pindah tab / meminimalkan browser");
      }
    });

    window.addEventListener("blur", () => {
      if (ui.exam.step !== "running" || ui.exam.isSubmitting) return;
      // Jangan dobel hitung bila visibilitychange baru saja memicu
      if (Date.now() - (ui.exam.lastHiddenAt || 0) < 1200) return;
      setTimeout(() => {
        if (ui.exam.step !== "running" || ui.exam.isSubmitting) return;
        if (document.hidden) return; // sudah ditangani visibilitychange
        recordViolation("Pindah aplikasi / jendela lain");
      }, 180);
    });

    document.addEventListener("fullscreenchange", () => {
      if (ui.exam.step !== "running" || ui.exam.isSubmitting) return;
      if (!document.fullscreenElement) {
        recordViolation("Keluar dari mode layar penuh");
      }
    });

    const handleUnload = () => {
      const ex = ui.exam;
      if (ex.step === "running" && !ex.isSubmitting && ex.nim && ex.ujian) {
        saveExamDraft(ex.nim, ex.ujian.token, {
          pgAnswers: ex.pgAnswers,
          esaiAnswers: ex.esaiAnswers,
          flagged: ex.flagged,
          secondsLeft: ex.secondsLeft,
          soalOrder: ex.soalList.map((s) => s.id_soal),
          optionOrderMap: ex.optionOrderMap,
          violations: ex.violations,
          startedAt: ex.startedAt,
          lastSavedAt: formatWaktuSekarang(),
          pendingReloadViolation: true,
        });
      }
    };
    window.addEventListener("beforeunload", handleUnload);
    window.addEventListener("pagehide", handleUnload);
  }

  async function pullProctorFromServer() {
    if (window.CBTSupabase && window.CBTSupabase.isConfigured()) {
      try {
        const sb = await window.CBTSupabase.pullProctorData();
        if (sb) {
          ui.data.sesi_ujian = sb.sesi_ujian;
          ui.data.log_pelanggaran = sb.log_pelanggaran;
          persist({ sync: false });
          return;
        }
      } catch {
        // Fallback ke server lokal bila Supabase sedang tidak dapat dijangkau
      }
    }
    if (!isHttpOrigin()) return;
    try {
      const resp = await fetch("/api/proctor");
      if (!resp.ok) return;
      const data = await resp.json();
      if (data.ok) {
        if (Array.isArray(data.sesi_ujian)) ui.data.sesi_ujian = data.sesi_ujian;
        if (Array.isArray(data.log_pelanggaran)) ui.data.log_pelanggaran = data.log_pelanggaran;
        persist({ sync: false });
      }
    } catch {
      // Abaikan bila server lokal tidak sedang berjalan
    }
  }

  function autosaveDraft() {
    const ex = ui.exam;
    if (!ex.nim || !ex.ujian) return;
    ex.lastSavedAt = formatWaktuSekarang().slice(11);
    saveExamDraft(ex.nim, ex.ujian.token, {
      pgAnswers: ex.pgAnswers,
      esaiAnswers: ex.esaiAnswers,
      flagged: ex.flagged,
      secondsLeft: ex.secondsLeft,
      soalOrder: ex.soalList.map((s) => s.id_soal),
      optionOrderMap: ex.optionOrderMap,
      violations: ex.violations,
      startedAt: ex.startedAt,
      lastSavedAt: ex.lastSavedAt,
      pendingReloadViolation: false,
    });
  }

  function stopExamTimer() {
    if (ui.exam.timerId) {
      clearInterval(ui.exam.timerId);
      ui.exam.timerId = null;
    }
  }

  function startExamTimer() {
    stopExamTimer();
    ui.exam.timerId = setInterval(() => {
      if (ui.exam.step !== "running") {
        stopExamTimer();
        return;
      }
      ui.exam.secondsLeft = Math.max(0, ui.exam.secondsLeft - 1);
      const badge = document.getElementById("examTimerBadge");
      if (badge) badge.textContent = `⏱ ${formatTimer(ui.exam.secondsLeft)}`;
      if (ui.exam.secondsLeft % 5 === 0) {
        autosaveDraft();
        pushExamSessionHeartbeat("MENGERJAKAN");
      }
      if (ui.exam.secondsLeft === 0) {
        stopExamTimer();
        showToast("Waktu habis! Jawaban dikumpulkan otomatis.", "warning");
        finalizeExamSubmission(true, false);
      }
    }, 1000);
  }

  function finalizeExamSubmission(autoExpired = false, autoViolation = false) {
    const ex = ui.exam;
    if (ex.isSubmitting) return;
    ex.isSubmitting = true;
    stopExamTimer();
    exitExamFullscreen();

    const soalPg = ex.soalList.filter((s) => s.jenis === "PG");
    const soalEsai = ex.soalList.filter((s) => s.jenis === "ESAI");
    const totalBobot = ex.soalList.reduce((acc, s) => acc + Number(s.bobot), 0);
    const poinPg = hitungPoinPg(soalPg, ex.pgAnswers);
    const waktu = formatWaktuSekarang();

    // Catat detail jawaban PG untuk analisis butir soal paling sering salah
    if (!Array.isArray(ui.data.detail_jawaban_pg)) ui.data.detail_jawaban_pg = [];
    for (const s of soalPg) {
      const jwb = String(ex.pgAnswers[s.id_soal] || "").trim().toUpperCase();
      const knc = String(s.kunci || "").trim().toUpperCase();
      ui.data.detail_jawaban_pg.push({
        token: ex.ujian.token,
        nim: ex.nim,
        id_soal: String(s.id_soal),
        jawaban: jwb,
        kunci: knc,
        benar: jwb && jwb === knc ? "1" : "0",
      });
    }

    let newRekap;
    if (soalEsai.length > 0) {
      for (const s of soalEsai) {
        const suffix = autoViolation ? "(Kosong — dikumpulkan otomatis: pelanggaran)" : autoExpired ? "(Kosong — waktu habis)" : "";
        const teks = (ex.esaiAnswers[s.id_soal] || "").trim() || suffix;
        ui.data.jawaban_esai.push({
          token: ex.ujian.token,
          nim: ex.nim,
          id_soal: s.id_soal,
          jawaban: teks,
          skor: "",
          catatan: "",
        });
      }
      newRekap = {
        token: ex.ujian.token,
        nim: ex.nim,
        nama: ex.peserta.nama,
        poin_pg: String(poinPg),
        poin_esai: "",
        total_bobot: String(totalBobot),
        nilai_akhir: "",
        predikat: "",
        status_nilai: "MENUNGGU KOREKSI",
        waktu_selesai: waktu,
      };
    } else {
      const nilaiAkhir = hitungNilaiAkhir(poinPg, 0, totalBobot);
      const predikat = tentukanPredikat(nilaiAkhir);
      newRekap = {
        token: ex.ujian.token,
        nim: ex.nim,
        nama: ex.peserta.nama,
        poin_pg: String(poinPg),
        poin_esai: "0",
        total_bobot: String(totalBobot),
        nilai_akhir: nilaiAkhir.toFixed(2),
        predikat,
        status_nilai: "FINAL",
        waktu_selesai: waktu,
      };
      if (!autoViolation) launchConfetti();
    }

    ui.data.rekap_nilai.push(newRekap);
    pushExamSessionHeartbeat(autoViolation ? "AUTO-SUBMIT (PELANGGARAN)" : autoExpired ? "AUTO-SUBMIT (WAKTU)" : "SELESAI");
    persist();
    clearExamDraft(ex.nim, ex.ujian.token);
    logAction(
      ex.nim,
      autoViolation ? "Auto-Submit Pelanggaran" : autoExpired ? "Auto-Submit Waktu" : "Selesai Ujian",
      `Token ${ex.ujian.token} -> ${newRekap.status_nilai}`
    );
    ex.lastResult = newRekap;
    ex.step = "result";
    ex.isSubmitting = false;
    showToast(
      autoViolation
        ? "Ujian dikumpulkan otomatis karena batas pelanggaran tercapai"
        : newRekap.status_nilai === "FINAL"
          ? `Nilai akhir ${newRekap.nilai_akhir} (${newRekap.predikat})`
          : "Tersimpan · Menunggu koreksi esai dosen",
      autoViolation ? "error" : "success"
    );
    render();
  }

  function startLockTicker() {
    clearInterval(lockCountdownTimer);
    lockCountdownTimer = setInterval(() => {
      const el = document.getElementById("lockTimerText");
      const target =
        ui.loginRole === "dosen"
          ? ui.dosenLockUntil
          : ui.loginRole === "admin"
            ? ui.adminLockUntil
            : ui.pengawasLockUntil;
      const rem = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      if (el) el.textContent = String(rem);
      if (rem <= 0) {
        clearInterval(lockCountdownTimer);
        if (ui.loginRole === "dosen") ui.dosenLockUntil = 0;
        if (ui.loginRole === "admin") ui.adminLockUntil = 0;
        if (ui.loginRole === "pengawas") ui.pengawasLockUntil = 0;
        render();
      }
    }, 1000);
  }

  /* ========================================================================
     MAIN RENDER & INIT
     ======================================================================== */

  function render() {
    updateChrome();
    const main = document.getElementById("appMain");
    if (ui.route === "#beranda" && hasAnySession()) main.innerHTML = renderBeranda();
    else if (ui.route === "#database" && hasStaffSession()) main.innerHTML = renderDatabaseCloud();
    else if (ui.route.startsWith("#dosen/") && ui.dosenSession) main.innerHTML = renderDosenRoute();
    else if (ui.route.startsWith("#admin/") && ui.adminSession) main.innerHTML = renderAdminRoute();
    else if (ui.route.startsWith("#pengawas/") && ui.pengawasSession) main.innerHTML = renderPengawasRoute();
    else if (ui.route.startsWith("#mhs/") && ui.mhsNim) main.innerHTML = renderMahasiswaRoute();
    else main.innerHTML = renderPortalLogin();

    bindEvents();
    requestAnimationFrame(() => {
      updateSegmentedIndicator();
      animateCountUps();
    });
  }

  function init() {
    document.documentElement.setAttribute("data-theme", "light");
    localStorage.removeItem("cbt_pastel_theme");

    ui.data = loadAppState();
    ui.logs = loadActivityLog();
    ui.testChecklist = loadTestChecklist();
    ui.cloud = loadCloudConfig();

    document.getElementById("btnHomeBrand").onclick = () => navigate(getActiveRoleHome());
    const btnToggleFrame = document.getElementById("btnToggleFrame");
    if (btnToggleFrame) {
      btnToggleFrame.onclick = () => {
        ui.iphoneFrame = !ui.iphoneFrame;
        document.body.classList.toggle("iphone-frame", ui.iphoneFrame);
        showToast(ui.iphoneFrame ? "Mode Bingkai iPhone Aktif" : "Mode Layar Penuh Aktif", "info", 2000);
        setTimeout(updateSegmentedIndicator, 300);
      };
    }
    bindExamSecurityMonitors();

    // Sinkronisasi real-time antar tab browser (BroadcastChannel + storage event)
    if (realtimeChannel) {
      realtimeChannel.onmessage = () => {
        if (ui.route.startsWith("#pengawas/") || ui.route.startsWith("#admin/")) {
          ui.data = loadAppState();
          render();
        }
      };
    }
    window.addEventListener("storage", (e) => {
      if (e.key === STORAGE_KEY) {
        ui.data = loadAppState();
        if (ui.route.startsWith("#pengawas/") || ui.route.startsWith("#admin/")) {
          render();
        }
      }
    });

    // Polling ringan saat memantau sebagai Pengawas via Supabase / server lokal Python
    clearInterval(proctorPollTimer);
    proctorPollTimer = setInterval(() => {
      if (
        ui.route.startsWith("#pengawas/") &&
        ui.pengawasSession &&
        ((window.CBTSupabase && window.CBTSupabase.isConfigured()) || isHttpOrigin())
      ) {
        pullProctorFromServer().then(() => render());
      }
    }, 4000);

    beginSupabaseAutoSync();

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { stopQrScanner(); closeModal(); }
    });
    window.addEventListener("hashchange", handleRouteChange);
    window.addEventListener("resize", updateSegmentedIndicator);

    if (!window.location.hash) {
      window.history.replaceState(null, "", "#login");
    }
    handleRouteChange();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
