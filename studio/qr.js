// Pure browser-side ISO/IEC 18004 QR Code encoder (Versions 1-14, ECC Level M, Byte mode).
// Generates QR codes 100% locally without sending album URLs to any external server.

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
})();

function gfMul(a, b) {
  return a && b ? GF_EXP[GF_LOG[a] + GF_LOG[b]] : 0;
}

function rsGenerator(degree) {
  let poly = [1];
  for (let i = 0; i < degree; i++) {
    const next = new Array(poly.length + 1).fill(0);
    const factor = GF_EXP[i];
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data, ecCount) {
  const gen = rsGenerator(ecCount);
  const res = new Uint8Array(ecCount);
  for (const byte of data) {
    const factor = byte ^ res[0];
    for (let i = 0; i < ecCount - 1; i++) res[i] = res[i + 1];
    res[ecCount - 1] = 0;
    if (factor) {
      for (let i = 0; i < ecCount; i++) res[i] ^= gfMul(gen[i + 1], factor);
    }
  }
  return res;
}

// Level M specifications for Versions 1..14: [totalDataCodewords, ecPerBlock, g1Blocks, g1Data, g2Blocks, g2Data]
const LEVEL_M = [
  null,
  [16, 10, 1, 16, 0, 0],
  [28, 16, 1, 28, 0, 0],
  [44, 26, 1, 44, 0, 0],
  [64, 18, 2, 32, 0, 0],
  [86, 24, 2, 43, 0, 0],
  [108, 16, 4, 27, 0, 0],
  [124, 18, 4, 31, 0, 0],
  [154, 22, 2, 38, 2, 39],
  [182, 22, 3, 36, 2, 37],
  [216, 26, 4, 43, 1, 44],
  [254, 30, 1, 50, 4, 51],
  [290, 22, 6, 36, 2, 37],
  [334, 22, 8, 37, 1, 38],
  [365, 24, 4, 40, 5, 41],
];

const ALIGN_POS = [
  null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
  [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
  [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66],
];

function pickVersion(byteLen) {
  for (let v = 1; v < LEVEL_M.length; v++) {
    const countBits = v <= 9 ? 8 : 16;
    const neededBits = 4 + countBits + byteLen * 8;
    if (neededBits <= LEVEL_M[v][0] * 8) return v;
  }
  throw new Error('QR 코드로 변환하기에 주소가 너무 깁니다.');
}

function buildCodewords(bytes, version) {
  const [totalData, ecPerBlock, g1Count, g1Data, g2Count, g2Data] = LEVEL_M[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
  };
  pushBits(0b0100, 4); // Byte mode
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  for (const b of bytes) pushBits(b, 8);
  const capBits = totalData * 8;
  const term = Math.min(4, capBits - bits.length);
  for (let i = 0; i < term; i++) bits.push(0);
  while (bits.length % 8 !== 0) bits.push(0);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
    data.push(b);
  }
  const pads = [0xec, 0x11];
  for (let i = 0; data.length < totalData; i++) data.push(pads[i & 1]);

  const blocks = [];
  let offset = 0;
  for (let i = 0; i < g1Count; i++) {
    const slice = data.slice(offset, offset + g1Data);
    offset += g1Data;
    blocks.push({ data: slice, ec: rsRemainder(slice, ecPerBlock) });
  }
  for (let i = 0; i < g2Count; i++) {
    const slice = data.slice(offset, offset + g2Data);
    offset += g2Data;
    blocks.push({ data: slice, ec: rsRemainder(slice, ecPerBlock) });
  }
  const maxData = Math.max(g1Data, g2Data);
  const out = [];
  for (let i = 0; i < maxData; i++) {
    for (const b of blocks) if (i < b.data.length) out.push(b.data[i]);
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const b of blocks) out.push(b.ec[i]);
  }
  return out;
}

function makeMatrix(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
}

