import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const resDir = path.resolve('build-resources');
fs.mkdirSync(resDir, { recursive: true });

if (['icon.png', 'icon.ico', 'icon.icns'].every((f) => fs.existsSync(path.join(resDir, f)))) {
  console.log('Using existing custom icons in build-resources/');
  process.exit(0);
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}
function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function roundedBoxDist(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const dx = Math.max(0, Math.abs(px - cx) - hw);
  const dy = Math.max(0, Math.abs(py - cy) - hh);
  return Math.hypot(dx, dy) - r;
}
function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const v0x = cx - ax, v0y = cy - ay;
  const v1x = bx - ax, v1y = by - ay;
  const v2x = px - ax, v2y = py - ay;
  const dot00 = v0x * v0x + v0y * v0y;
  const dot01 = v0x * v1x + v0y * v1y;
  const dot02 = v0x * v2x + v0y * v2y;
  const dot11 = v1x * v1x + v1y * v1y;
  const dot12 = v1x * v2x + v1y * v2y;
  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
  return u >= 0 && v >= 0 && u + v <= 1;
}

// Rasterize clean geometric Vector Editor pen-nib + layer badge icon (64x64 grid)
function sampleIcon(u, v) {
  const bgDist = roundedBoxDist(u, v, 4, 4, 56, 56, 12);
  if (bgDist > 0) return [0, 0, 0, 0];

  let r = 26, g = 28, b = 34; // #1A1C22 matte slate
  if (bgDist > -1.5) {
    r = 56; g = 60; b = 72; // #383C48 border
  }

  // Back layer square (warm slate)
  if (roundedBoxDist(u, v, 14, 21, 24, 24, 3) <= 0) {
    r = 82; g = 91; b = 110;
  }

  // Crisp vector nib / V-shape pointing down-right or upright anchor triangle
  const inNib =
    pointInTriangle(u, v, 32, 13, 18, 43, 46, 43);
  if (inNib) {
    r = 244; g = 244; b = 245; // #F4F4F5
  }

  // Base collar under nib
  if (roundedBoxDist(u, v, 21, 44, 22, 7, 2) <= 0) {
    r = 59; g = 130; b = 246; // #3B82F6 classic Photoshop blue
  }

  // Slit + center anchor hole inside nib
  if (
    roundedBoxDist(u, v, 31, 16, 2, 14, 0.5) <= 0 ||
    Math.hypot(u - 32, v - 31) <= 3.6
  ) {
    r = 26; g = 28; b = 34;
  }

  // Top anchor node dot
  if (Math.hypot(u - 32, v - 13) <= 3.2) {
    r = 59; g = 130; b = 246;
  }

  return [r, g, b, 255];
}

function createIconPng(size) {
  const raw = Buffer.alloc(size * (size * 4 + 1));
  const ss = 4;

  for (let y = 0; y < size; y++) {
    const rowOff = y * (size * 4 + 1);
    raw[rowOff] = 0;
    for (let x = 0; x < size; x++) {
      let sr = 0, sg = 0, sb = 0, sa = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const u = ((x + (sx + 0.5) / ss) / size) * 64;
          const v = ((y + (sy + 0.5) / ss) / size) * 64;
          const [cr, cg, cb, ca] = sampleIcon(u, v);
          sr += cr * (ca / 255);
          sg += cg * (ca / 255);
          sb += cb * (ca / 255);
          sa += ca;
        }
      }
      const totalA = sa / (ss * ss);
      const px = rowOff + 1 + x * 4;
      if (totalA > 0) {
        const inv = 255 / sa;
        raw[px] = Math.round(sr * inv);
        raw[px + 1] = Math.round(sg * inv);
        raw[px + 2] = Math.round(sb * inv);
        raw[px + 3] = Math.round(totalA);
      }
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const png512 = createIconPng(512);
fs.writeFileSync(path.join(resDir, 'icon.png'), png512);

const icoSizes = [16, 32, 48, 256];
const icoPngs = icoSizes.map((s) => createIconPng(s));
const icoHeader = Buffer.alloc(6);
icoHeader.writeUInt16LE(0, 0);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(icoSizes.length, 4);
let offset = 6 + icoSizes.length * 16;
const entries = icoSizes.map((s, idx) => {
  const buf = icoPngs[idx];
  const entry = Buffer.alloc(16);
  entry[0] = s >= 256 ? 0 : s;
  entry[1] = s >= 256 ? 0 : s;
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(buf.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += buf.length;
  return entry;
});
fs.writeFileSync(path.join(resDir, 'icon.ico'), Buffer.concat([icoHeader, ...entries, ...icoPngs]));

const icnsEntries = [
  ['ic07', createIconPng(128)],
  ['ic08', createIconPng(256)],
  ['ic09', png512],
].map(([tag, data]) => {
  const h = Buffer.alloc(8);
  h.write(tag, 0, 4, 'ascii');
  h.writeUInt32BE(data.length + 8, 4);
  return Buffer.concat([h, data]);
});
const icnsBody = Buffer.concat(icnsEntries);
const icnsHead = Buffer.alloc(8);
icnsHead.write('icns', 0, 4, 'ascii');
icnsHead.writeUInt32BE(icnsBody.length + 8, 4);
fs.writeFileSync(path.join(resDir, 'icon.icns'), Buffer.concat([icnsHead, icnsBody]));

console.log('Generated Vector Editor icons: icon.png, icon.ico, icon.icns');
