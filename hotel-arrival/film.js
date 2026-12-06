// Fifty at Once — a group arrival in a Riyadh hotel lobby. Isometric People Scene, 1080x1920, five colours, no text.
// Built by tools/assemble.py: this file + people.part.js → film.js
import { Iso, TAU, clamp, lerp, seg, ss, eo, eio, hash } from './engine.js';

export const W = 1080, H = 1920, DUR = 15.0;
const CO = '#e95a54', NV = '#2a273c', BG = '#f2f0eb', GR = '#8f9793', PE = '#fbcdab';
const iso = new Iso(null, W, H);
const P = (x, y, z = 0) => iso.P(x, y, z);
function polyNow(g, pts3, col) { g.beginPath(); pts3.forEach((p, i) => { const s = P(p[0], p[1], p[2]); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.closePath(); g.fillStyle = col; g.fill(); }
const flatRect = (x0, y0, x1, y1, z, col, layer = -1) => iso.flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, col, { layer });
function linePart(g, pts, p, col, lw, dash) {
  let L = 0; const d = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); d.push(l); L += l; }
  let rem = L * p; g.save(); g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && rem > 0; i++) { const f = Math.min(1, rem / d[i - 1]); g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); rem -= d[i - 1]; }
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.stroke(); g.restore();
}
const keyLerp = (t, keys) => {
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], f = eio((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], f)); }
  return keys[keys.length - 1].slice(1);
};

