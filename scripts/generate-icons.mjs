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
  const center = (size - 1) / 2;
  const radius = size * 0.44;
  const cornerRadius = size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Rounded square mask
      const dx = Math.max(0, Math.abs(x - center) - (center - cornerRadius));
      const dy = Math.max(0, Math.abs(y - center) - (center - cornerRadius));
      const cornerDist = Math.hypot(dx, dy);

      if (cornerDist > cornerRadius + 0.6) {
        rgba[idx + 3] = 0;
        continue;
      }

      // Background: deep slate (#0f172a) with subtle top-left LinkedIn blue accent (#0a66c2)
      let r = 15;
      let g = 23;
      let b = 42;
      let a = 255;

      // Shield/ring emblem
      const dist = Math.hypot(x - center, y - center);
      const ringOuter = radius * 0.72;
      const ringInner = radius * 0.46;
      const onRing = dist <= ringOuter && dist >= ringInner;

      // Diagonal slash (top-left to bottom-right)
      const diagDist = Math.abs((x - center) - (y - center)) / Math.SQRT2;
      const onSlash = dist <= ringOuter * 0.96 && diagDist <= size * 0.085;

      if (onRing || onSlash) {
        r = 56;
        g = 189;
        b = 248; // clean sky accent (#38bdf8)
      }

      // Outer border accent
      if (cornerDist > cornerRadius - 0.8 && cornerDist <= cornerRadius + 0.6) {
        r = 30;
        g = 58;
        b = 138;
      }

      rgba[idx] = r;
      rgba[idx + 1] = g;
      rgba[idx + 2] = b;
      rgba[idx + 3] = a;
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
