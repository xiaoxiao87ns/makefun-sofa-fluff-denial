// Sofa Fluff Denial: Pairwise Image Judge — v3 (final).
//
// Procedurally rasterizes a flat editorial-comic scene at 2x
// supersampling and downsamples to a 1024x1024 PNG: a proud golden
// retriever sits amid the exploded stuffing of a torn teal sofa,
// wearing a tilted halo and an "I did nothing" face (eyes cast
// sideways, brows raised). Node standard library only
// (node:zlib / node:fs / node:path); no network, no dependencies.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const OUT = 1024; // final pixels per side
const SS = 2; // supersampling factor
const W = OUT * SS;
const H = OUT * SS;
const buf = new Uint8ClampedArray(W * H * 4); // RGBA, 2x canvas

type Pt = [number, number];

function hex(c: string): [number, number, number] {
  return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
}

function blend(x: number, y: number, rgb: [number, number, number], a: number) {
  if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
  const i = (y * W + x) * 4;
  if (a >= 1) {
    buf[i] = rgb[0]; buf[i + 1] = rgb[1]; buf[i + 2] = rgb[2]; buf[i + 3] = 255;
  } else {
    buf[i] = buf[i] + (rgb[0] - buf[i]) * a;
    buf[i + 1] = buf[i + 1] + (rgb[1] - buf[i + 1]) * a;
    buf[i + 2] = buf[i + 2] + (rgb[2] - buf[i + 2]) * a;
    buf[i + 3] = 255;
  }
}

// --- primitives (coordinates in final 1024-space, scaled by SS) ---

function fillRect(x0: number, y0: number, x1: number, y1: number, color: string, alpha = 1) {
  const rgb = hex(color);
  const xa = Math.max(0, Math.floor(x0 * SS)), xb = Math.min(W - 1, Math.ceil(x1 * SS));
  const ya = Math.max(0, Math.floor(y0 * SS)), yb = Math.min(H - 1, Math.ceil(y1 * SS));
  for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) blend(x, y, rgb, alpha);
}

function fillEllipse(cx: number, cy: number, rx: number, ry: number, color: string, alpha = 1, rot = 0) {
  const rgb = hex(color);
  const R = Math.max(rx, ry) + 2;
  const xa = Math.max(0, Math.floor((cx - R) * SS)), xb = Math.min(W - 1, Math.ceil((cx + R) * SS));
  const ya = Math.max(0, Math.floor((cy - R) * SS)), yb = Math.min(H - 1, Math.ceil((cy + R) * SS));
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let y = ya; y <= yb; y++) {
    for (let x = xa; x <= xb; x++) {
      const dx = x / SS - cx, dy = y / SS - cy;
      const u = (dx * cos + dy * sin) / rx;
      const v = (-dx * sin + dy * cos) / ry;
      if (u * u + v * v <= 1) blend(x, y, rgb, alpha);
    }
  }
}

function fillRoundRect(x: number, y: number, w: number, h: number, r: number, color: string, alpha = 1) {
  const rgb = hex(color);
  const xa = Math.max(0, Math.floor(x * SS)), xb = Math.min(W - 1, Math.ceil((x + w) * SS));
  const ya = Math.max(0, Math.floor(y * SS)), yb = Math.min(H - 1, Math.ceil((y + h) * SS));
  for (let py = ya; py <= yb; py++) {
    for (let px = xa; px <= xb; px++) {
      const gx = px / SS, gy = py / SS;
      const qx = Math.max(x + r - gx, 0, gx - (x + w - r));
      const qy = Math.max(y + r - gy, 0, gy - (y + h - r));
      if (qx * qx + qy * qy <= r * r || (gx >= x && gx <= x + w && gy >= y && gy <= y + h && (qx === 0 || qy === 0))) {
        blend(px, py, rgb, alpha);
      }
    }
  }
}