// ---------- people (billboards in metres, back view, no faces, no hands) ----------
// f: { body: 'thobe'|'abaya'|'chef'|'porter'|'staff'|'kidb'|'kidg', head: 'ghutra'|'shemagh'|'hijab'|'hair'|'toque'|'cap', h }
function headwear(g, f, h, front) {
  const hy = -.885 * h, r = .068 * h;
  g.fillStyle = PE; g.fillRect(-.024 * h, -.85 * h, .048 * h, .05 * h);           // neck
  if (f.head === 'ghutra' || f.head === 'shemagh') {
    const cloth = f.head === 'shemagh' ? CO : BG;
    // drape from the crown over the shoulders and down the back
    g.beginPath(); g.moveTo(-r * 1.15, hy); g.quadraticCurveTo(-r * 1.25, hy - r * 1.25, 0, hy - r * 1.32); g.quadraticCurveTo(r * 1.25, hy - r * 1.25, r * 1.15, hy);
    g.lineTo(r * 1.7, -.72 * h); g.lineTo(0, -.6 * h); g.lineTo(-r * 1.7, -.72 * h); g.closePath();
    g.fillStyle = cloth; g.fill();
    if (front) { g.beginPath(); g.ellipse(0, hy + r * .1, r * .62, r * .82, 0, 0, TAU); g.fillStyle = PE; g.fill(); }
    if (f.head === 'shemagh') { // the red-and-white check
      g.save(); g.clip(); g.strokeStyle = BG; g.lineWidth = .012 * h;
      for (let i = -6; i <= 6; i++) { g.beginPath(); g.moveTo(i * .035 * h, -1.1 * h); g.lineTo(i * .035 * h + .4 * h, -.5 * h); g.stroke(); g.beginPath(); g.moveTo(i * .035 * h, -1.1 * h); g.lineTo(i * .035 * h - .4 * h, -.5 * h); g.stroke(); }
      g.restore();
    } else { // shade on the far side of the white cloth
      g.beginPath(); g.moveTo(r * .2, hy - r * 1.3); g.quadraticCurveTo(r * 1.25, hy - r * 1.25, r * 1.15, hy); g.lineTo(r * 1.7, -.72 * h); g.lineTo(r * .45, -.63 * h); g.closePath(); g.fillStyle = GR; g.fill();
    }
    // agal: two navy bands on the crown
    g.strokeStyle = NV; g.lineWidth = r * .16; g.beginPath(); g.ellipse(0, hy - r * .42, r * 1.08, r * .28, 0, 0, Math.PI); g.stroke();
    g.beginPath(); g.ellipse(0, hy - r * .66, r * 1.04, r * .26, 0, 0, Math.PI); g.stroke();
  } else if (f.head === 'hijab') {
    const c = f.scarf || NV;
    g.beginPath(); g.arc(0, hy, r * 1.12, Math.PI, 0); g.lineTo(r * 1.5, -.74 * h); g.quadraticCurveTo(0, -.66 * h, -r * 1.5, -.74 * h); g.closePath(); g.fillStyle = c; g.fill();
    if (front) { g.beginPath(); g.ellipse(0, hy + r * .15, r * .6, r * .78, 0, 0, TAU); g.fillStyle = PE; g.fill(); }
  } else {
    g.beginPath(); g.arc(0, hy, r, 0, TAU); g.fillStyle = front ? PE : NV; g.fill();
    if (front) { g.beginPath(); g.arc(0, hy - r * .35, r, Math.PI, 0); g.fillStyle = NV; g.fill(); }
    else { g.beginPath(); g.ellipse(-r * .86, hy + r * .1, r * .18, r * .3, 0, 0, TAU); g.fillStyle = PE; g.fill(); }
    if (f.long) { g.fillStyle = NV; g.beginPath(); g.roundRect(-r, hy, 2 * r, .14 * h, r * .5); g.fill(); }
    if (f.head === 'toque') { g.fillStyle = BG; g.beginPath(); g.roundRect(-r * .95, hy - r * 2.7, r * 1.9, r * 2.1, r * .5); g.fill(); g.beginPath(); g.ellipse(0, hy - r * 2.7, r * 1.2, r * .55, 0, 0, TAU); g.fill(); g.fillStyle = GR; g.fillRect(r * .3, hy - r * 2.5, r * .65, r * 1.9); }
    if (f.head === 'cap') { g.fillStyle = NV; g.beginPath(); g.arc(0, hy - r * .1, r * 1.05, Math.PI, 0); g.fill(); }
  }
}
export function drawPerson(g, f, s = {}) {
  const h = f.h, sw = s.walking ? Math.sin(s.phase) : 0, bob = s.walking ? Math.abs(Math.cos(s.phase)) * .012 * h : 0;
  g.save(); g.translate(0, -bob);
  const robe = f.body === 'thobe' || f.body === 'abaya' || f.body === 'kidb' || f.body === 'staff';
  const main = { thobe: BG, kidb: BG, abaya: NV, staff: NV, chef: BG, porter: GR, kidg: GR, uniform: NV }[f.body];
  const shade = { thobe: GR, kidb: GR, abaya: NV, staff: NV, chef: GR, porter: NV, kidg: NV, uniform: NV }[f.body];
  // feet / legs
  if (robe) {
    for (const k of [-1, 1]) { const fx = k * .045 * h + (k > 0 ? -sw : sw) * .06 * h; g.beginPath(); g.ellipse(fx, -.012 * h, .036 * h, .015 * h, 0, 0, TAU); g.fillStyle = NV; g.fill(); }
  } else {
    const leg = (hx, fx, col) => { g.beginPath(); g.moveTo(hx - .036 * h, -.5 * h); g.lineTo(hx + .036 * h, -.5 * h); g.lineTo(fx + .03 * h, -.02 * h); g.lineTo(fx - .03 * h, -.02 * h); g.closePath(); g.fillStyle = col; g.fill(); g.beginPath(); g.ellipse(fx, -.012 * h, .04 * h, .016 * h, 0, 0, TAU); g.fillStyle = NV; g.fill(); };
    const lc = f.body === 'kidg' ? PE : NV;
    leg(.042 * h, .046 * h - sw * .1 * h, lc); leg(-.042 * h, -.046 * h + sw * .1 * h, lc);
  }
  // arms (behind the body edges)
  const arm = (sx, rot, col) => { g.save(); g.translate(sx, -.79 * h); g.rotate(rot); g.fillStyle = col; g.beginPath(); g.roundRect(-.03 * h, 0, .06 * h, .33 * h, .03 * h); g.fill(); g.restore(); };
  const point = s.point || 0;
  arm(.13 * h, lerp(-sw * .2 + .05, -2.2, point), shade);
  // body
  const top = -.815 * h, bot = robe ? -.03 * h : f.body === 'kidg' ? -.36 * h : -.47 * h, wB = robe ? (f.body === 'abaya' ? .17 : .15) * h : f.body === 'kidg' ? .17 * h : .115 * h;
  g.beginPath(); g.moveTo(-.12 * h, top + .03 * h); g.quadraticCurveTo(-.12 * h, top, -.09 * h, top); g.lineTo(.09 * h, top); g.quadraticCurveTo(.12 * h, top, .12 * h, top + .03 * h); g.lineTo(wB, bot); g.lineTo(-wB, bot); g.closePath(); g.fillStyle = main; g.fill();
  if (shade !== main) { g.beginPath(); g.moveTo(.035 * h, top); g.lineTo(.09 * h, top); g.quadraticCurveTo(.12 * h, top, .12 * h, top + .03 * h); g.lineTo(wB, bot); g.lineTo(.045 * h, bot); g.closePath(); g.fillStyle = shade; g.fill(); }
  if (f.body === 'abaya') { g.fillStyle = PE; g.fillRect(-wB, bot - .018 * h, 2 * wB, .012 * h); } // gold trim at the hem
  if (f.body === 'chef') { g.fillStyle = NV; g.fillRect(-.115 * h, -.5 * h, .23 * h, .03 * h); g.fillRect(-.012 * h, -.5 * h, .024 * h, .09 * h); } // apron ties
  if (f.body === 'uniform') { g.fillStyle = PE; g.fillRect(-.12 * h, -.8 * h, .24 * h, .018 * h); g.fillRect(-.115 * h, -.5 * h, .23 * h, .016 * h); }
  if (f.body === 'staff') { g.fillStyle = PE; g.fillRect(-.14 * h, -.78 * h, .28 * h, .016 * h); }
  if (f.body === 'staff') { g.fillStyle = BG; g.fillRect(-.13 * h, -.52 * h, .26 * h, .022 * h); }
  arm(-.13 * h, sw * .2 - .05, main === NV ? NV : main);
  // carried plate stack (porter): held at the right hand, plates as ellipses
  if (s.carry) {
    const n = s.carry, px = .2 * h, py = -.52 * h;
    for (let i = 0; i < n; i++) { g.beginPath(); g.ellipse(px, py - i * .028 * h, .1 * h, .03 * h, 0, 0, TAU); g.fillStyle = i % 2 ? BG : GR; g.fill(); }
    if (s.tilt) { g.save(); g.translate(px - .05 * h, py - n * .028 * h); g.rotate(-s.tilt); g.beginPath(); g.ellipse(-.06 * h, 0, .1 * h, .03 * h, 0, 0, TAU); g.fillStyle = BG; g.fill(); g.restore(); }
  }
  headwear(g, f, h, s.front);
  g.restore();
}
function drawSeated(g, f, front) {
  const h = f.h || 1.75;
  g.save(); g.translate(0, .2 * h);    // sitting: shoulders about 1.2 m above the floor
  const main = { thobe: BG, abaya: NV, kidb: BG, kidg: GR }[f.body], shade = { thobe: GR, abaya: NV, kidb: GR, kidg: NV }[f.body];
  const top = -.815 * h, bot = -.45 * h;
  g.beginPath(); g.moveTo(-.12 * h, top + .03 * h); g.quadraticCurveTo(-.12 * h, top, -.09 * h, top); g.lineTo(.09 * h, top); g.quadraticCurveTo(.12 * h, top, .12 * h, top + .03 * h); g.lineTo(.13 * h, bot); g.lineTo(-.13 * h, bot); g.closePath(); g.fillStyle = main; g.fill();
  if (shade !== main && !front) { g.beginPath(); g.moveTo(.035 * h, top); g.lineTo(.09 * h, top); g.quadraticCurveTo(.12 * h, top, .12 * h, top + .03 * h); g.lineTo(.13 * h, bot); g.lineTo(.045 * h, bot); g.closePath(); g.fillStyle = shade; g.fill(); }
  headwear(g, f, h, front);
  g.restore();
}



