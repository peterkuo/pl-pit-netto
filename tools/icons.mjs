// Geometric balance/ledger icon for PL UoP Brutto-Netto Calc.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      // Outer rounded ledger sheet & minimalist PLN bar motif
      const inCard = nx >= 0.22 && nx <= 0.78 && ny >= 0.18 && ny <= 0.82;
      const border = inCard && (nx <= 0.27 || nx >= 0.73 || ny <= 0.23 || ny >= 0.77);
      const bar1 = nx >= 0.34 && nx <= 0.66 && ny >= 0.34 && ny <= 0.40;
      const bar2 = nx >= 0.34 && nx <= 0.56 && ny >= 0.48 && ny <= 0.54;
      const bar3 = nx >= 0.34 && nx <= 0.66 && ny >= 0.62 && ny <= 0.68;
      const dot = Math.hypot(nx - 0.62, ny - 0.51) <= 0.045;
      const ink = border || bar1 || bar2 || bar3 || dot;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x2f5746, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
