/**
 * Modul PDF Murni CBT-AI (Zero-Dependency, 100% Offline)
 * - Ekspor tabel / laporan / bank soal / database lengkap langsung menjadi berkas .pdf valid (PDF 1.4).
 * - Menyisipkan metadata terstruktur (%CBT_PDF_DATA) agar impor ulang PDF hasil ekspor 100% akurat.
 * - Mendukung pembacaan teks PDF eksternal (termasuk FlateDecode via DecompressionStream) untuk impor soal/tabel.
 */
(function (global) {
  const EMBED_MARKER = "%CBT_PDF_DATA:";

  /**
   * Mengonversi string Unicode menjadi karakter aman WinAnsi/ASCII untuk font Type1 PDF.
   */
  function pdfSafeText(input) {
    return String(input ?? "")
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2013\u2014]/g, "-")
      .replace(/\u2026/g, "...")
      .replace(/\u2022/g, "*")
      .replace(/\u00D7/g, "x")
      .replace(/\u2713|\u2714/g, "v")
      .replace(/\u2715|\u2716/g, "x")
      .replace(/\u00A0/g, " ")
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, "");
  }

  /**
   * Escape string literal di dalam stream konten PDF (...).
   */
  function pdfEscapeLiteral(str) {
    return String(str)
      .replace(/\\/g, "\\\\")
      .replace(/\(/g, "\\(")
      .replace(/\)/g, "\\)");
  }

  /**
   * Estimasi lebar teks Helvetica (pt) agar pembungkusan baris rapi.
   */
  function estimateTextWidth(text, fontSize, isBold = false) {
    const scale = isBold ? 0.56 : 0.52;
    let w = 0;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === "i" || ch === "l" || ch === "I" || ch === "." || ch === "," || ch === ":" || ch === " ") {
        w += fontSize * 0.28;
      } else if (ch === "W" || ch === "M" || ch === "m" || ch === "w") {
        w += fontSize * (isBold ? 0.85 : 0.78);
      } else if (ch >= "A" && ch <= "Z") {
        w += fontSize * (isBold ? 0.68 : 0.64);
      } else {
        w += fontSize * scale;
      }
    }
    return w;
  }

  /**
   * Membungkus teks menjadi beberapa baris sesuai lebar maksimum (pt).
   */
  function wrapText(text, maxWidth, fontSize, isBold = false) {
    const safe = pdfSafeText(text);
    const paragraphs = safe.split("\n");
    const lines = [];

    for (const para of paragraphs) {
      const trimmed = para.trim();
      if (!trimmed) {
        lines.push("");
        continue;
      }
      const words = trimmed.split(/\s+/);
      let current = "";
      for (const word of words) {
        const candidate = current ? `${current} ${word}` : word;
        if (estimateTextWidth(candidate, fontSize, isBold) <= maxWidth) {
          current = candidate;
        } else {
          if (current) lines.push(current);
          // Potong kata yang terlalu panjang sendiri
          if (estimateTextWidth(word, fontSize, isBold) > maxWidth) {
            let chunk = "";
            for (const ch of word) {
              if (estimateTextWidth(chunk + ch, fontSize, isBold) <= maxWidth) {
                chunk += ch;
              } else {
                if (chunk) lines.push(chunk);
                chunk = ch;
              }
            }
            current = chunk;
          } else {
            current = word;
          }
        }
      }
      if (current) lines.push(current);
    }
    return lines.length ? lines : [""];
  }

  /**
   * Base64 encode/decode UTF-8 aman untuk teks Indonesia dan emoji.
   */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder("utf-8").decode(bytes);
  }

  function formatTimestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  /**
   * Menghitung lebar kolom proporsional sesuai isi data.
   */
  function computeColWidths(headers, rows, totalWidth) {
    const weights = headers.map((h) => {
      let maxLen = String(h).length;
      const sample = rows.slice(0, 30);
      for (const r of sample) {
        const val = String(r[h] ?? "");
        const len = Math.min(48, Math.max(val.length, 3));
        if (len > maxLen) maxLen = len;
      }
      return Math.max(5, Math.min(42, maxLen));
    });
    const sum = weights.reduce((a, b) => a + b, 0) || 1;
    const minCol = Math.min(46, totalWidth / Math.max(1, headers.length) * 0.65);
    const raw = weights.map((w) => Math.max(minCol, (w / sum) * totalWidth));
    const rawSum = raw.reduce((a, b) => a + b, 0) || 1;
    return raw.map((w) => (w / rawSum) * totalWidth);
  }

  /**
   * Menyusun satu atau lebih section tabel menjadi byte PDF 1.4 lengkap.
   * @param {Object} opts
   * @param {string} opts.docTitle
   * @param {string} [opts.docSubtitle]
   * @param {Array<{title: string, subtitle?: string, headers: string[], rows: Array<Object>}>} opts.sections
   * @param {Object} [opts.embedPayload] - Data JSON terstruktur untuk impor ulang 100% akurat
   * @returns {Uint8Array}
   */
  function buildPDFBytes({ docTitle, docSubtitle = "", sections = [], embedPayload = null }) {
    const maxCols = sections.reduce((m, s) => Math.max(m, (s.headers || []).length), 1);
    const isLandscape = maxCols > 5;
    const pageW = isLandscape ? 841.89 : 595.28;
    const pageH = isLandscape ? 595.28 : 841.89;
    const marginX = 36;
    const marginTop = 36;
    const marginBottom = 42;
    const contentW = pageW - marginX * 2;
    const fontSize = isLandscape ? 7.5 : 8.5;
    const headerFontSize = isLandscape ? 7.5 : 8.5;
    const lineH = fontSize * 1.38;
    const cellPadX = 5;
    const cellPadY = 4;

    // Warna tema Monochromatic Sage Green (RGB 0..1)
    const C_EVERGREEN = "0.204 0.298 0.239"; // #344C3D
    const C_SAGE_HINT = "0.855 0.898 0.847"; // #DAE5D8
    const C_MINT = "0.749 0.812 0.733";      // #BFCFBB
    const C_ROW_ALT = "0.965 0.976 0.961";   // #F6F9F5
    const C_TEXT = "0.122 0.165 0.137";      // #1F2A23
    const C_MUTED = "0.310 0.373 0.322";     // #4F5F52
    const C_WHITE = "1 1 1";

    const pages = [];
    let cmds = [];
    let y = pageH - marginTop;

    const pushPage = () => {
      pages.push(cmds);
      cmds = [];
      y = pageH - marginTop;
    };

    const drawRect = (x, rectY, w, h, fillColor, strokeColor = null, lineW = 0.5) => {
      cmds.push("q");
      if (fillColor) cmds.push(`${fillColor} rg`);
      if (strokeColor) {
        cmds.push(`${strokeColor} RG`);
        cmds.push(`${lineW.toFixed(2)} w`);
      }
      cmds.push(`${x.toFixed(2)} ${rectY.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re`);
      if (fillColor && strokeColor) cmds.push("B");
      else if (fillColor) cmds.push("f");
      else if (strokeColor) cmds.push("S");
      cmds.push("Q");
    };

    const drawText = (text, x, textY, size, isBold = false, color = C_TEXT) => {
      const safe = pdfEscapeLiteral(pdfSafeText(text).replace(/\n/g, " "));
      cmds.push("BT");
      cmds.push(`${color} rg`);
      cmds.push(`${isBold ? "/F2" : "/F1"} ${size.toFixed(2)} Tf`);
      cmds.push(`1 0 0 1 ${x.toFixed(2)} ${textY.toFixed(2)} Tm`);
      cmds.push(`(${safe}) Tj`);
      cmds.push("ET");
    };

    const drawBanner = (title, subtitle) => {
      const bannerH = subtitle ? 48 : 34;
      drawRect(marginX, y - bannerH, contentW, bannerH, C_EVERGREEN, null);
      drawText(title, marginX + 12, y - 20, 14, true, C_WHITE);
      if (subtitle) {
        drawText(subtitle, marginX + 12, y - 36, 8.5, false, C_SAGE_HINT);
      }
      y -= bannerH + 14;
    };

    const drawSectionHeader = (title, subtitle) => {
      if (y < marginBottom + 70) pushPage();
      drawText(title, marginX, y - 10, 11, true, C_EVERGREEN);
      if (subtitle) {
        drawText(subtitle, marginX, y - 22, 8, false, C_MUTED);
        y -= 30;
      } else {
        y -= 18;
      }
      cmds.push(`q ${C_MINT} RG 1 w ${marginX} ${(y + 3).toFixed(2)} m ${(marginX + contentW).toFixed(2)} ${(y + 3).toFixed(2)} l S Q`);
      y -= 6;
    };

    const drawTableHeader = (headers, colWidths) => {
      const headerWrapped = headers.map((h, i) =>
        wrapText(h, colWidths[i] - cellPadX * 2, headerFontSize, true)
      );
      const maxLines = Math.max(1, ...headerWrapped.map((l) => l.length));
      const rowH = maxLines * (headerFontSize * 1.32) + cellPadY * 2;
      drawRect(marginX, y - rowH, contentW, rowH, C_SAGE_HINT, C_MINT, 0.6);
      let cx = marginX;
      headers.forEach((_, i) => {
        if (i > 0) {
          cmds.push(`q ${C_MINT} RG 0.4 w ${cx.toFixed(2)} ${y.toFixed(2)} m ${cx.toFixed(2)} ${(y - rowH).toFixed(2)} l S Q`);
        }
        const lines = headerWrapped[i];
        lines.forEach((line, li) => {
          const ty = y - cellPadY - headerFontSize - li * (headerFontSize * 1.32);
          drawText(line, cx + cellPadX, ty, headerFontSize, true, C_TEXT);
        });
        cx += colWidths[i];
      });
      y -= rowH;
    };

    const stamp = formatTimestamp();
    drawBanner(
      docTitle || "Dokumen CBT-AI",
      docSubtitle || `CBT-AI · Universitas Pancasakti Tegal · Diekspor ${stamp}`
    );

    sections.forEach((sec, sIdx) => {
      if (sIdx > 0) {
        if (sections.length > 1) pushPage();
        else y -= 12;
      }
      const headers = sec.headers || [];
      const rows = sec.rows || [];
      if (sec.title) drawSectionHeader(sec.title, sec.subtitle || `${rows.length} baris data`);
      if (!headers.length) {
        drawText("Tidak ada kolom untuk ditampilkan.", marginX, y - 12, 9, false, C_MUTED);
        y -= 24;
        return;
      }

      const colWidths = computeColWidths(headers, rows, contentW);
      drawTableHeader(headers, colWidths);

      if (!rows.length) {
        const emptyH = 26;
        drawRect(marginX, y - emptyH, contentW, emptyH, C_WHITE, C_MINT, 0.5);
        drawText("Belum ada data pada tabel ini (0 baris).", marginX + 10, y - 16, fontSize, false, C_MUTED);
        y -= emptyH;
        return;
      }

      rows.forEach((row, rIdx) => {
        const cellLines = headers.map((h, i) =>
          wrapText(String(row[h] ?? ""), colWidths[i] - cellPadX * 2, fontSize, false)
        );
        const maxLines = Math.max(1, ...cellLines.map((l) => l.length));
        const maxAllowedLines = 18;
        const usedLines = Math.min(maxLines, maxAllowedLines);
        const rowH = usedLines * lineH + cellPadY * 2;

        if (y - rowH < marginBottom) {
          pushPage();
          if (sec.title) drawSectionHeader(`${sec.title} (lanjutan)`, "");
          drawTableHeader(headers, colWidths);
        }

        const fill = rIdx % 2 === 1 ? C_ROW_ALT : C_WHITE;
        drawRect(marginX, y - rowH, contentW, rowH, fill, C_MINT, 0.45);
        let cx = marginX;
        headers.forEach((_, i) => {
          if (i > 0) {
            cmds.push(`q ${C_MINT} RG 0.3 w ${cx.toFixed(2)} ${y.toFixed(2)} m ${cx.toFixed(2)} ${(y - rowH).toFixed(2)} l S Q`);
          }
          const lines = cellLines[i].slice(0, maxAllowedLines);
          lines.forEach((line, li) => {
            const ty = y - cellPadY - fontSize - li * lineH;
            drawText(line, cx + cellPadX, ty, fontSize, false, C_TEXT);
          });
          cx += colWidths[i];
        });
        y -= rowH;
      });
    });

    pushPage();
    // Tambahkan footer nomor halaman ke setiap halaman
    const totalPages = pages.length;
    for (let p = 0; p < totalPages; p++) {
      const fCmds = pages[p];
      fCmds.push(`q ${C_MINT} RG 0.5 w ${marginX} ${(marginBottom - 12).toFixed(2)} m ${(marginX + contentW).toFixed(2)} ${(marginBottom - 12).toFixed(2)} l S Q`);
      fCmds.push("BT");
      fCmds.push(`${C_MUTED} rg /F1 7.5 Tf`);
      fCmds.push(`1 0 0 1 ${marginX} ${(marginBottom - 24).toFixed(2)} Tm`);
      fCmds.push(`(${pdfEscapeLiteral(pdfSafeText(`CBT-AI · Universitas Pancasakti Tegal · ${stamp}`))}) Tj`);
      fCmds.push("ET");
      const rightText = `Halaman ${p + 1} dari ${totalPages}`;
      const rw = estimateTextWidth(rightText, 7.5, false);
      fCmds.push("BT");
      fCmds.push(`${C_MUTED} rg /F1 7.5 Tf`);
      fCmds.push(`1 0 0 1 ${(marginX + contentW - rw).toFixed(2)} ${(marginBottom - 24).toFixed(2)} Tm`);
      fCmds.push(`(${rightText}) Tj`);
      fCmds.push("ET");
    }

    // Rakit objek PDF 1.4
    // Obj 1: Catalog, Obj 2: Pages, Obj 3: Font Regular, Obj 4: Font Bold
    const objects = [];
    objects.push("<< /Type /Catalog /Pages 2 0 R >>");
    const pageObjNums = [];
    for (let i = 0; i < totalPages; i++) {
      pageObjNums.push(5 + i * 2);
    }
    objects.push(`<< /Type /Pages /Kids [${pageObjNums.map((n) => `${n} 0 R`).join(" ")}] /Count ${totalPages} >>`);
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");

    for (let i = 0; i < totalPages; i++) {
      const contentStr = pages[i].join("\n");
      const contentObjNum = 6 + i * 2;
      objects.push(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
          `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjNum} 0 R >>`
      );
      objects.push(`<< /Length ${contentStr.length} >>\nstream\n${contentStr}\nendstream`);
    }

    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    for (let i = 0; i < objects.length; i++) {
      offsets.push(pdf.length);
      pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
    }

    const xrefOffset = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i++) {
      pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\n`;
    pdf += `startxref\n${xrefOffset}\n`;
    if (embedPayload) {
      const b64 = utf8ToBase64(JSON.stringify(embedPayload));
      pdf += `${EMBED_MARKER}${b64}\n`;
    }
    pdf += "%%EOF\n";

    // Ubah ke Uint8Array (Latin-1 1:1 byte)
    const out = new Uint8Array(pdf.length);
    for (let i = 0; i < pdf.length; i++) {
      out[i] = pdf.charCodeAt(i) & 0xff;
    }
    return out;
  }

  function triggerPDFDownload(filename, bytes) {
    const safeName = filename.toLowerCase().endsWith(".pdf") ? filename : `${filename}.pdf`;
    const blob = new Blob([bytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = safeName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /**
   * Ekspor satu tabel ke file PDF (lengkap dengan embedded data untuk impor ulang).
   */
  function exportTableToPDF({ filename, title, subtitle, tableName, headers, rows }) {
    const embedPayload = tableName
      ? { app: "CBT-AI", v: 1, multi: false, table: tableName, headers, rows }
      : null;
    const bytes = buildPDFBytes({
      docTitle: title,
      docSubtitle: subtitle,
      sections: [{ title: title, subtitle: `${rows.length} baris · Kolom: ${headers.join(", ")}`, headers, rows }],
      embedPayload,
    });
    triggerPDFDownload(filename, bytes);
  }

  /**
   * Ekspor banyak tabel sekaligus ke dalam satu file PDF gabungan (lengkap dengan embedded multi-table).
   */
  function exportMultiTableToPDF({ filename, docTitle, docSubtitle, sections }) {
    const tablesMap = {};
    for (const sec of sections) {
      if (sec.tableName) {
        tablesMap[sec.tableName] = { headers: sec.headers, rows: sec.rows };
      }
    }
    const bytes = buildPDFBytes({
      docTitle,
      docSubtitle,
      sections,
      embedPayload: { app: "CBT-AI", v: 1, multi: true, tables: tablesMap },
    });
    triggerPDFDownload(filename, bytes);
  }

  /**
   * Unduh template PDF Bank Soal (berisi contoh PG & ESAI yang bisa langsung diimpor ulang).
   */
  function exportSoalTemplatePDF() {
    const headers = [
      "jenis",
      "pertanyaan",
      "opsi_a",
      "opsi_b",
      "opsi_c",
      "opsi_d",
      "kunci",
      "bobot",
      "kunci_esai",
    ];
    const rows = [
      {
        jenis: "PG",
        pertanyaan: "Ibukota Provinsi Jawa Tengah adalah?",
        opsi_a: "Surabaya",
        opsi_b: "Semarang",
        opsi_c: "Bandung",
        opsi_d: "Yogyakarta",
        kunci: "B",
        bobot: "10",
        kunci_esai: "",
      },
      {
        jenis: "ESAI",
        pertanyaan: "Jelaskan manfaat fungsi dalam pemrograman!",
        opsi_a: "",
        opsi_b: "",
        opsi_c: "",
        opsi_d: "",
        kunci: "",
        bobot: "20",
        kunci_esai: "Mengurangi duplikasi kode, memudahkan debugging, modularitas",
      },
    ];
    exportTableToPDF({
      filename: "template_soal_cbt.pdf",
      title: "Template Bank Soal CBT-AI",
      subtitle: "Contoh format impor soal PG & ESAI (dapat diimpor kembali di menu Impor PDF)",
      tableName: "bank_soal",
      headers,
      rows,
    });
  }

  /**
   * Ekspor hasil nilai mahasiswa individu ke PDF yang rapi.
   */
  function exportNilaiPesertaPDF(rekap, ujian, esaiList, bankSoal) {
    const rows = [
      { Keterangan: "Nama Peserta", Nilai: rekap.nama },
      { Keterangan: "NIM", Nilai: rekap.nim },
      { Keterangan: "Ujian", Nilai: `${ujian?.nama_ujian || rekap.token} (${rekap.token})` },
      { Keterangan: "Waktu Selesai", Nilai: rekap.waktu_selesai || "-" },
      { Keterangan: "Status Nilai", Nilai: rekap.status_nilai },
      { Keterangan: "Poin Pilihan Ganda", Nilai: String(rekap.poin_pg ?? "-") },
      { Keterangan: "Poin Esai", Nilai: String(rekap.poin_esai !== "" ? rekap.poin_esai : "Menunggu koreksi") },
      { Keterangan: "Total Bobot", Nilai: String(rekap.total_bobot ?? "-") },
      { Keterangan: "Nilai Akhir", Nilai: String(rekap.nilai_akhir !== "" ? rekap.nilai_akhir : "-") },
      { Keterangan: "Predikat", Nilai: rekap.predikat || "-" },
    ];
    const sections = [
      {
        title: "Ringkasan Hasil Ujian",
        subtitle: `Status: ${rekap.status_nilai}`,
        headers: ["Keterangan", "Nilai"],
        rows,
      },
    ];
    if (Array.isArray(esaiList) && esaiList.length > 0 && rekap.status_nilai === "FINAL") {
      sections.push({
        title: "Rincian Koreksi Esai",
        subtitle: `${esaiList.length} soal esai`,
        headers: ["Soal", "Skor", "Catatan Dosen"],
        rows: esaiList.map((e) => {
          const s = (bankSoal || []).find((x) => Number(x.id_soal) === Number(e.id_soal));
          return {
            Soal: s?.pertanyaan || `Soal #${e.id_soal}`,
            Skor: `${e.skor || 0} / ${s?.bobot || "-"}`,
            "Catatan Dosen": e.catatan || "-",
          };
        }),
      });
    }
    const bytes = buildPDFBytes({
      docTitle: `Laporan Nilai - ${rekap.nama}`,
      docSubtitle: `NIM ${rekap.nim} · Kode Ruang ${rekap.token}`,
      sections,
    });
    triggerPDFDownload(`nilai_${rekap.nim}_${rekap.token}.pdf`, bytes);
  }

  /* ========================================================================
     PEMBACA / IMPOR PDF (EMBEDDED CBT DATA + EKSTRAKSI TEKS PDF EKSTERNAL)
     ======================================================================== */

  function uint8ToLatin1(bytes) {
    let str = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      str += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return str;
  }

  async function tryInflateStream(rawBytes) {
    if (typeof DecompressionStream === "undefined") return null;
    for (const fmt of ["deflate", "deflate-raw"]) {
      try {
        const ds = new DecompressionStream(fmt);
        const writer = ds.writable.getWriter();
        writer.write(rawBytes);
        writer.close();
        const resp = new Response(ds.readable);
        const buf = await resp.arrayBuffer();
        return new Uint8Array(buf);
      } catch {
        // Coba format berikutnya
      }
    }
    return null;
  }

  function unescapePdfLiteral(str) {
    return str
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\b/g, "\b")
      .replace(/\\f/g, "\f")
      .replace(/\\\(/g, "(")
      .replace(/\\\)/g, ")")
      .replace(/\\\\/g, "\\");
  }

  function extractTextOperatorsFromStream(streamText) {
    const outLines = [];
    let currentLine = "";
    const btRegex = /BT([\s\S]*?)ET/g;
    let m;
    while ((m = btRegex.exec(streamText)) !== null) {
      const block = m[1];
      // Tokenisasi string literal (...), hex <...>, dan operator baris baru
      const opRegex = /(\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>)\s*(Tj|'|")|\[((?:\\.|[^\]])*)\]\s*TJ|\b(T\*|Td|TD)\b/g;
      let tok;
      while ((tok = opRegex.exec(block)) !== null) {
        if (tok[1]) {
          let txt = tok[1];
          if (txt.startsWith("(") && txt.endsWith(")")) {
            txt = unescapePdfLiteral(txt.slice(1, -1));
          } else if (txt.startsWith("<") && txt.endsWith(">")) {
            const hex = txt.slice(1, -1).replace(/\s+/g, "");
            let decoded = "";
            for (let i = 0; i + 1 < hex.length; i += 2) {
              decoded += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16));
            }
            txt = decoded;
          }
          if (tok[2] === "'" || tok[2] === '"') {
            if (currentLine.trim()) outLines.push(currentLine.trim());
            currentLine = txt;
          } else {
            currentLine += txt;
          }
        } else if (tok[3]) {
          const inner = tok[3].match(/\((?:\\.|[^\\()])*\)/g) || [];
          currentLine += inner.map((s) => unescapePdfLiteral(s.slice(1, -1))).join("");
        } else if (tok[4]) {
          if (currentLine.trim()) outLines.push(currentLine.trim());
          currentLine = "";
        }
      }
      if (currentLine.trim()) outLines.push(currentLine.trim());
      currentLine = "";
    }
    return outLines;
  }

  /**
   * Membaca berkas PDF yang diunggah pengguna.
   * Mengembalikan:
   * - { ok: true, mode: "embedded", payload: { multi, table, headers, rows, tables } }
   * - { ok: true, mode: "text", lines: string[] }
   * - { ok: false, message: string }
   */
  async function readPDFFile(file) {
    try {
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const latin1 = uint8ToLatin1(bytes);

      if (!latin1.startsWith("%PDF-")) {
        return { ok: false, message: "Berkas yang dipilih bukan dokumen PDF yang valid." };
      }

      // 1. Cek payload terstruktur hasil ekspor CBT-AI (100% lossless)
      const markerIdx = latin1.lastIndexOf(EMBED_MARKER);
      if (markerIdx !== -1) {
        const after = latin1.slice(markerIdx + EMBED_MARKER.length);
        const match = after.match(/^([A-Za-z0-9+/=]+)/);
        if (match) {
          try {
            const payload = JSON.parse(base64ToUtf8(match[1]));
            if (payload && payload.app === "CBT-AI") {
              return { ok: true, mode: "embedded", payload };
            }
          } catch {
            // Lanjut ke ekstraksi teks bila metadata rusak
          }
        }
      }

      // 2. Ekstraksi teks untuk PDF eksternal
      const allLines = [];
      let pos = 0;
      while (pos < latin1.length) {
        const sStart = latin1.indexOf("stream", pos);
        if (sStart === -1) break;
        const dictStart = Math.max(0, sStart - 300);
        const dictSnippet = latin1.slice(dictStart, sStart);
        let dataStart = sStart + 6;
        if (latin1[dataStart] === "\r" && latin1[dataStart + 1] === "\n") dataStart += 2;
        else if (latin1[dataStart] === "\n" || latin1[dataStart] === "\r") dataStart += 1;
        const sEnd = latin1.indexOf("endstream", dataStart);
        if (sEnd === -1) break;
        let dataEnd = sEnd;
        while (dataEnd > dataStart && (latin1[dataEnd - 1] === "\n" || latin1[dataEnd - 1] === "\r")) {
          dataEnd--;
        }
        const isFlate = /\/FlateDecode\b/.test(dictSnippet);
        let streamText = "";
        if (isFlate) {
          const inflated = await tryInflateStream(bytes.slice(dataStart, dataEnd));
          if (inflated) streamText = uint8ToLatin1(inflated);
        } else {
          streamText = latin1.slice(dataStart, dataEnd);
        }
        if (streamText && streamText.includes("BT")) {
          allLines.push(...extractTextOperatorsFromStream(streamText));
        }
        pos = sEnd + 9;
      }

      if (allLines.length === 0) {
        return {
          ok: false,
          message:
            "Teks tidak dapat dibaca dari PDF ini (kemungkinan berupa gambar scan atau terenkripsi). Gunakan berkas PDF yang diekspor dari CBT-AI atau Template PDF CBT.",
        };
      }
      return { ok: true, mode: "text", lines: allLines };
    } catch (err) {
      return { ok: false, message: `Gagal membaca berkas PDF: ${err.message}` };
    }
  }

  /**
   * Mengurai baris teks dari PDF eksternal menjadi array objek soal untuk validasiImporSoalBaris.
   * Mendukung format soal bernomor (PG/ESAI, A./B./C./D., Kunci:, Bobot:) maupun baris CSV/pipe/tab.
   */
  function parseSoalLinesFromPDF(lines) {
    const clean = (lines || []).map((l) => String(l || "").trim()).filter(Boolean);
    // Cek bila berisi baris CSV dengan header yang dikenal
    const joined = clean.join("\n");
    if (global.CBTCSV && /(^|\n)\s*jenis\s*[,|\t]/i.test(joined)) {
      const normalized = clean.map((l) => l.replace(/\s*\|\s*/g, ",").replace(/\t/g, ",")).join("\n");
      return global.CBTCSV.parseCSV(normalized);
    }

    // Parse format teks soal terstruktur
    const items = [];
    let cur = null;
    const flush = () => {
      if (cur && cur.pertanyaan) {
        if (!cur.jenis) cur.jenis = cur.opsi_a ? "PG" : "ESAI";
        items.push(cur);
      }
      cur = null;
    };

    for (const line of clean) {
      const qMatch = line.match(/^(?:soal\s*)?\d+[\.\)]\s*(?:\[(PG|ESAI)\]\s*)?(.+)$/i);
      if (qMatch && !/^[A-D][\.\)]/i.test(line)) {
        flush();
        cur = {
          jenis: (qMatch[1] || "").toUpperCase(),
          pertanyaan: qMatch[2].trim(),
          opsi_a: "",
          opsi_b: "",
          opsi_c: "",
          opsi_d: "",
          kunci: "",
          bobot: "10",
          kunci_esai: "",
        };
        continue;
      }
      if (!cur) continue;

      const optMatch = line.match(/^([A-D])[\.\)]\s*(.+)$/i);
      if (optMatch) {
        cur.jenis = "PG";
        cur[`opsi_${optMatch[1].toLowerCase()}`] = optMatch[2].trim();
        continue;
      }
      const keyMatch = line.match(/^kunci(?:\s+jawaban)?\s*[:=]\s*([A-D])/i);
      if (keyMatch) {
        cur.kunci = keyMatch[1].toUpperCase();
        continue;
      }
      const rubrikMatch = line.match(/^(?:kunci\s*esai|rubrik)\s*[:=]\s*(.+)$/i);
      if (rubrikMatch) {
        cur.kunci_esai = rubrikMatch[1].trim();
        continue;
      }
      const bobotMatch = line.match(/^bobot\s*[:=]\s*(\d+)/i);
      if (bobotMatch) {
        cur.bobot = bobotMatch[1];
      }
    }
    flush();
    return items;
  }

  global.CBTPDF = {
    buildPDFBytes,
    exportTableToPDF,
    exportMultiTableToPDF,
    exportSoalTemplatePDF,
    exportNilaiPesertaPDF,
    readPDFFile,
    parseSoalLinesFromPDF,
  };
})(window);