// ---------- timeline: 100 bpm, beat 0.6 s ----------
export const K = { enter1: 4.0, hush: 4.8, tap: 5.0, lanes: 5.05, form0: 5.4, form1: 8.2, scan: 8.45, sign0: 9.0, sign1: 9.75, card: 9.85, serve0: 10.4, doors: 10.9, close: 14.2, pull0: 12.6, pull1: 13.6 };
export const SHOTS = [{ t: 0, name: 'the star' }, { t: 1.2, name: 'fifty arrive' }, { t: 4.8, name: 'hush' }, { t: 5.0, name: 'lanes light' }, { t: 8.2, name: 'close: scan, sign, key' }, { t: 10.6, name: 'the flow' }, { t: 12.6, name: 'pull back' }];

// ---------- the place ----------
const LANES = [6, 10, 14], PODY = 8.6, FRONT = 10.25, GAP = .8, ROOMX = 24, ROOMY = 26;
const ELEV = LANES.map(x => x - 1.25).concat([17.4]);
const MEN = i => ({ body: 'thobe', head: hash(i * 1.7) > .45 ? 'shemagh' : 'ghutra', h: 1.72 + hash(i) * .12 });
const WOMEN = i => ({ body: 'abaya', head: 'hijab', h: 1.6 + hash(i) * .1 });
const KIDS = i => (hash(i * 9.1) > .5 ? { body: 'kidb', head: 'hair', h: 1.05 + hash(i) * .2 } : { body: 'kidg', head: 'hair', long: 1, h: 1.0 + hash(i) * .2 });
// 50 guests: lane = i % 3, rank = floor(i / 3)
const GUESTS = Array.from({ length: 50 }, (_, i) => {
  const lane = i % 3, rank = Math.floor(i / 3), r = hash(i * 3.3 + 1);
  const f = r < .48 ? MEN(i) : r < .88 ? WOMEN(i) : KIDS(i);
  const sx = LANES[lane], sy = FRONT + rank * GAP;
  const px = 10 + (sx - 10) * .42 + (hash(i * 5.1) - .5) * 1.5, py = 17.3 + rank * .44 + (hash(i * 7.7) - .5) * .5;
  const ex = px + (hash(i * 2.9) - .5) * 2.5, ey = py + 7.5 + hash(i * 4.4) * 3;
  const t0 = hash(i * 6.1) * 1.3;
  return { i, f, lane, rank, sx, sy, px, py, ex, ey, t0 };
});
const STAFF = [{ body: 'staff', head: 'hijab', scarf: BG, h: 1.64 }, { body: 'uniform', head: 'ghutra', h: 1.76 }, { body: 'staff', head: 'hijab', scarf: BG, h: 1.62 }];
const BELL = { body: 'uniform', head: 'cap', h: 1.74 };