function fillPoly(pts: Pt[], color: string, alpha = 1) {
  const rgb = hex(color);
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const xa = Math.max(0, Math.floor(minX * SS)), xb = Math.min(W - 1, Math.ceil(maxX * SS));
  const ya = Math.max(0, Math.floor(minY * SS)), yb = Math.min(H - 1, Math.ceil(maxY * SS));
  const n = pts.length;
  for (let py = ya; py <= yb; py++) {
    const gy = (py + 0.5) / SS;
    for (let px = xa; px <= xb; px++) {
      const gx = (px + 0.5) / SS;
      let inside = false;
      for (let i = 0, j = n - 1; i < n; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > gy) !== (yj > gy) && gx < ((xj - xi) * (gy - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) blend(px, py, rgb, alpha);
    }
  }
}

function strokeSeg(x0: number, y0: number, x1: number, y1: number, wdt: number, rgb: [number, number, number], alpha = 1) {
  const pad = wdt / 2 + 2;
  const xa = Math.max(0, Math.floor((Math.min(x0, x1) - pad) * SS));
  const xb = Math.min(W - 1, Math.ceil((Math.max(x0, x1) + pad) * SS));
  const ya = Math.max(0, Math.floor((Math.min(y0, y1) - pad) * SS));
  const yb = Math.min(H - 1, Math.ceil((Math.max(y0, y1) + pad) * SS));
  const dx = x1 - x0, dy = y1 - y0;
  const len2 = dx * dx + dy * dy || 1;
  for (let py = ya; py <= yb; py++) {
    for (let px = xa; px <= xb; px++) {
      const gx = (px + 0.5) / SS, gy = (py + 0.5) / SS;
      let t = ((gx - x0) * dx + (gy - y0) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const ex = gx - (x0 + t * dx), ey = gy - (y0 + t * dy);
      if (ex * ex + ey * ey <= (wdt / 2) * (wdt / 2)) blend(px, py, rgb, alpha);
    }
  }
}

function strokePath(pts: Pt[], wdt: number, color: string, alpha = 1, closed = false) {
  const rgb = hex(color);
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    strokeSeg(a[0], a[1], b[0], b[1], wdt, rgb, alpha);
  }
}

function ellipsePts(cx: number, cy: number, rx: number, ry: number, rot = 0, n = 48): Pt[] {
  const pts: Pt[] = [];
  const cos = Math.cos(rot), sin = Math.sin(rot);
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const ex = Math.cos(t) * rx, ey = Math.sin(t) * ry;
    pts.push([cx + ex * cos - ey * sin, cy + ex * sin + ey * cos]);
  }
  return pts;
}

function cubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n = 20): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    pts.push([
      u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
      u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
    ]);
  }
  return pts;
}

// deterministic scatter
let seed = 1234567;
function rnd() {
  seed = (seed * 1103515245 + 12345) & 0x7fffffff;
  return seed / 0x7fffffff;
}

// --- palette ---
const INK = "#33241A";
const WALL = "#F5C86B";
const WALL_LO = "#EFB654";
const FLOOR = "#B97A4A";
const FLOOR_DK = "#9C6238";
const RUG = "#C65D4E";
const RUG_IN = "#DB7E66";
const SOFA = "#2E8B84";
const SOFA_DK = "#1F6B66";
const SOFA_LT = "#3FA39A";
const FUR = "#E8A33D";
const FUR_DK = "#C67F26";
const FUR_LT = "#F7E3B8";
const EAR = "#B06E1E";
const FLUFF = "#FFFFFF";
const FLUFF_SH = "#DCE9EC";
const TEAR = "#17423F";

// puffy stuffing cluster
function puff(cx: number, cy: number, r: number) {
  fillEllipse(cx, cy, r * 1.15, r * 0.9, FLUFF_SH);
  const blobs: [number, number, number][] = [
    [-0.55, 0.15, 0.62], [0.5, 0.2, 0.58], [0, -0.35, 0.7], [-0.25, 0.35, 0.6], [0.3, -0.1, 0.65],
  ];
  for (const [ox, oy, s] of blobs) fillEllipse(cx + ox * r, cy + oy * r, r * s, r * s * 0.85, FLUFF);
  fillEllipse(cx - r * 0.3, cy - r * 0.35, r * 0.28, r * 0.18, "#FFFFFF");
}