function placeFunctions(mat, version) {
  const size = mat.length;
  const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
  const setFunc = (r, c, val) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    mat[r][c] = val ? 1 : 0;
    isFunc[r][c] = 1;
  };
  const finder = (row, col) => {
    for (let dr = -1; dr <= 7; dr++) {
      for (let dc = -1; dc <= 7; dc++) {
        const r = row + dr, c = col + dc;
        if (r < 0 || c < 0 || r >= size || c >= size) continue;
        const on = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6 &&
          (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFunc(r, c, on);
      }
    }
  };
  finder(0, 0);
  finder(0, size - 7);
  finder(size - 7, 0);

  // Alignment patterns
  const pos = ALIGN_POS[version];
  for (const r of pos) {
    for (const c of pos) {
      if (isFunc[r][c]) continue;
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const on = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r + dr, c + dc, on);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setFunc(6, i, i % 2 === 0);
    setFunc(i, 6, i % 2 === 0);
  }

  // Reserve format info areas + dark module
  for (let i = 0; i < 9; i++) {
    if (!isFunc[8][i]) setFunc(8, i, false);
    if (!isFunc[i][8]) setFunc(i, 8, false);
  }
  for (let i = 0; i < 8; i++) {
    setFunc(8, size - 1 - i, false);
    setFunc(size - 1 - i, 8, false);
  }
  setFunc(size - 8, 8, true);

  // Version info (v >= 7)
  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = Boolean((bits >>> i) & 1);
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFunc(a, b, bit);
      setFunc(b, a, bit);
    }
  }
  return isFunc;
}

function writeFormat(mat, mask) {
  const size = mat.length;
  // ECC Level M = 00 -> 5-bit data = (0 << 3) | mask = mask
  const data = mask & 7;
  let rem = data;
  for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
  const bits = ((data << 10) | rem) ^ 0x5412;

  for (let i = 0; i <= 5; i++) mat[8][i] = (bits >>> (14 - i)) & 1;
  mat[8][7] = (bits >>> 8) & 1;
  mat[8][8] = (bits >>> 7) & 1;
  mat[7][8] = (bits >>> 6) & 1;
  for (let i = 0; i <= 5; i++) mat[5 - i][8] = (bits >>> (5 - i)) & 1;

  for (let i = 0; i < 8; i++) mat[8][size - 1 - i] = (bits >>> i) & 1;
  for (let i = 0; i < 7; i++) mat[size - 1 - i][8] = (bits >>> (14 - i)) & 1;
  mat[size - 8][8] = 1;
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

function penaltyScore(mat) {
  const n = mat.length;
  let score = 0;
  // Rule 1 & Rule 3
  const evalLine = getter => {
    let runColor = getter(0), runLen = 1;
    const runs = [];
    for (let i = 1; i < n; i++) {
      const v = getter(i);
      if (v === runColor) runLen++;
      else {
        if (runLen >= 5) score += 3 + (runLen - 5);
        runs.push([runColor, runLen]);
        runColor = v; runLen = 1;
      }
    }
    if (runLen >= 5) score += 3 + (runLen - 5);
    // Finder-like 1:1:3:1:1 with 4 light either side
    for (let i = 0; i <= n - 11; i++) {
      let a = 0, b = 0;
      const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
      const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      for (let k = 0; k < 11; k++) {
        const v = getter(i + k);
        if (v === p1[k]) a++;
        if (v === p2[k]) b++;
      }
      if (a === 11 || b === 11) score += 40;
    }
  };
  for (let r = 0; r < n; r++) evalLine(c => mat[r][c]);
  for (let c = 0; c < n; c++) evalLine(r => mat[r][c]);
  // Rule 2: 2x2 blocks
  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = mat[r][c];
      if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) score += 3;
    }
  }
  // Rule 4: dark ratio
  let dark = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (mat[r][c]) dark++;
  const pct = Math.abs((dark * 100) / (n * n) - 50);
  score += Math.floor(pct / 5) * 10;
  return score;
}