const servedAt = rank => K.serve0 + rank * .6;
function served(t) { let n = 0; while (servedAt(n) + .05 <= t && n < 20) n++; return n; }
// position of guest g at time t → [x, y, walking, alpha]
function guest(g, t) {
  const { sx, sy, px, py, ex, ey, t0, rank } = g;
  if (t < K.enter1) { const a = clamp((t - t0) / (K.enter1 - .2 - t0)); const f = eo(a); return [lerp(ex, px, f), lerp(ey, py, f), a > 0 && a < 1, 1]; }
  // lanes form: front ranks start first
  const fs = K.form0 + rank * .07, fe = Math.min(K.form1, fs + 2.4);
  if (t < fe) { const f = eio(seg(t, fs, fe)); return [lerp(px, sx, f), lerp(py, sy, f), t > fs && t < fe, 1]; }
  const ts = servedAt(rank);
  if (t < ts) { // in line, stepping forward as people ahead are served
    let ahead = 0; for (let r = 0; r < rank; r++) ahead += eio(seg(t, servedAt(r) + .05, servedAt(r) + .5));
    const y = sy - ahead * GAP, mv = Array.from({ length: rank }, (_, r) => t > servedAt(r) + .05 && t < servedAt(r) + .5).some(Boolean);
    return [sx, y, mv, 1];
  }
  // served: step left around the pod, then up to the lift
  const lx = sx - 1.25, d1 = .5, v = 2.4, d2 = (FRONT - .6) / v;
  if (t < ts + d1) { const f = ss(seg(t, ts, ts + d1)); return [lerp(sx, lx, f), FRONT, true, 1]; }
  if (t < ts + d1 + d2) { const f = seg(t, ts + d1, ts + d1 + d2); return [lx, lerp(FRONT, .6, f), true, 1]; }
  return [lx, .6, false, 0];
}