function scene() {
  // wall + floor
  fillRect(0, 0, 1024, 726, WALL);
  fillRect(0, 560, 1024, 726, WALL_LO, 0.55);
  fillRect(0, 726, 1024, 1024, FLOOR);
  for (let i = 0; i < 5; i++) {
    const y = 760 + i * 56;
    strokePath([[0, y], [1024, y]], 4, FLOOR_DK, 0.7);
  }
  // baseboard
  fillRect(0, 700, 1024, 730, "#FFF3D6");
  strokePath([[0, 700], [1024, 700]], 5, INK, 0.85);
  // wall picture frames (background dressing, kept subtle)
  fillRoundRect(78, 96, 150, 118, 10, "#8A5A33");
  fillRoundRect(90, 108, 126, 94, 6, "#FBEFD2");
  fillEllipse(153, 150, 34, 26, SOFA);
  fillRoundRect(796, 96, 150, 118, 10, "#8A5A33");
  fillRoundRect(808, 108, 126, 94, 6, "#FBEFD2");
  fillEllipse(871, 150, 34, 26, RUG);

  // rug
  fillEllipse(512, 846, 440, 128, INK);
  fillEllipse(512, 842, 432, 122, RUG);
  fillEllipse(512, 842, 330, 86, RUG_IN);

  // soft shadow under sofa + dog
  fillEllipse(512, 800, 470, 90, "#000000", 0.14);
  fillEllipse(512, 856, 290, 62, "#000000", 0.18);

  // ---- sofa (behind dog) ----
  // backrest main mass
  fillRoundRect(96, 296, 832, 360, 60, INK);
  fillRoundRect(104, 304, 816, 344, 54, SOFA);
  // backrest cushion shading bands
  fillRoundRect(104, 304, 816, 90, 54, SOFA_LT, 0.7);
  // torn openings: dark interior + jagged flaps, left and right of dog
  const tearL: Pt[] = [[168, 380], [300, 356], [356, 430], [330, 540], [220, 576], [156, 500]];
  const tearR: Pt[] = [[856, 380], [724, 356], [668, 430], [694, 540], [804, 576], [868, 500]];
  fillPoly(tearL, TEAR);
  fillPoly(tearR, TEAR);
  strokePath(tearL, 8, INK, 1, true);
  strokePath(tearR, 8, INK, 1, true);
  // jagged rip spikes peeking past the stuffing so the tear reads at thumbnail size
  fillPoly([[150, 400], [120, 430], [158, 442], [132, 478], [176, 484], [168, 516], [206, 492], [196, 448]], INK);
  fillPoly([[874, 400], [904, 430], [866, 442], [892, 478], [848, 484], [856, 516], [818, 492], [828, 448]], INK);
  // torn flaps peeling outward
  fillPoly([[168, 380], [110, 420], [140, 470], [196, 430]], SOFA_DK);
  fillPoly([[856, 380], [914, 420], [884, 470], [828, 430]], SOFA_DK);
  // stuffing bursting from tears (behind dog, peeking out)
  puff(238, 452, 74);
  puff(786, 452, 74);
  puff(310, 520, 52);
  puff(714, 520, 52);
  // seat base
  fillRoundRect(120, 612, 784, 150, 34, INK);
  fillRoundRect(128, 620, 768, 134, 28, SOFA_DK);
  fillRoundRect(128, 620, 768, 44, 22, SOFA, 0.85);
  // arms
  fillRoundRect(58, 452, 150, 300, 56, INK);
  fillRoundRect(66, 460, 134, 284, 48, SOFA);
  fillRoundRect(66, 460, 134, 70, 34, SOFA_LT, 0.8);
  fillRoundRect(816, 452, 150, 300, 56, INK);
  fillRoundRect(824, 460, 134, 284, 48, SOFA);
  fillRoundRect(824, 460, 134, 70, 34, SOFA_LT, 0.8);

  // ---- tail (right side, curled on floor) ----
  const tail: Pt[] = [
    ...cubic([690, 800], [800, 830], [860, 790], [830, 730], 14),
    ...cubic([830, 730], [810, 700], [770, 700], [760, 740], 8),
    ...cubic([760, 740], [740, 790], [720, 800], [690, 800], 8),
  ];
  fillPoly(tail, FUR);
  strokePath(tail, 7, INK, 1, true);

  // ---- dog body: proud sitting pose ----
  // haunches
  fillEllipse(512, 786, 238, 178, INK);
  fillEllipse(512, 782, 228, 170, FUR);
  // torso rising to chest
  const torso: Pt[] = [
    [352, 860], [360, 640], [400, 470], [452, 392], [572, 392], [624, 470], [664, 640], [672, 860],
  ];
  fillPoly(torso, FUR);
  strokePath(torso, 8, INK, 1, true);
  // cream chest patch (narrower, tucked between the front legs)
  fillEllipse(512, 586, 76, 150, FUR_LT);
  strokePath(ellipsePts(512, 586, 76, 150), 6, INK, 0.9, true);
  // hind paws peeking at sides
  fillEllipse(326, 868, 58, 30, FUR);
  fillEllipse(698, 868, 58, 30, FUR);
  strokePath(ellipsePts(326, 868, 58, 30), 6, INK, 1, true);
  strokePath(ellipsePts(698, 868, 58, 30), 6, INK, 1, true);
  strokePath([[326, 858], [326, 876]], 4, INK, 0.8);
  strokePath([[698, 858], [698, 876]], 4, INK, 0.8);
  // front legs: straight columns framing the chest patch, proud stance
  fillRoundRect(410, 622, 64, 264, 26, INK);
  fillRoundRect(416, 628, 52, 252, 22, FUR);
  fillRoundRect(556, 622, 64, 264, 26, INK);
  fillRoundRect(562, 628, 52, 252, 22, FUR);
  // front paws
  fillEllipse(442, 884, 44, 26, FUR_LT);
  fillEllipse(582, 884, 44, 26, FUR_LT);
  strokePath(ellipsePts(442, 884, 44, 26), 6, INK, 1, true);
  strokePath(ellipsePts(582, 884, 44, 26), 6, INK, 1, true);
  strokePath([[442, 878], [442, 896]], 4, INK, 0.8);
  strokePath([[582, 878], [582, 896]], 4, INK, 0.8);

  // ---- ears (floppy, behind head sides) ----
  const earL: Pt[] = [
    ...cubic([420, 210], [344, 228], [326, 340], [356, 446], 14),
    ...cubic([356, 446], [372, 484], [418, 482], [436, 446], 10),
    ...cubic([436, 446], [444, 360], [440, 280], [420, 210], 10),
  ];
  const earR: Pt[] = [
    ...cubic([604, 210], [680, 228], [698, 340], [668, 446], 14),
    ...cubic([668, 446], [652, 484], [606, 482], [588, 446], 10),
    ...cubic([588, 446], [580, 360], [584, 280], [604, 210], 10),
  ];
  fillPoly(earL, EAR);
  strokePath(earL, 8, INK, 1, true);
  fillPoly(earR, EAR);
  strokePath(earR, 8, INK, 1, true);
  // inner ear shading
  const earLi: Pt[] = [
    ...cubic([416, 250], [368, 268], [358, 360], [380, 438], 12),
    ...cubic([380, 438], [392, 462], [414, 460], [424, 434], 8),
    ...cubic([424, 434], [428, 360], [426, 300], [416, 250], 8),
  ];
  fillPoly(earLi, FUR_DK, 0.55);
  const earRi: Pt[] = [
    ...cubic([608, 250], [656, 268], [666, 360], [644, 438], 12),
    ...cubic([644, 438], [632, 462], [610, 460], [600, 434], 8),
    ...cubic([600, 434], [596, 360], [598, 300], [608, 250], 8),
  ];
  fillPoly(earRi, FUR_DK, 0.55);

  // ---- head ----
  fillEllipse(512, 300, 158, 142, INK);
  fillEllipse(512, 298, 150, 134, FUR);
  // forehead tuft
  fillPoly([[470, 176], [512, 142], [554, 176], [536, 196], [512, 178], [488, 196]], FUR_DK);
  // muzzle
  fillEllipse(512, 362, 98, 74, FUR_LT);
  strokePath(ellipsePts(512, 362, 98, 74), 7, INK, 1, true);
  // nose
  fillEllipse(512, 326, 36, 27, INK);
  fillEllipse(504, 318, 12, 8, "#FFFFFF", 0.85);
  // mouth: small self-satisfied smile, slightly off-center
  const mouth: Pt[] = cubic([512, 352], [516, 372], [536, 384], [562, 378], 12);
  strokePath(mouth, 6, INK);
  strokePath([[512, 352], [512, 366]], 6, INK);
  // tongue lolling to one side
  fillRoundRect(532, 374, 34, 44, 16, "#F28B9B");
  strokePath([[532, 374], [532, 402], [566, 402], [566, 374]], 5, INK, 0.9);

  // eyes cast sideways (to viewer's right) — "I did nothing"
  for (const ex of [454, 570]) {
    fillEllipse(ex, 290, 27, 24, "#FFFFFF");
    strokePath(ellipsePts(ex, 290, 27, 24), 6, INK, 1, true);
    fillEllipse(ex + 11, 293, 13, 14, INK);
    fillEllipse(ex + 7, 288, 4, 4, "#FFFFFF");
    // calm upper lid covering the top of the eye (less googly, more smug)
    const lid: Pt[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = Math.PI * (1.08 + (0.84 * i) / 12);
      lid.push([ex + Math.cos(t) * 27, 290 + Math.sin(t) * 24]);
    }
    fillPoly(lid, FUR);
    strokePath(lid, 5, INK, 1);
  }
  // raised brows (innocently arched, lifted high)
  strokePath(cubic([420, 246], [440, 228], [472, 226], [486, 240], 12), 9, INK);
  strokePath(cubic([538, 240], [552, 226], [584, 228], [604, 246], 12), 9, INK);

  // tilted halo — the single "innocent" signal
  const haloPts = ellipsePts(512, 128, 92, 27, -0.18, 56);
  strokePath(haloPts, 21, INK, 1, true);
  strokePath(haloPts, 13, "#FFD23F", 1, true);

  // ---- fluff on the dog (never over the face) ----
  puff(368, 234, 20); // stuck on top of the left ear, kept clear of the face
  puff(640, 520, 34); // right shoulder
  puff(372, 600, 28); // left flank

  // ---- scattered fluff + torn fabric on the floor ----
  const floorPuffs: [number, number, number][] = [
    [210, 800, 40], [150, 880, 32], [300, 920, 36], [760, 900, 38], [850, 820, 34],
    [660, 940, 30], [420, 950, 28], [120, 740, 26], [905, 740, 26],
  ];
  for (const [x, y, r] of floorPuffs) puff(x, y, r);
  // airborne fluff bits
  const airBits: [number, number, number][] = [
    [150, 300, 16], [880, 280, 15], [250, 200, 13], [790, 190, 13], [120, 470, 14], [910, 460, 14],
  ];
  for (const [x, y, r] of airBits) puff(x, y, r);
  // torn fabric scraps
  fillPoly([[180, 930], [260, 906], [292, 944], [220, 968]], SOFA);
  strokePath([[180, 930], [260, 906], [292, 944], [220, 968]], 6, INK, 1, true);
  fillPoly([[740, 952], [826, 928], [856, 964], [778, 986]], SOFA_DK);
  strokePath([[740, 952], [826, 928], [856, 964], [778, 986]], 6, INK, 1, true);
  // loose thread squiggles
  strokePath(cubic([300, 880], [330, 860], [352, 892], [382, 872], 12), 4, INK, 0.7);
  strokePath(cubic([700, 860], [728, 840], [750, 872], [778, 854], 12), 4, INK, 0.7);
}

// --- PNG encode ---
const crcTable: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c >>> 0;
}
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = crcTable[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  out.set([type.charCodeAt(0), type.charCodeAt(1), type.charCodeAt(2), type.charCodeAt(3)], 4);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function main() {
  scene();
  // downsample SSxSS -> OUT x OUT (box filter)
  const raw = new Uint8Array((OUT * 3 + 1) * OUT);
  for (let y = 0; y < OUT; y++) {
    const rowOff = y * (OUT * 3 + 1);
    raw[rowOff] = 0; // filter: none
    for (let x = 0; x < OUT; x++) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const i = (((y * SS + sy) * W) + (x * SS + sx)) * 4;
          r += buf[i]; g += buf[i + 1]; b += buf[i + 2];
        }
      }
      const o = rowOff + 1 + x * 3;
      const n = SS * SS;
      raw[o] = Math.round(r / n); raw[o + 1] = Math.round(g / n); raw[o + 2] = Math.round(b / n);
    }
  }
  const ihdr = new Uint8Array(13);
  const dv = new DataView(ihdr.buffer);
  dv.setUint32(0, OUT); dv.setUint32(4, OUT);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", new Uint8Array(0)),
  ]);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || path.join(process.cwd(), "output");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes)`);
}
main();