export function encodeQrMatrix(text) {
  const bytes = new TextEncoder().encode(String(text));
  const version = pickVersion(bytes.length);
  const codewords = buildCodewords(bytes, version);
  const size = version * 4 + 17;

  const base = makeMatrix(size);
  const isFunc = placeFunctions(base, version);

  // Place data bits in upward/downward zigzag
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = (((size - 1 - right) / 2) | 0) % 2 === 0;
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let j = 0; j < 2; j++) {
        const c = right - j;
        if (isFunc[r][c]) continue;
        let bit = 0;
        if (bitIndex < totalBits) {
          bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
          bitIndex++;
        }
        base[r][c] = bit;
      }
    }
  }

  let bestMat = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const trial = base.map(row => Int8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!isFunc[r][c] && maskBit(mask, r, c)) trial[r][c] ^= 1;
      }
    }
    writeFormat(trial, mask);
    const s = penaltyScore(trial);
    if (s < bestScore) {
      bestScore = s;
      bestMat = trial;
    }
  }
  return { size, modules: bestMat };
}

export function renderQrSvg(text, { dark = '#172b46', light = '#ffffff', quiet = 3 } = {}) {
  const { size, modules } = encodeQrMatrix(text);
  const full = size + quiet * 2;
  const parts = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (modules[r][c]) parts.push(`M${c + quiet},${r + quiet}h1v1h-1z`);
    }
  }
  return `<svg viewBox="0 0 ${full} ${full}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="앨범 감상 QR 코드" shape-rendering="crispEdges"><rect width="${full}" height="${full}" fill="${light}"/><path d="${parts.join('')}" fill="${dark}"/></svg>`;
}

export function renderQrCardCanvas(text, { title = '나의 음악 앨범', subtitle = '스마트폰 카메라로 스캔해 감상하세요' } = {}) {
  const { size, modules } = encodeQrMatrix(text);
  const quiet = 3;
  const full = size + quiet * 2;
  const width = 760;
  const qrBox = 540;
  const height = 920;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Warm Vinyl Editorial card background
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#faf6ef');
  grad.addColorStop(1, '#f1e7d6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Inner crisp warm-white card
  const pad = 42;
  const r = 34;
  ctx.fillStyle = '#fffdf9';
  ctx.beginPath();
  ctx.roundRect(pad, pad, width - pad * 2, height - pad * 2, r);
  ctx.fill();
  ctx.strokeStyle = '#dfd4c3';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Brand tag
  ctx.fillStyle = '#b87b44';
  ctx.font = '700 22px "Pretendard Variable", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RAFOREVER · 마음, 앨범', width / 2, 108);

  // Album title (truncate cleanly if very long)
  const cleanTitle = (title || '나의 음악 앨범').trim().slice(0, 26);
  ctx.fillStyle = '#183b32';
  ctx.font = '700 38px "Gowun Batang", "Malgun Gothic", "Apple SD Gothic Neo", serif';
  ctx.fillText(cleanTitle, width / 2, 168);

  // QR Frame
  const qrX = (width - qrBox) / 2;
  const qrY = 204;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.roundRect(qrX - 14, qrY - 14, qrBox + 28, qrBox + 28, 22);
  ctx.fill();
  ctx.strokeStyle = '#e4dccf';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Crisp pixel-aligned QR modules (deep forest green on pure white)
  const cell = Math.floor(qrBox / full);
  const actual = cell * full;
  const offsetX = Math.floor((width - actual) / 2);
  const offsetY = Math.floor(qrY + (qrBox - actual) / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(offsetX, offsetY, actual, actual);
  ctx.fillStyle = '#183b32';
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (modules[row][col]) {
        ctx.fillRect(offsetX + (col + quiet) * cell, offsetY + (row + quiet) * cell, cell, cell);
      }
    }
  }

  // Footer caption
  ctx.fillStyle = '#1a2d27';
  ctx.font = '600 24px "Pretendard Variable", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText(subtitle, width / 2, 816);
  ctx.fillStyle = '#63726c';
  ctx.font = '500 18px "Pretendard Variable", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  ctx.fillText('앱 설치 · 로그인 없이 바로 재생됩니다', width / 2, 852);

  return canvas;
}