function floorAndWalls(t) {
  flatRect(-60, -60, 90, 90, -.01, PE);
  // marble grid
  iso.add(-1100, () => { const g = iso.g; g.save(); g.strokeStyle = BG; g.lineWidth = Math.max(1, iso.cam.k * .012);
    for (let i = 3; i < ROOMX + 8; i += 3) { g.beginPath(); g.moveTo(...P(i, 0)); g.lineTo(...P(i, ROOMY + 8)); g.stroke(); }
    for (let i = 3; i < ROOMY + 8; i += 3) { g.beginPath(); g.moveTo(...P(0, i)); g.lineTo(...P(ROOMX + 8, i)); g.stroke(); }
    g.restore(); }, -1);
  // the rug and its border
  iso.add(-990, () => { polyNow(iso.g, [[2.6, 9.6, .001], [17.4, 9.6, .001], [17.4, 30, .001], [2.6, 30, .001]], BG); polyNow(iso.g, [[2.95, 9.95, .002], [17.05, 9.95, .002], [17.05, 30, .002], [2.95, 30, .002]], GR); }, -1);
  // the eight-pointed star inlay at the heart of the rug
  iso.add(-500, () => {
    const g = iso.g, cx = 10, cy = 17, R = 3.4;
    const sq = (r, a0) => Array.from({ length: 4 }, (_, k) => [cx + Math.cos(a0 + k * TAU / 4) * r, cy + Math.sin(a0 + k * TAU / 4) * r, .003]);
    polyNow(g, sq(R, 0), BG); polyNow(g, sq(R, Math.PI / 4), BG);
    polyNow(g, sq(R * .9, 0), PE); polyNow(g, sq(R * .9, Math.PI / 4), PE);
    polyNow(g, sq(R * .55, Math.PI / 8), BG); polyNow(g, sq(R * .55, Math.PI / 8 + Math.PI / 4), BG);
    polyNow(g, Array.from({ length: 8 }, (_, k) => [cx + Math.cos(k * TAU / 8 + Math.PI / 8) * R * .28, cy + Math.sin(k * TAU / 8 + Math.PI / 8) * R * .28, .003]), CO);
  }, -1);
  // far walls: the lift wall (faces +y) with a lattice band, the window wall (faces +x)
  iso.add(-5e5, () => {
    const g = iso.g, Hh = 4.2, th = .3;
    polyNow(g, [[-th, -th, Hh], [ROOMX, -th, Hh], [ROOMX, 0, Hh], [0, 0, Hh], [0, ROOMY, Hh], [-th, ROOMY, Hh]], NV);
    polyNow(g, [[0, 0, 0], [ROOMX, 0, 0], [ROOMX, 0, Hh], [0, 0, Hh]], BG);
    polyNow(g, [[0, 0, 0], [0, ROOMY, 0], [0, ROOMY, Hh], [0, 0, Hh]], GR);
    // lattice (mashrabiya) band
    for (let x = .6; x < ROOMX - .3; x += .7) for (let row = 0; row < 2; row++) { const z = 3.1 + row * .45, cx = x + (row ? .35 : 0); polyNow(g, [[cx, 0, z], [cx + .25, 0, z + .2], [cx, 0, z + .4], [cx - .25, 0, z + .2]], PE); }
    // lifts
    const open = eo(seg(t, K.doors, K.doors + .5)) * (1 - eo(seg(t, K.close, K.close + .5)));
    for (const ex of ELEV) {
      polyNow(g, [[ex - .85, 0, 0], [ex + .85, 0, 0], [ex + .85, 0, 2.75], [ex - .85, 0, 2.75]], NV);
      const w = .7 * (1 - open * .92);
      polyNow(g, [[ex - .7, 0, 0], [ex - .7 + w, 0, 0], [ex - .7 + w, 0, 2.55], [ex - .7, 0, 2.55]], GR);
      polyNow(g, [[ex + .7 - w, 0, 0], [ex + .7, 0, 0], [ex + .7, 0, 2.55], [ex + .7 - w, 0, 2.55]], GR);
      polyNow(g, [[ex - .12, 0, 2.95], [ex + .12, 0, 2.95], [ex + .12, 0, 3.0], [ex - .12, 0, 3.0]], open > .1 ? CO : PE);
    }
    // arched windows on the window wall
    for (const wy of [5, 10, 15, 20]) { polyNow(g, [[0, wy, .4], [0, wy + 2, .4], [0, wy + 2, 3.2], [0, wy + 1, 3.75], [0, wy, 3.2]], PE); polyNow(g, [[0, wy + .96, .4], [0, wy + 1.04, .4], [0, wy + 1.04, 3.6], [0, wy + .96, 3.6]], NV); }
  }, 0);
  // potted palms
  for (const [px, py] of [[1.4, 3], [1.4, 23], [21.5, 2], [20.5, 12], [21, 22]]) {
    iso.box(px - .35, py - .35, 0, .7, .7, .6, [PE, NV, NV], { bias: -.3 });
    iso.bill(px, py, .6, gg => { gg.fillStyle = GR; for (let i = 0; i < 9; i++) { gg.save(); gg.rotate(-Math.PI / 2 + (i - 4) * .36); gg.beginPath(); gg.ellipse(.75, 0, .85, .17, 0, 0, TAU); gg.fill(); gg.restore(); } gg.fillStyle = NV; gg.fillRect(-.05, -.2, .1, .2); }, { r: 3, bias: .5 });
  }
}

