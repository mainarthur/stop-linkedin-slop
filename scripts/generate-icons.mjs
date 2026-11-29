import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderIconPixels(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size / 2;
  const radius = size * 0.44;
  const cornerRadius = size * 0.22;
  const borderThickness = Math.max(1, size * 0.04);
  const ringOuter = radius * 0.72;
  const ringInner = radius * 0.46;
  const slashHalfWidth = size * 0.085;
  const samples = 4;
  const invSamples2 = 1 / (samples * samples);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;

          const dx = Math.max(0, Math.abs(px - half) - (half - cornerRadius));
          const dy = Math.max(0, Math.abs(py - half) - (half - cornerRadius));
          const cornerDist = Math.hypot(dx, dy);
          if (cornerDist > cornerRadius) continue;

          // Deep slate (#0f172a) with subtle top-left LinkedIn blue radial glow (#0a66c2)
          const glowDist = Math.hypot(px - size * 0.22, py - size * 0.22) / (size * 0.9);
          const glow = Math.max(0, 1 - glowDist) * 0.35;
          let r = 15 + (10 - 15) * glow;
          let g = 23 + (102 - 23) * glow;
          let b = 42 + (194 - 42) * glow;

          if (cornerDist > cornerRadius - borderThickness) {
            r = 30;
            g = 58;
            b = 138;
          }

          const dist = Math.hypot(px - half, py - half);
          const onRing = dist <= ringOuter && dist >= ringInner;
          const diagDist = Math.abs((px - half) - (py - half)) / Math.SQRT2;
          const onSlash = dist <= ringOuter * 0.96 && diagDist <= slashHalfWidth;

          if (onRing || onSlash) {
            r = 56;
            g = 189;
            b = 248;
          }

          rAcc += r;
          gAcc += g;
          bAcc += b;
          aAcc += 1;
        }
      }

      if (aAcc > 0) {
        rgba[idx] = Math.round(rAcc / aAcc);
        rgba[idx + 1] = Math.round(gAcc / aAcc);
        rgba[idx + 2] = Math.round(bAcc / aAcc);
        rgba[idx + 3] = Math.round(aAcc * invSamples2 * 255);
      }
    }
  }
  return rgba;
}

export function createPngBuffer(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const rgba = renderIconPixels(size);
  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter: None
    rgba.copy(raw, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function writeIconsToDir(outDir) {
  fs.mkdirSync(outDir, { recursive: true });
  for (const size of [16, 32, 48, 128]) {
    fs.writeFileSync(path.join(outDir, `icon-${size}.png`), createPngBuffer(size));
  }
}
