import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const moduleDir = path.dirname(fileURLToPath(import.meta.url));
void moduleDir;

const W = 1024;
const H = 1024;
const px = new Uint8Array(W * H * 3);

type RGB = readonly [number, number, number];
const NAVY: RGB = [10, 15, 36];
const DARK: RGB = [13, 27, 48];
const FIELD: RGB = [14, 42, 56];
const CREAM: RGB = [246, 231, 199];
const ORANGE: RGB = [217, 95, 32];
const BURNT: RGB = [196, 78, 26];
const CORAL: RGB = [238, 108, 82];
const GOLD: RGB = [232, 178, 62];
const AMBER: RGB = [255, 190, 64];
const TEAL: RGB = [22, 122, 125];
const TEAL_DARK: RGB = [16, 92, 98];

function set(x: number, y: number, c: RGB): void {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
  const i = (iy * W + ix) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillAll(c: RGB): void {
  for (let i = 0; i < W * H; i++) {
    px[i * 3] = c[0];
    px[i * 3 + 1] = c[1];
    px[i * 3 + 2] = c[2];
  }
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) set(x, y, c);
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++)
    for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) set(x, y, c);
    }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
}

function ring(cx: number, cy: number, rOuter: number, rInner: number, c: RGB): void {
  for (let y = Math.floor(cy - rOuter); y <= Math.ceil(cy + rOuter); y++)
    for (let x = Math.floor(cx - rOuter); x <= Math.ceil(cx + rOuter); x++) {
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (d2 <= rOuter * rOuter && d2 >= rInner * rInner) set(x, y, c);
    }
}

function roundedRect(x0: number, y0: number, x1: number, y1: number, r: number, c: RGB): void {
  for (let y = Math.floor(y0); y <= Math.ceil(y1); y++)
    for (let x = Math.floor(x0); x <= Math.ceil(x1); x++) {
      const cx = Math.max(x0 + r, Math.min(x, x1 - r));
      const cy = Math.max(y0 + r, Math.min(y, y1 - r));
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
    }
}

function polygon(points: ReadonlyArray<readonly [number, number]>, c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minY = Math.min(minY, p[1]);
    maxY = Math.max(maxY, p[1]);
  }
  for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const a = points[i];
      const b = points[(i + 1) % points.length];
      if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) {
        xs.push(a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) rect(xs[i], y, xs[i + 1], y, c);
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, width: number, c: RGB): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, width / 2, c);
  }
}

function sparkle(cx: number, cy: number, size: number, c: RGB): void {
  const s = size;
  const w = Math.max(2, size * 0.16);
  polygon(
    [
      [cx, cy - s],
      [cx + w, cy - w],
      [cx + s, cy],
      [cx + w, cy + w],
      [cx, cy + s],
      [cx - w, cy + w],
      [cx - s, cy],
      [cx - w, cy - w],
    ],
    c,
  );
  circle(cx, cy, Math.max(2, size * 0.14), c);
}

// 5x7 bitmap glyphs, rows top to bottom, "1" = filled.
const GLYPHS: Record<string, readonly string[]> = {
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
};

function textWidth(text: string, scale: number, spacing: number): number {
  return text.length * (5 * scale + spacing) - spacing;
}

function drawText(text: string, cx: number, topY: number, scale: number, spacing: number, c: RGB): void {
  let x = cx - textWidth(text, scale, spacing) / 2;
  for (const ch of text) {
    const glyph = GLYPHS[ch];
    if (!glyph) throw new Error(`Missing glyph for ${ch}`);
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (glyph[row][col] === "1")
          rect(x + col * scale, topY + row * scale, x + (col + 1) * scale - 1, topY + (row + 1) * scale - 1, c);
    x += 5 * scale + spacing;
  }
}

const CX = 512;
const CY = 500;
const R_OUT = 440;
const R_ORANGE = 406;
const R_FIELD = 390;

function insideField(x: number, y: number): boolean {
  return (x - CX) * (x - CX) + (y - CY) * (y - CY) <= R_FIELD * R_FIELD;
}