function pods(t) {
  LANES.forEach((x, i) => {
    // order lighting: each pod outlined in turn when the lanes light
    iso.box(x - .8, PODY, 0, 1.6, .8, 1.05, [BG, NV, NV], { bias: -.5, decal: () => {} });
    iso.add(x + PODY + .4 + .6, () => { const g = iso.g; polyNow(g, [[x - .8, PODY + .8, .78], [x + .8, PODY + .8, .78], [x + .8, PODY + .8, .84], [x - .8, PODY + .8, .84]], PE); }, 1);
    const lt = K.lanes + i * .18, p = eo(seg(t, lt, lt + .25)), a = seg(t, lt + .7, lt + 1.0);
    if (p > 0 && a < 1) iso.add(1e5, () => { const s = [[x - .85, PODY - .05, 1.06], [x + .85, PODY - .05, 1.06], [x + .85, PODY + .85, 1.06], [x - .85, PODY + .85, 1.06], [x - .85, PODY - .05, 1.06]].map(q => P(...q)); linePart(iso.g, s, p, GR, Math.max(2, iso.cam.k * .05)); }, 2);
    // desk kit: scanner and tablet on every pod
    iso.box(x + .2, PODY + .45, 1.05, .34, .26, .07, [NV, NV, NV], { bias: -.2 });
    tablet(x - .4, PODY + .5, 1.05, i === 1 ? t : 0);
    // receptionist behind the pod, facing the guests
    const point = i === 1 ? eo(seg(t, K.tap - .25, K.tap)) * (1 - eo(seg(t, K.tap + .5, K.tap + .9))) : 0;
    iso.bill(x, PODY - .45, 0, gg => drawPerson(gg, STAFF[i], { front: true, point }), { r: 2.5 });
  });
  // the close-up actions at the centre pod
  const x = LANES[1];
  // passport (green) slides onto the scanner, the light sweeps
  const pp = eo(seg(t, K.scan - .35, K.scan)) * (1 - eo(seg(t, K.sign0 - .1, K.sign0 + .2)));
  if (pp > 0) iso.box(x + .22, lerp(PODY + 1.05, PODY + .47, pp), 1.12, .3, .22, .025, [GR, GR, NV], { bias: .5 });
  const sw = seg(t, K.scan, K.scan + .45);
  if (sw > 0 && sw < 1) iso.add(1e5, () => polyNow(iso.g, [[x + .2 + sw * .3, PODY + .43, 1.15], [x + .24 + sw * .3, PODY + .43, 1.15], [x + .24 + sw * .3, PODY + .73, 1.15], [x + .2 + sw * .3, PODY + .73, 1.15]], PE), 2);
  // key card (coral) slides across the desk to the guest
  const kc = eo(seg(t, K.card, K.card + .4)), gone = t > servedAt(0) + .15;
  if (t > K.card && !gone) iso.box(x + .55, lerp(PODY + .1, PODY + .62, kc), 1.05, .2, .13, .012, [CO, CO, CO], { bias: .6 });
}
// tablet on a stand, screen tilted toward the guest; the centre one is signed in coral
function tablet(cx, cy, z, t) {
  const Q = (u, v) => [cx + u * 1.5, cy + .12 - v * .6, z + .04 + v * 1.15];
  iso.add(cx + cy + z + .7, () => {
    const g = iso.g;
    polyNow(g, [Q(-.2, 0), Q(.2, 0), Q(.2, .3), Q(-.2, .3)], BG);
    polyNow(g, [Q(-.17, .03), Q(.17, .03), Q(.17, .27), Q(-.17, .27)], NV);
    const p = seg(t, K.sign0, K.sign1);
    if (p > 0) { // a signature: a looping stroke, never a letter
      const pts = []; for (let i = 0; i <= 60; i++) { const s = i / 60, u = lerp(-.13, .13, s), v = .15 + .055 * Math.sin(s * 18) * (1 - s * .4) + .03 * Math.sin(s * 5); pts.push(P(...Q(u, v))); }
      linePart(g, pts, p, CO, Math.max(1.5, iso.cam.k * .008));
    }
  });
}

