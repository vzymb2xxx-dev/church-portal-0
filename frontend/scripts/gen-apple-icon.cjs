// Generate 180×180 apple-touch-icon.png from the favicon SVG design.
// Uses only Node builtins (zlib) — no image dependency.
const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

const SIZE = 180
const S = SIZE / 32 // viewBox is 0 0 32 32
const BG = [0xb8, 0x5c, 0x38]

function pixel(x, y) {
  const vx = x / S, vy = y / S
  const sw = 1.25 // half stroke-width 2.5
  const inVUpper = vx >= 16 - sw && vx <= 16 + sw && vy >= 6 && vy <= 14
  const inHoriz = vy >= 10 - sw && vy <= 10 + sw && vx >= 12 && vx <= 20
  const inVLower = vx >= 16 - sw && vx <= 16 + sw && vy >= 14 && vy <= 20
  if (inVUpper || inHoriz || inVLower) return [0xff, 0xff, 0xff]
  const dist = Math.sqrt((vx - 16) ** 2 + (vy - 23) ** 2)
  if (dist <= 3) return [0xdb, 0xa5, 0x8e] // 60% white over bg
  return BG
}

const rows = []
for (let y = 0; y < SIZE; y++) {
  const row = Buffer.alloc(1 + SIZE * 4)
  row[0] = 0 // filter: none
  for (let x = 0; x < SIZE; x++) {
    const [r, g, b] = pixel(x, y)
    const o = 1 + x * 4
    row[o] = r; row[o + 1] = g; row[o + 2] = b; row[o + 3] = 255
  }
  rows.push(row)
}
const raw = Buffer.concat(rows)
const compressed = zlib.deflateSync(raw)

function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const typeBuf = Buffer.from(type, 'ascii')
  const crcBuf = Buffer.alloc(4)
  const crcData = Buffer.concat([typeBuf, data])
  // CRC32
  let crc = 0xffffffff
  for (const b of crcData) {
    crc ^= b
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1))
  }
  crcBuf.writeUInt32BE((crc ^ 0xffffffff) >>> 0)
  return Buffer.concat([len, typeBuf, data, crcBuf])
}

const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(SIZE, 0); ihdr.writeUInt32BE(SIZE, 4)
ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0 // 8-bit RGBA

const png = Buffer.concat([
  sig,
  chunk('IHDR', ihdr),
  chunk('IDAT', compressed),
  chunk('IEND', Buffer.alloc(0)),
])

const out = path.join(__dirname, '..', 'public', 'apple-touch-icon.png')
fs.writeFileSync(out, png)
console.log(`Wrote ${out} (${png.length} bytes)`)