function draw(): void {
  fillAll(NAVY);

  // Sparse deterministic stars, only outside the patch.
  const starSpots: ReadonlyArray<readonly [number, number, number]> = [
    [70, 90, 10], [180, 46, 7], [850, 60, 9], [950, 150, 7], [60, 300, 7],
    [960, 420, 10], [44, 620, 8], [972, 700, 7], [120, 930, 9], [300, 972, 7],
    [720, 968, 8], [910, 900, 10], [520, 34, 7], [36, 470, 6], [988, 300, 6],
  ];
  for (const [x, y, s] of starSpots) {
    if (Math.hypot(x - CX, y - CY) > R_OUT + 24) sparkle(x, y, s, CREAM);
  }
  for (let i = 0; i < 90; i++) {
    const x = (i * 173 + 41) % W;
    const y = (i * 269 + 97) % H;
    if (Math.hypot(x - CX, y - CY) > R_OUT + 14) circle(x, y, i % 3 === 0 ? 2.4 : 1.5, GOLD);
  }

  // Patch rings: cream outer, thin burnt-orange, dark teal-navy field.
  circle(CX, CY, R_OUT, CREAM);
  circle(CX, CY, R_ORANGE, ORANGE);
  circle(CX, CY, R_FIELD, FIELD);

  // Tidy stitching dashes around the cream ring.
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = 423;
    const x = CX + Math.cos(a) * r;
    const y = CY + Math.sin(a) * r;
    const tx = -Math.sin(a);
    const ty = Math.cos(a);
    thickLine(x - tx * 7, y - ty * 7, x + tx * 7, y + ty * 7, 4.5, DARK);
  }

  // A few quiet stars inside the field, away from the centre.
  const innerStars: ReadonlyArray<readonly [number, number, number]> = [
    [205, 420, 9], [820, 470, 10], [250, 560, 7], [790, 590, 7], [660, 205, 8], [350, 180, 7],
  ];
  for (const [x, y, s] of innerStars) sparkle(x, y, s, GOLD);

  // Retro stripes band behind the lower middle, clipped to the inner field.
  const stripes: ReadonlyArray<readonly [number, RGB]> = [
    [606, GOLD],
    [638, ORANGE],
    [670, CORAL],
  ];
  for (const [top, colour] of stripes) {
    for (let y = top; y < top + 26; y++)
      for (let x = CX - R_FIELD; x <= CX + R_FIELD; x++)
        if (insideField(x, y)) set(x, y, colour);
  }

  // Crescent moon, upper-left.
  circle(292, 312, 72, CREAM);
  circle(330, 292, 64, FIELD);
  sparkle(382, 352, 15, GOLD);

  // Tilted orbit ring around where the head will sit: dotted segments,
  // thicker along the front (lower) pass.
  const tilt = (-18 * Math.PI) / 180;
  const orbitPoint = (a: number): readonly [number, number] => {
    const ex = Math.cos(a) * 306;
    const ey = Math.sin(a) * 112;
    return [
      CX + ex * Math.cos(tilt) - ey * Math.sin(tilt),
      478 + ex * Math.sin(tilt) + ey * Math.cos(tilt),
    ];
  };
  for (let i = 0; i < 140; i++) {
    if (i % 4 === 3) continue; // dashed feel
    const a = (i / 140) * Math.PI * 2;
    const [x, y] = orbitPoint(a);
    const front = Math.sin(a) > 0;
    circle(x, y, front ? 5.2 : 3.4, CREAM);
  }

  // Small satellite on the orbit, upper-right.
  const [satX, satY] = orbitPoint(-0.85);
  polygon(
    [
      [satX - 52, satY - 16], [satX - 18, satY - 26],
      [satX - 14, satY - 4], [satX - 48, satY + 6],
    ],
    TEAL,
  );
  polygon(
    [
      [satX + 18, satY - 26], [satX + 52, satY - 16],
      [satX + 48, satY + 6], [satX + 14, satY - 4],
    ],
    TEAL,
  );
  roundedRect(satX - 17, satY - 24, satX + 17, satY + 12, 7, GOLD);
  circle(satX, satY - 6, 7, NAVY);
  thickLine(satX, satY + 12, satX - 6, satY + 30, 5, CREAM);
  circle(satX - 7, satY + 33, 5, CORAL);

  // Robot chest / shoulders panel (drawn before the head so they overlap cleanly).
  polygon(
    [
      [404, 612], [620, 612], [668, 762], [356, 762],
    ],
    TEAL,
  );
  roundedRect(404, 600, 620, 640, 16, TEAL_DARK);
  circle(512, 692, 37, NAVY);
  circle(512, 692, 30, AMBER);
  thickLine(512, 692, 530, 674, 6, NAVY);
  circle(512, 692, 6, NAVY);
  circle(434, 692, 15, CREAM);
  circle(590, 692, 15, CREAM);
  circle(434, 692, 6, ORANGE);
  circle(590, 692, 6, ORANGE);

  // Antenna and its gold star.
  thickLine(512, 356, 512, 302, 11, CREAM);
  sparkle(512, 282, 34, GOLD);
  circle(512, 282, 8, AMBER);

  // Headphone discs behind the head edges.
  circle(360, 492, 40, ORANGE);
  circle(664, 492, 40, ORANGE);
  circle(360, 492, 19, NAVY);
  circle(664, 492, 19, NAVY);

  // Head.
  roundedRect(366, 352, 658, 616, 58, CREAM);
  // Visor band with two large glowing amber eyes.
  roundedRect(396, 408, 628, 504, 42, DARK);
  circle(462, 456, 35, AMBER);
  circle(562, 456, 35, AMBER);
  circle(450, 442, 10, CREAM);
  circle(550, 442, 10, CREAM);
  // Mouth grille: three short vertical slots.
  for (const gx of [484, 506, 528]) roundedRect(gx, 540, gx + 12, 578, 6, DARK);
  // Cheek rivets.
  circle(408, 556, 8, ORANGE);
  circle(616, 556, 8, ORANGE);

  // Redraw the front pass of the orbit over the robot's chin and chest so
  // the ring reads as passing in front of the operator, giving the patch
  // real depth; the back pass stays behind the head. A thin gold echo
  // just inside the front pass sharpens it at sleeve-patch size.
  for (let i = 0; i < 140; i++) {
    if (i % 4 === 3) continue;
    const a = (i / 140) * Math.PI * 2;
    if (Math.sin(a) <= 0.25) continue;
    const [x, y] = orbitPoint(a);
    circle(x, y, 5.6, CREAM);
    const [ix, iy] = orbitPoint(a);
    circle(CX + (ix - CX) * 0.965, 478 + (iy - 478) * 0.94, 2.2, GOLD);
  }

  // Top lettering, straight line above the robot.
  const topText = "AUTONOMOUS OPERATOR";
  drawText(topText, CX, 168, 4, 6, CREAM);

  // Ribbon banner across the lower patch with the main lettering.
  polygon([[238, 796], [786, 796], [786, 876], [238, 876]], BURNT);
  polygon([[238, 796], [196, 814], [214, 836], [196, 858], [238, 876]], ORANGE);
  polygon([[786, 796], [828, 814], [810, 836], [828, 858], [786, 876]], ORANGE);
  rect(238, 796, 786, 806, GOLD);
  const mainText = "NIGHT SHIFT";
  drawText(mainText, CX, 812, 8, 7, NAVY);

  if (!/^[A-Z ]+$/.test(topText) || !/^[A-Z ]+$/.test(mainText)) {
    throw new Error("Lettering must contain only capital letters and spaces");
  }
}

// --- Own PNG encoder: CRC32, IHDR/IDAT/IEND, RGB, filter none per row. ---
const CRC_TABLE = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c;
}

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    const rowStart = y * (1 + W * 3);
    raw[rowStart] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), rowStart + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter method
  ihdr[12] = 0; // interlace
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

draw();
const png = encodePng();

// Validation: signature, IHDR dimensions, and size budget.
const expectedSignature = [137, 80, 78, 71, 13, 10, 26, 10];
for (let i = 0; i < expectedSignature.length; i++) {
  if (png[i] !== expectedSignature[i]) throw new Error("Invalid PNG signature");
}
if (png.readUInt32BE(16) !== 1024 || png.readUInt32BE(20) !== 1024) {
  throw new Error("PNG dimensions must be 1024x1024");
}
if (png.length <= 0 || png.length > 1048576) {
  throw new Error(`PNG byte length out of range: ${png.length}`);
}

const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
mkdirSync(outputDir, { recursive: true });
writeFileSync(path.join(outputDir, "entry.png"), png);