// lanes: coral dashed lines and arrows grow ahead of the walkers
function lanes(t) {
  LANES.forEach((x, i) => {
    const lt = K.lanes + i * .18, p = eo(seg(t, lt, lt + .9)); if (p <= 0) return;
    iso.add(-400 + i, () => {
      const g = iso.g, lw = Math.max(3, iso.cam.k * .06), y0 = 25.5, y1 = FRONT - .25;
      linePart(g, [P(x, y0, .01), P(x, y1, .01)], p, CO, lw, [lw * 2.2, lw * 1.6]);
      if (p > .9) { const a = eo(seg(p, .9, 1)), s = .45 * a; polyNow(g, [[x, y1 - s * .9, .01], [x - s * .7, y1 + s * .3, .01], [x + s * .7, y1 + s * .3, .01]], CO); }
    }, -1);
  });
}

function crowd(t) {
  for (const g of GUESTS) {
    const [x, y, mv, a] = guest(g, t); if (a <= 0) continue;
    globalThis.__POS?.push({ i: g.i, k: 'w', x, y, a });
    iso.bill(x, y, 0, gg => drawPerson(gg, g.f, { walking: mv, phase: t * 7.6 + g.i * 1.3 }), { r: 2.5 });
  }
  // bellhops with luggage carts to the end lift
  [[9.4, 18.6], [10.3, 19.6]].forEach(([t0, x0], k) => {
    const dur = 4.2, f = seg(t, t0, t0 + dur); if (t > t0 + dur + .2) return;
    const x = lerp(x0, 17.4 + (k ? .45 : -.45), f), y = lerp(21, .9, f), mv = f > 0 && f < 1;
    if (y < 1.0 && t > t0 + dur) return;
    cart(x, y - 1.0, k);
    globalThis.__POS?.push({ i: 100 + k, k: 'w', x, y, a: 1 });
    iso.bill(x, y, 0, gg => drawPerson(gg, BELL, { walking: mv, phase: t * 7 + k }), { r: 2.5 });
  });
}
function cart(x, y, k) {
  iso.box(x - .45, y - .4, .18, .9, .8, .06, [PE, PE, PE], { bias: -.1 });
  for (const ox of [-.42, .38]) iso.box(x + ox, y + .32, .18, .05, .05, 1.5, [PE, PE, PE], { bias: -.6 });
  iso.box(x - .42, y + .32, 1.65, .85, .05, .05, [PE, PE, PE], { bias: -1.4 });
  const bags = k ? [[CO, .55], [GR, .4], [NV, .35]] : [[NV, .6], [CO, .38], [GR, .3]];
  let z = .24; bags.forEach(([c, h], j) => { iso.box(x - .34 + j * .04, y - .3 + j * .03, z, .68 - j * .08, .55 - j * .06, h, [c === NV ? GR : c, c, NV], { bias: -h / 2 }); z += h; });
}

