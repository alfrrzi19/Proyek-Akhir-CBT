/**
 * Generator QR Code Murni (Zero-Dependency, 100% Offline)
 * Mendukung Byte Mode (UTF-8), Versi 1–6, Error Correction Level M (hingga 106 byte).
 */
(function (global) {
  // GF(256) dengan polinomial primitif 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  (function initGF() {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      EXP[i] = x;
      LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  })();

  function gfMul(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP[LOG[a] + LOG[b]];
  }

  function polyMul(p, q) {
    const out = new Uint8Array(p.length + q.length - 1);
    for (let i = 0; i < p.length; i++) {
      for (let j = 0; j < q.length; j++) {
        out[i + j] ^= gfMul(p[i], q[j]);
      }
    }
    return out;
  }

  function rsGenerator(ecLen) {
    let g = new Uint8Array([1]);
    for (let i = 0; i < ecLen; i++) {
      g = polyMul(g, new Uint8Array([1, EXP[i]]));
    }
    return g;
  }

  function rsEncode(data, ecLen) {
    const gen = rsGenerator(ecLen);
    const buf = new Uint8Array(data.length + ecLen);
    buf.set(data, 0);
    for (let i = 0; i < data.length; i++) {
      const coef = buf[i];
      if (coef !== 0) {
        for (let j = 0; j < gen.length; j++) {
          buf[i + j] ^= gfMul(gen[j], coef);
        }
      }
    }
    return buf.slice(data.length);
  }

  // Tabel Versi 1–6 untuk ECC Level M (indicator 00)
  // [version, dataCodewords, ecPerBlock, blocks, alignCenters]
  const VERSIONS_M = [
    { v: 1, data: 16, ec: 10, blocks: 1, align: [] },
    { v: 2, data: 28, ec: 16, blocks: 1, align: [6, 18] },
    { v: 3, data: 44, ec: 26, blocks: 1, align: [6, 22] },
    { v: 4, data: 64, ec: 18, blocks: 2, align: [6, 26] },
    { v: 5, data: 86, ec: 24, blocks: 2, align: [6, 30] },
    { v: 6, data: 108, ec: 16, blocks: 4, align: [6, 34] },
  ];

  function utf8Bytes(str) {
    if (typeof TextEncoder !== "undefined") {
      return Array.from(new TextEncoder().encode(String(str ?? "")));
    }
    const out = [];
    const s = String(str ?? "");
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function pickVersion(byteLen) {
    // Byte mode overhead: 4 bit mode + 8 bit len = 12 bit -> needs ceil((12 + byteLen*8)/8) = byteLen + 2 bytes
    const needed = byteLen + 2;
    for (const info of VERSIONS_M) {
      if (needed <= info.data) return info;
    }
    return VERSIONS_M[VERSIONS_M.length - 1];
  }

  function buildCodewords(bytes, info) {
    const bits = [];
    const pushBits = (val, count) => {
      for (let i = count - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };
    const maxBytes = info.data - 2;
    const payload = bytes.slice(0, maxBytes);

    pushBits(0b0100, 4); // Byte mode
    pushBits(payload.length, 8); // Char count (V1-V9)
    for (const b of payload) pushBits(b, 8);

    const totalBits = info.data * 8;
    const termLen = Math.min(4, totalBits - bits.length);
    for (let i = 0; i < termLen; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let byte = 0;
      for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
      data.push(byte);
    }
    let padIdx = 0;
    while (data.length < info.data) {
      data.push(padIdx % 2 === 0 ? 0xec : 0x11);
      padIdx++;
    }

    // Split into blocks & compute RS EC
    const blockLen = info.data / info.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < info.blocks; b++) {
      const slice = new Uint8Array(data.slice(b * blockLen, (b + 1) * blockLen));
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, info.ec));
    }

    // Interleave
    const out = [];
    for (let i = 0; i < blockLen; i++) {
      for (let b = 0; b < info.blocks; b++) out.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < info.ec; i++) {
      for (let b = 0; b < info.blocks; b++) out.push(ecBlocks[b][i]);
    }
    return out;
  }

  function makeFormatBits(mask) {
    // ECC M = 00
    const data = (0b00 << 3) | (mask & 7);
    let d = data << 10;
    const g = 0x537;
    for (let i = 14; i >= 10; i--) {
      if ((d >> i) & 1) d ^= g << (i - 10);
    }
    return ((data << 10) | d) ^ 0x5412;
  }

  function createMatrix(size) {
    const grid = [];
    const reserved = [];
    for (let r = 0; r < size; r++) {
      grid.push(new Int8Array(size));
      reserved.push(new Uint8Array(size));
    }
    return { grid, reserved, size };
  }

  function setModule(mat, r, c, dark, isReserved = true) {
    if (r < 0 || c < 0 || r >= mat.size || c >= mat.size) return;
    mat.grid[r][c] = dark ? 1 : 0;
    if (isReserved) mat.reserved[r][c] = 1;
  }

  function drawFinder(mat, r0, c0) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark =
          inBox &&
          (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setModule(mat, r0 + r, c0 + c, dark, true);
      }
    }
  }

  function drawAlignment(mat, r0, c0) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dist = Math.max(Math.abs(r), Math.abs(c));
        setModule(mat, r0 + r, c0 + c, dist !== 1, true);
      }
    }
  }

  function placeFixedPatterns(mat, info) {
    const n = mat.size;
    drawFinder(mat, 0, 0);
    drawFinder(mat, 0, n - 7);
    drawFinder(mat, n - 7, 0);

    // Alignment patterns
    const centers = info.align;
    for (let i = 0; i < centers.length; i++) {
      for (let j = 0; j < centers.length; j++) {
        const r = centers[i];
        const c = centers[j];
        if ((r === 6 && c === 6) || (r === 6 && c === n - 7) || (r === n - 7 && c === 6)) continue;
        drawAlignment(mat, r, c);
      }
    }

    // Timing patterns
    for (let i = 8; i < n - 8; i++) {
      const dark = i % 2 === 0;
      if (!mat.reserved[6][i]) setModule(mat, 6, i, dark, true);
      if (!mat.reserved[i][6]) setModule(mat, i, 6, dark, true);
    }

    // Dark module
    setModule(mat, 4 * info.v + 9, 8, true, true);

    // Reserve format info areas
    for (let i = 0; i < 9; i++) {
      if (i !== 6) {
        mat.reserved[8][i] = 1;
        mat.reserved[i][8] = 1;
      }
    }
    for (let i = 0; i < 8; i++) {
      mat.reserved[8][n - 1 - i] = 1;
      mat.reserved[n - 1 - i][8] = 1;
    }
  }

  function drawFormatBits(mat, mask) {
    const bits = makeFormatBits(mask);
    const n = mat.size;
    for (let i = 0; i < 15; i++) {
      const dark = ((bits >> i) & 1) === 1;
      // Vertical top-left / bottom-left
      if (i < 6) mat.grid[i][8] = dark ? 1 : 0;
      else if (i < 8) mat.grid[i + 1][8] = dark ? 1 : 0;
      else mat.grid[n - 15 + i][8] = dark ? 1 : 0;
      // Horizontal top-right / top-left
      if (i < 8) mat.grid[8][n - 1 - i] = dark ? 1 : 0;
      else if (i < 9) mat.grid[8][15 - i] = dark ? 1 : 0;
      else mat.grid[8][14 - i] = dark ? 1 : 0;
    }
  }

  function placeDataBits(mat, codewords, maskFn) {
    const n = mat.size;
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    let up = true;
    for (let col = n - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let i = 0; i < n; i++) {
        const r = up ? n - 1 - i : i;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (mat.reserved[r][c]) continue;
          let dark = false;
          if (bitIdx < totalBits) {
            dark = ((codewords[bitIdx >> 3] >> (7 - (bitIdx & 7))) & 1) === 1;
            bitIdx++;
          }
          if (maskFn(r, c)) dark = !dark;
          mat.grid[r][c] = dark ? 1 : 0;
        }
      }
      up = !up;
    }
  }

  const MASKS = [
    (r, c) => (r + c) % 2 === 0,
    (r) => r % 2 === 0,
    (_, c) => c % 3 === 0,
    (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0,
    (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0,
    (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];

  function calcPenalty(grid, n) {
    let score = 0;
    // Run lengths
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (grid[r][c] === grid[r][c - 1]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (grid[r][c] === grid[r - 1][c]) run++;
        else {
          if (run >= 5) score += 3 + (run - 5);
          run = 1;
        }
      }
      if (run >= 5) score += 3 + (run - 5);
    }
    // 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const sum = grid[r][c] + grid[r][c + 1] + grid[r + 1][c] + grid[r + 1][c + 1];
        if (sum === 0 || sum === 4) score += 3;
      }
    }
    // Dark ratio
    let dark = 0;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) dark += grid[r][c];
    }
    const pct = (dark * 100) / (n * n);
    score += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return score;
  }

  function generateMatrix(text) {
    const bytes = utf8Bytes(text);
    const info = pickVersion(bytes.length);
    const size = info.v * 4 + 17;
    const codewords = buildCodewords(bytes, info);

    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < MASKS.length; m++) {
      const mat = createMatrix(size);
      placeFixedPatterns(mat, info);
      placeDataBits(mat, codewords, MASKS[m]);
      drawFormatBits(mat, m);
      const p = calcPenalty(mat.grid, size);
      if (p < bestScore) {
        bestScore = p;
        bestMat = mat;
      }
    }
    return bestMat.grid;
  }

  function renderQRToSVG(text, sizePx = 220, fg = "#344C3D", bg = "#FFFFFF") {
    const grid = generateMatrix(text);
    const n = grid.length;
    const quiet = 4;
    const total = n + quiet * 2;
    let rects = `<rect width="${total}" height="${total}" fill="${bg}" />`;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          rects += `<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1" fill="${fg}" />`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="QR Code">${rects}</svg>`;
  }

  function renderQRToCanvas(canvas, text, sizePx = 260, fg = "#344C3D", bg = "#FFFFFF") {
    if (!canvas) return null;
    const grid = generateMatrix(text);
    const n = grid.length;
    const quiet = 4;
    const total = n + quiet * 2;
    const scale = Math.max(4, Math.floor(sizePx / total));
    const dim = total * scale;
    canvas.width = dim;
    canvas.height = dim;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, dim, dim);
    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (grid[r][c]) {
          ctx.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
        }
      }
    }
    return canvas;
  }

  function downloadQRPng(text, filename, sizePx = 420) {
    const canvas = document.createElement("canvas");
    renderQRToCanvas(canvas, text, sizePx, "#344C3D", "#FFFFFF");
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = filename || "qr-ruang-ujian.png";
    a.click();
  }

  global.CBTQR = {
    generateMatrix,
    renderQRToSVG,
    renderQRToCanvas,
    downloadQRPng,
  };
})(window);