function camera(t) {
  const [x, y, z, k] = keyLerp(t, [
    [0, 10, 17, 0, 150], [.5, 10, 17, 0, 150], [3.6, 10, 16.2, .8, 72], [4.8, 10, 16.4, .8, 78], [5.2, 10, 16.4, .8, 76],
    [7.8, 10, 15.6, .8, 60], [8.25, 9.85, 9.6, 1.1, 305], [10.35, 9.85, 9.65, 1.1, 318],
    [11.0, 10.4, 10.6, 1.0, 82], [K.pull0, 10.4, 9.4, 1.2, 66], [K.pull1, 11, 11.5, 1.4, 52], [DUR, 11, 11.5, 1.4, 52]]);
  return { x, y, z, k };
}

export function render(g, t) {
  iso.g = g; iso.cam = camera(t); iso.items = [];
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  floorAndWalls(t); lanes(t); pods(t); crowd(t);
  iso.flush();
}

export function events() {
  const ev = [];
  for (const g of GUESTS) for (let s = g.t0 + .1; s < K.enter1 - .2; s += .42 + hash(g.i) * .1) ev.push({ t: s, type: 'step', i: g.i });
  ev.push({ t: K.hush, type: 'hush' }, { t: K.tap, type: 'tap' });
  LANES.forEach((_, i) => ev.push({ t: K.lanes + i * .18, type: 'light', i }));
  ev.push({ t: K.form0, type: 'form' }, { t: K.scan - .35, type: 'passport' }, { t: K.scan, type: 'scan' });
  ev.push({ t: K.sign0, type: 'sign' }, { t: K.card, type: 'card' });
  for (let r = 0; r < 8; r++) ev.push({ t: servedAt(r), type: 'serve', r });
  ev.push({ t: K.doors, type: 'ding' }, { t: K.close, type: 'close' }, { t: 9.4, type: 'cart', k: 0 }, { t: 10.3, type: 'cart', k: 1 });
  return ev.sort((a, b) => a.t - b.t);
}
