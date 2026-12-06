// The Real Cost of a Free Breakfast — Isometric People Scene, 1080x1920, strict five-colour palette, no text.
import { Iso, TAU, clamp, lerp, seg, ss, eo, eio, hash } from './engine.js';

export const W = 1080, H = 1920, DUR = 15.0;
const CO = '#e95a54', NV = '#2a273c', BG = '#f2f0eb', GR = '#8f9793', PE = '#fbcdab';
// three tones [top, +y face, +x face], always palette colours
const T_WALL = [NV, BG, GR], T_COUNTER = [BG, GR, NV], T_CHAIR = [GR, GR, NV], T_NAVY = [NV, NV, NV];
const T_PARA = [BG, GR, NV], T_BIN = [NV, GR, NV];

const iso = new Iso(null, W, H);

// ---------- timeline (100 bpm, beat 0.6 s) ----------
export const K = {
  lid0: .25, lid1: 1.9, glide: 2.7,
  porter0: 2.6, arrive: 4.2, scr: [4.2, 4.8, 5.4], overflow: 6.0,
  silence: 6.6, outline: 7.2, bar0: 7.8, bar1: 9.6, point: 9.0,
  light: [9.6, 9.9, 10.2, 10.5, 10.8, 11.1], plates: 11.4, back0: 11.4, back1: 12.0,
  gbar0: 11.4, gbar1: 12.0, lid: 12.0, bracket: 12.1, pull0: 12.6, pull1: 13.8,
};
export const SHOTS = [
  { t: 0, name: 'lid off' }, { t: 3.0, name: 'the plate to the bin' }, { t: 6.6, name: 'silence' },
  { t: 7.2, name: 'stand here' }, { t: 9.6, name: 'order lighting' }, { t: 12.6, name: 'pull back' },
];

// ---------- helpers ----------
const P = (x, y, z = 0) => iso.P(x, y, z);
function polyNow(g, pts3, col) { g.beginPath(); pts3.forEach((p, i) => { const s = P(p[0], p[1], p[2]); i ? g.lineTo(s[0], s[1]) : g.moveTo(s[0], s[1]); }); g.closePath(); g.fillStyle = col; g.fill(); }
const flatRect = (x0, y0, x1, y1, z, col, layer = 0, bias = 0) => iso.flat([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z, col, { layer, bias });
const keyLerp = (t, keys) => { // keys: [[t, v...]] eased between
  if (t <= keys[0][0]) return keys[0].slice(1);
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], f = eio((t - a[0]) / (b[0] - a[0])); return a.slice(1).map((v, j) => lerp(v, b[j + 1], f)); }
  return keys[keys.length - 1].slice(1);
};
const path = (t, keys) => { // linear walk between [t, x, y]; returns [x, y, moving, dirx, diry]
  if (t <= keys[0][0]) return [keys[0][1], keys[0][2], 0, 0, 0];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const a = keys[i - 1], b = keys[i], f = (t - a[0]) / (b[0] - a[0]); const mv = a[1] !== b[1] || a[2] !== b[2]; return [lerp(a[1], b[1], f), lerp(a[2], b[2], f), mv ? 1 : 0, b[1] - a[1], b[2] - a[2]]; }
  const l = keys[keys.length - 1]; return [l[1], l[2], 0, 0, 0];
};
function linePart(g, pts, p, col, lw, dash) { // screen polyline traced to fraction p
  let L = 0; const d = []; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); d.push(l); L += l; }
  let rem = L * p; g.save(); g.beginPath(); g.moveTo(...pts[0]);
  for (let i = 1; i < pts.length && rem > 0; i++) { const f = Math.min(1, rem / d[i - 1]); g.lineTo(lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)); rem -= d[i - 1]; }
  g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; if (dash) g.setLineDash(dash); g.stroke(); g.restore();
}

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
    g.fillStyle = NV; g.beginPath(); g.ellipse(0, hy - r * .78, r * 1.06, r * .3, 0, 0, TAU); g.fill();
    g.fillStyle = cloth; g.beginPath(); g.ellipse(0, hy - r * .8, r * .82, r * .12, 0, 0, TAU); g.fill();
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
  const main = { thobe: BG, kidb: BG, abaya: NV, staff: NV, chef: BG, porter: GR, kidg: GR }[f.body];
  const shade = { thobe: GR, kidb: GR, abaya: NV, staff: NV, chef: GR, porter: NV, kidg: NV }[f.body];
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

// ---------- the place ----------
const ROOM = 20;
const TRAYS = [3.4, 4.9, 6.4, 7.9, 9.4, 10.9];        // x of each chafing dish on the buffet (y 2.7)
const TABLES = []; for (const ty of [7, 14, 18.2]) for (const tx of [6, 10, 14, 18]) TABLES.push([tx, ty]);
const BIN = { x: 3.0, y: 8.55, w: .7, d: .7, h: .85 };
const BINC = [BIN.x + BIN.w / 2, BIN.y + BIN.d / 2];
// seated guests: [table index, side ('x' near +x, 'y' near +y, '-x', '-y' far), figure]
const MEN = (i, sh) => ({ body: 'thobe', head: sh ? 'shemagh' : 'ghutra', h: 1.76 + hash(i) * .08 });
const WOMEN = i => ({ body: 'abaya', head: 'hijab', h: 1.66 + hash(i) * .06 });
const SEATED = [];
TABLES.forEach(([tx, ty], i) => {
  if (i === 5) return;                                    // the family's table, seated below
  const r = hash(i * 7.3);
  if (r > .05) SEATED.push([i, 'x', hash(i * 3.1) > .45 ? MEN(i) : WOMEN(i)]);
  if (r > .22) SEATED.push([i, 'y', hash(i * 5.7) > .5 ? WOMEN(i + 9) : MEN(i + 9)]);
});
const FAMILY_T = 5;                                       // table (10, 14)
const FATHER = { body: 'thobe', head: 'ghutra', h: 1.8 }, MOTHER = { body: 'abaya', head: 'hijab', h: 1.68 };
const BOY = { body: 'kidb', head: 'hair', h: 1.15 }, GIRL = { body: 'kidg', head: 'hair', long: 1, h: 1.08 };
const MANAGER = { body: 'thobe', head: 'shemagh', h: 1.82 }, CHEF = { body: 'chef', head: 'toque', h: 1.76 };
const PORTER = { body: 'porter', head: 'cap', h: 1.72 }, WAITRESS = { body: 'staff', head: 'hijab', scarf: BG, h: 1.66 };
const BUFFET_GUESTS = [[3.9, MEN(41)], [5.6, WOMEN(42)], [7.2, MEN(43)], [8.7, WOMEN(44)]];

function floorAndWalls(t) {
  // exterior ground and the room floor (full bleed)
  flatRect(-60, -60, 80, 80, -.01, BG, -1);
  flatRect(0, 0, ROOM, ROOM, 0, PE, -1);
  // slab grid on the floor
  iso.add(-1e6, () => {
    const g = iso.g; g.save(); g.strokeStyle = BG; g.lineWidth = Math.max(1, iso.cam.k * .025);
    for (let i = 2; i < ROOM; i += 2) { const a = P(i, 0), b = P(i, ROOM), c = P(0, i), d = P(ROOM, i); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.moveTo(...c); g.lineTo(...d); g.stroke(); }
    g.restore();
  }, -1);
  // morning sun through the windows: pale light lying on the floor
  for (const wx of [6.5, 14.5]) iso.flat([[wx + .2, 0], [wx + 1.4, 0], [wx + 2.4, 3.2], [wx + 1.2, 3.2]], .002, BG, { layer: -1 });
  // far walls, full height, with windows (drawn first: nothing stands behind them)
  iso.add(-5e5, () => {
    const g = iso.g, Hh = 3.2, th = .25;
    polyNow(g, [[-th, -th, Hh], [ROOM, -th, Hh], [ROOM, 0, Hh], [0, 0, Hh], [0, ROOM, Hh], [-th, ROOM, Hh]], NV);   // cut top
    polyNow(g, [[0, 0, 0], [ROOM, 0, 0], [ROOM, 0, Hh], [0, 0, Hh]], BG);       // wall facing +y
    polyNow(g, [[0, 0, 0], [0, ROOM, 0], [0, ROOM, Hh], [0, 0, Hh]], GR);       // wall facing +x
    for (const wx of [2.5, 6.5, 10.5, 14.5]) { polyNow(g, [[wx, 0, .5], [wx + 1.6, 0, .5], [wx + 1.6, 0, 2.7], [wx, 0, 2.7]], PE); polyNow(g, [[wx + .76, 0, .5], [wx + .84, 0, .5], [wx + .84, 0, 2.7], [wx + .76, 0, 2.7]], NV); }
    for (const wy of [9.5, 13.5, 17]) { polyNow(g, [[0, wy, .5], [0, wy + 1.4, .5], [0, wy + 1.4, 2.7], [0, wy, 2.7]], PE); polyNow(g, [[0, wy + .66, .5], [0, wy + .74, .5], [0, wy + .74, 2.7], [0, wy + .66, 2.7]], NV); }
    polyNow(g, [[0, 5.4, 0], [0, 6.8, 0], [0, 6.8, 2.3], [0, 5.4, 2.3]], NV);    // kitchen door
  }, 0);
  // near parapet, cut low
  for (let i = 0; i < ROOM; i += 2) { iso.box(i, ROOM, 0, 2, .25, .55, T_PARA, { bias: -.2 }); iso.box(ROOM, i, 0, .25, 2, .55, T_PARA, { bias: -.2 }); }
  // palms outside, beyond the far walls
  for (const [px, py] of [[-3, 3], [-3.5, 11], [4, -3.4], [12, -3.2], [-2.8, 18], [19, -3.6]]) {
    iso.box(px - .12, py - .12, 0, .24, .24, 4.2, T_NAVY);
    iso.bill(px, py, 4.2, gg => { gg.fillStyle = GR; for (let i = 0; i < 7; i++) { gg.save(); gg.rotate(-Math.PI / 2 + (i - 3) * .42); gg.beginPath(); gg.ellipse(.9, 0, 1, .2, 0, 0, TAU); gg.fill(); gg.restore(); } }, { r: 5, bias: 3 });
  }
}

function buffet(t) {
  iso.box(2.6, 2.2, 0, 9.2, 1.0, .9, T_COUNTER, { bias: -.45 });
  // dallah station at the end
  iso.box(12.2, 2.2, 0, 1.4, 1.0, .9, T_COUNTER, { bias: -.45 });
  for (const [dx, c] of [[12.6, PE], [13.15, CO]]) {
    iso.prism(oct(dx, 2.7, .14), .9, .26, c, { sideColor: c, topColor: c });
    iso.prism(oct(dx, 2.7, .06), 1.16, .14, NV, { sideColor: NV, topColor: NV });
  }
  TRAYS.forEach((x, i) => {
    const lt = K.light[i], sw = seg(t, lt + .12, lt + .3);
    // order lighting: a green outline around the place first, then the swap
    if (t >= lt && t < lt + .55) {
      const p = eo(seg(t, lt, lt + .2)), a = 1 - seg(t, lt + .4, lt + .55);
      iso.add(1e5, () => { if (a <= 0) return; const s = [[x - .66, 2.3, .91], [x + .66, 2.3, .91], [x + .66, 3.1, .91], [x - .66, 3.1, .91], [x - .66, 2.3, .91]].map(q => P(...q)); iso.g.globalAlpha = 1; linePart(iso.g, s, p, a > .5 ? GR : GR, Math.max(2, iso.cam.k * .06)); }, 2);
    }
    if (sw < 1) { // big chafing dish, piled high
      const sc = 1 - eo(sw) * .6;
      iso.box(x - .55 * sc, 2.35, .9, 1.1 * sc, .7, .14 * sc, [BG, NV, NV], { bias: -.1 });
      const piles = 5;
      for (let j = 0; j < piles; j++) { const fx = x - .38 + j * .19, c = j % 3 === 0 ? [BG, PE, PE] : j % 3 === 1 ? [PE, PE, GR] : [GR, GR, NV]; iso.sphere(fx * sc + x * (1 - sc), 2.68 + (hash(j + i) - .5) * .2, 1.07, .13 * sc, c, { hi: false, squash: .8 }); }
    } else { // small bowl, a sensible portion
      const b = eo(seg(t, lt + .3, lt + .45));
      iso.box(x - .24, 2.48, .9, .48, .44, .12, [BG, GR, NV], { bias: -.1 });
      iso.sphere(x, 2.7, 1.05, .1 * (.6 + .4 * b), i % 2 ? [PE, PE, GR] : [BG, PE, PE], { hi: false, squash: .8 });
    }
  });
}
const oct = (cx, cy, r, n = 10) => { const p = []; for (let i = 0; i < n; i++) { const a = i / n * TAU; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return p; };

function tables(t) {
  const big = t < K.plates + .2, f = eo(seg(t, K.plates, K.plates + .3));
  TABLES.forEach(([tx, ty], i) => {
    iso.prism(oct(tx, ty, .16), 0, .72, NV, { sideColor: NV, topColor: NV });
    iso.prism(oct(tx, ty, .62, 12), .72, .05, [BG, GR, GR], { sideColor: GR, topColor: BG });
    // plates: big piles before the change, small portions after
    for (const [ox, oy] of [[.3, 0], [0, .3], [-.3, 0], [0, -.3]]) {
      iso.prism(oct(tx + ox, ty + oy, .13, 10), .77, .015, BG, { sideColor: GR, topColor: BG, bias: .02 });
      const r = lerp(.1, .05, f);
      iso.sphere(tx + ox, ty + oy, .8 + r * .4, r, (i + ox * 3) % 2 ? [PE, PE, GR] : [BG, PE, GR], { hi: false, squash: .75, bias: .05 });
    }
    // chairs: the near ones have a low back on the camera side
    for (const side of (i === FAMILY_T ? ['x', 'y', '-x', '-y'] : ['x', 'y'])) chair(tx, ty, side);
  });
}
function chairPos(tx, ty, side) { return side === 'x' ? [tx + .95, ty] : side === 'y' ? [tx, ty + .95] : side === '-x' ? [tx - .95, ty] : [tx, ty - .95]; }
function chair(tx, ty, side) {
  const [cx, cy] = chairPos(tx, ty, side);
  iso.box(cx - .2, cy - .2, 0, .4, .4, .42, T_CHAIR, { bias: -.21 });
  const bk = side === 'x' ? [cx + .18, cy - .22, .08, .44] : side === 'y' ? [cx - .22, cy + .18, .44, .08] : side === '-x' ? [cx - .26, cy - .22, .08, .44] : [cx - .22, cy - .26, .44, .08];
  iso.box(bk[0], bk[1], .42, bk[2], bk[3], .3, T_CHAIR, { bias: -.4 });
}
function seatedPeople(t) {
  const put = (ti, side, f) => { const [tx, ty] = TABLES[ti], [cx, cy] = chairPos(tx, ty, side), front = side[0] === '-'; iso.bill(cx, cy, 0, gg => drawSeated(gg, f, front), { bias: -.3 }); };
  for (const [ti, side, f] of SEATED) put(ti, side, f);
  if (t > 3.2) { put(FAMILY_T, 'x', FATHER); put(FAMILY_T, 'y', MOTHER); put(FAMILY_T, '-x', BOY); put(FAMILY_T, '-y', GIRL); }
}

// ---------- cast in motion ----------
const walker = (f, keys, t, extra = {}, id) => {
  const [x, y, mv] = path(t, keys);
  globalThis.__POS?.push({ i: id, k: 'w', x, y, a: 1 });
  iso.bill(x, y, 0, gg => drawPerson(gg, f, { walking: mv, phase: t * 7.5 + (id || 0), ...extra }), { r: 2.5 });
  return [x, y];
};
function cast(t) {
  // family arrives during the lid-off (walking up the room toward the buffet)
  if (t < 3.2) {
    walker(FATHER, [[.3, 12.4, 10.2], [3.0, 12.4, 5.4]], t, {}, 1);
    walker(MOTHER, [[.3, 13.1, 10.8], [3.0, 13.1, 6.0]], t, {}, 2);
    walker(BOY, [[.3, 12.7, 11.6], [3.0, 12.7, 6.8]], t, {}, 3);
    walker(GIRL, [[.3, 13.4, 11.9], [3.0, 13.4, 7.1]], t, {}, 4);
  }
  walker(WAITRESS, [[0, 12.0, 4.4]], t, {}, 5);
  BUFFET_GUESTS.forEach(([x, f], i) => walker(f, [[0, x, 3.95]], t, {}, 10 + i));
  // chef at the buffet, then follows the swaps along the counter
  walker(CHEF, [[0, 11.4, 3.9], [9.4, 11.4, 3.9], [11.4, 9.0, 3.9]], t, {}, 20);
  // porter: plates from the table to the bin, scrapes three times, then walks back up toward the kitchen
  const sc = K.scr, tilt = Math.max(...sc.map(s => Math.sin(Math.PI * seg(t, s - .1, s + .35)))) * .9;
  const n = t < sc[0] ? 4 : t < sc[1] ? 3 : t < sc[2] ? 2 : t < sc[2] + .4 ? 1 : 0;
  walker(PORTER, [[0, 6.6, 8.9], [K.porter0, 6.6, 8.9], [K.arrive, 4.15, 8.9], [5.85, 4.15, 8.9], [8.6, 4.15, 5.0]], t, { carry: n, tilt: t > 4 && t < 6 ? tilt : 0 }, 21);
  // manager walks in from the dining room and stands on the spot, then points at the buffet
  const point = eo(seg(t, K.point, K.point + .35)) * (1 - eo(seg(t, 11.0, 11.5)));
  walker(MANAGER, [[0, 9.2, 9.9], [5.0, 9.2, 9.9], [7.0, 4.65, 9.9]], t, { point }, 22);
}

// ---------- the cost: coins ----------
const SCRAPE_COINS = 8;
function coinDisc(x, y, z, r = .12, bias = .05) { iso.prism(oct(x, y, r, 10), z, .028, PE, { sideColor: CO, topColor: PE, bias }); }
const SPILL = Array.from({ length: 22 }, (_, i) => {
  const a = lerp(.1, 1.6, hash(i * 3.7)), d = lerp(.5, 2.2, hash(i * 1.9));
  return { t0: K.overflow + i * .022, x1: BINC[0] + .25 + Math.cos(a) * d, y1: BINC[1] + .2 + Math.sin(a) * d };
});
function bin(t) {
  const fill = clamp(.12 + .18 * K.scr.filter(s => t > s + .35).length + .4 * seg(t, K.scr[2] + .35, K.overflow + .2), 0, 1) * (1 - eo(seg(t, K.back0, K.back1)) * .7);
  const hot = seg(t, K.overflow - .2, K.overflow + .1) * (1 - seg(t, K.back1, K.back1 + .3));
  const lid = eo(seg(t, K.lid, K.lid + .35));
  const { x, y, w, d, h } = BIN, X = x + w, Y = y + d;
  iso.add(x + w / 2 + y + d / 2 + h / 2, () => {
    const g = iso.g, ins = .06, fz = .1 + fill * (h - .14);
    polyNow(g, [[x + ins, y + ins, fz], [X - ins, y + ins, fz], [X - ins, y + ins, h], [x + ins, y + ins, h]], NV);   // inner far walls
    polyNow(g, [[x + ins, y + ins, fz], [x + ins, Y - ins, fz], [x + ins, Y - ins, h], [x + ins, y + ins, h]], NV);
    polyNow(g, [[x + ins, y + ins, fz], [X - ins, y + ins, fz], [X - ins, Y - ins, fz], [x + ins, Y - ins, fz]], PE); // coin surface
    for (let i = 0; i < 6; i++) { const cx = lerp(x + .15, X - .15, hash(i * 2.3)), cy = lerp(y + .15, Y - .15, hash(i * 4.1)); const s = P(cx, cy, fz + .005), k = iso.cam.k; g.beginPath(); g.ellipse(s[0], s[1], .085 * k * .95, .085 * k * .55, 0, 0, TAU); g.strokeStyle = CO; g.lineWidth = Math.max(1, k * .012); g.stroke(); }
    polyNow(g, [[x, Y, 0], [X, Y, 0], [X, Y, h], [x, Y, h]], GR);         // +y face
    polyNow(g, [[X, y, 0], [X, Y, 0], [X, Y, h], [X, y, h]], NV);         // +x face
    const rim = hot > .5 ? CO : BG;
    polyNow(g, [[x, y, h], [X, y, h], [X, y + ins, h], [x, y + ins, h]], rim); polyNow(g, [[x, Y - ins, h], [X, Y - ins, h], [X, Y, h], [x, Y, h]], rim);
    polyNow(g, [[x, y, h], [x + ins, y, h], [x + ins, Y, h], [x, Y, h]], rim); polyNow(g, [[X - ins, y, h], [X, y, h], [X, Y, h], [X - ins, Y, h]], rim);
    if (lid > 0) { // lid slides on from the far side
      const off = (1 - lid) * -d;
      polyNow(g, [[x, y + off, h + .02], [X, y + off, h + .02], [X, Y + off, h + .02], [x, Y + off, h + .02]], BG);
      polyNow(g, [[X, y + off, h - .03], [X, Y + off, h - .03], [X, Y + off, h + .02], [X, y + off, h + .02]], GR);
    }
  });
  // mound above the rim while it overflows
  if (t > K.overflow - .3 && t < K.back1) { const m = eo(seg(t, K.overflow - .3, K.overflow)) * (1 - eo(seg(t, K.back0, K.back0 + .4))); if (m > .02) iso.sphere(BINC[0], BINC[1], h + .02, .3 * m, [PE, PE, CO], { hi: false, squash: .55, bias: .3 }); }
  // scraped food falls in as coins
  K.scr.forEach((s, j) => {
    for (let i = 0; i < SCRAPE_COINS; i++) {
      const t0 = s + .05 + i * .04, f = seg(t, t0, t0 + .32); if (f <= 0 || f >= 1) continue;
      const sx = 3.95, sy = 8.75 + hash(i + j * 9) * .3, z0 = 1.15;
      const x = lerp(sx, BINC[0] + (hash(i * 3 + j) - .5) * .3, f), yy = lerp(sy, BINC[1] + (hash(i * 5 + j) - .5) * .3, f), z = z0 + .25 * Math.sin(Math.PI * f) * (1 - f) - (z0 - .7) * f * f;
      coinDisc(x, yy, z, .1, .6);
    }
  });
  // spilled coins slide out across the floor, then slide back in
  const back = eo(seg(t, K.back0, K.back1));
  SPILL.forEach((c, i) => {
    if (t < c.t0) return;
    const f = eo(seg(t, c.t0, c.t0 + .45)) * (1 - back);
    if (back >= 1) return;
    const z = h * (1 - f) * (1 - f) + .02 + .25 * Math.sin(Math.PI * Math.min(1, f * 1.4)) * (1 - f);
    coinDisc(lerp(BINC[0], c.x1, f), lerp(BINC[1], c.y1, f), z, .12, .1);
  });
  // the last coin spins down in the silence
  if (t > K.silence - .3 && t < K.back0) {
    const cx = 4.15, cy = 10.55, ph = seg(t, K.silence - .3, K.outline - .08), flat = ph >= 1;
    if (flat) coinDisc(cx, cy, 0, .1, .1);
    else iso.bill(cx, cy, 0, gg => { const wob = Math.cos(t * lerp(20, 60, ph)) * (1 - ph * .85), tiltz = lerp(1, .15, ph * ph); gg.beginPath(); gg.ellipse(0, -.1 * tiltz, .1 * Math.max(.12, Math.abs(wob)), .1 * tiltz, 0, 0, TAU); gg.fillStyle = PE; gg.fill(); gg.lineWidth = .012; gg.strokeStyle = CO; gg.stroke(); }, { bias: .2 });
  }
}

// ---------- the rule on the floor: stand here, bars on the ground ----------
function floorMarks(t) {
  const lw = Math.max(3, iso.cam.k * .07);
  // stand here: a coral square drawn around the manager's feet
  const so = eo(seg(t, K.outline, K.outline + .5));
  if (so > 0) iso.add(-9e4, () => { const s = [[4.2, 9.45], [5.1, 9.45], [5.1, 10.35], [4.2, 10.35], [4.2, 9.45]].map(q => P(q[0], q[1], .01)); linePart(iso.g, s, so, CO, lw); }, 0);
  // the waste: a long coral bar grows from the bin out across the floor
  const bl = eo(seg(t, K.bar0, K.bar1));
  if (bl > 0) flatRect(4.0, 10.75, lerp(4.0, 12.6, bl), 11.2, .01, CO, 0, 1e3 - 1);
  // after the change: a short green bar beside it, a quarter of the length
  const gl = eo(seg(t, K.gbar0, K.gbar1));
  if (gl > 0) flatRect(4.0, 11.45, lerp(4.0, 6.15, gl), 11.9, .01, GR, 0, 1e3 - 1);
  // dashed bracket marking the difference
  const br = eo(seg(t, K.bracket, K.bracket + .5));
  if (br > 0) iso.add(-8e4, () => {
    const a = P(6.15, 12.15, .01), b = P(12.6, 12.15, .01), a0 = P(6.15, 11.95, .01), b0 = P(12.6, 11.35, .01);
    linePart(iso.g, [a0, a], 1, NV, lw * .5); linePart(iso.g, [b0, b], 1, NV, lw * .5);
    linePart(iso.g, [a, b], br, NV, lw * .5, [lw * 1.2, lw * 1.1]);
  }, 0);
}

// ---------- the lid: the roof flips on its far hinge, paper side up, and glides away ----------
function roof(t) {
  if (t > K.glide + .05) return;
  const th = eio(seg(t, K.lid0, K.lid1)) * Math.PI * .92, gl = eio(seg(t, K.lid1 - .3, K.glide));
  const Hh = 3.2, ox = -gl * 30, oz = gl * 14;
  const q = (x, y) => [x * Math.cos(th) + ox, y, Hh + x * Math.sin(th) + oz];
  const pts = [q(-.25, -.25), q(-.25, ROOM + .25), q(ROOM + .25, ROOM + .25), q(ROOM + .25, -.25)];
  iso.add(1e7, () => {
    const g = iso.g, up = Math.cos(th) > 0;
    polyNow(g, pts, up ? NV : BG);
    if (up) { // roof lights: a row of peach skylights on the navy roof
      for (const sx of [4, 9, 14]) for (const sy of [5, 10, 15]) polyNow(g, [q(sx, sy), q(sx + 1.4, sy), q(sx + 1.4, sy + .7), q(sx, sy + .7)], GR);
    }
  }, 3);
}

// ---------- camera ----------
function camera(t) {
  const [px, py] = path(t, [[0, 6.6, 8.9], [K.porter0, 6.6, 8.9], [K.arrive, 4.15, 8.9]]);
  if (t < 3.0) { const [x, y, z, k] = keyLerp(t, [[0, 10, 10, 3.2, 58], [.5, 10, 10, 3.2, 58], [2.9, 11.6, 6.4, 1.0, 118]]); return { x, y, z, k }; }
  if (t < 4.6) { const f = eio(seg(t, 3.0, 3.7)); const a = [11.6, 6.4, 1.0, 118], b = [px - .3, py + .3, .8, 150]; const [x, y, z, k] = a.map((v, i) => lerp(v, b[i], f)); const h = eio(seg(t, 4.0, 4.6)); return { x: lerp(x, 4.1, h), y: lerp(y, 9.3, h), z: lerp(z, .6, h), k: lerp(k, 175, h) }; }
  const [x, y, z, k] = keyLerp(t, [[4.6, 4.1, 9.3, .6, 175], [5.6, 4.1, 9.3, .6, 175], [6.4, 4.4, 9.6, .6, 165], [7.2, 4.4, 9.6, .6, 165], [9.5, 7.6, 10.4, .5, 118], [12.3, 7.6, 7.0, .6, 88], [K.pull0, 7.6, 7.0, .6, 88], [K.pull1, 9.6, 10.0, 1.0, 70], [DUR, 9.6, 10.0, 1.0, 70]]);
  return { x, y, z, k };
}

export function render(g, t) {
  iso.g = g; iso.cam = camera(t); iso.items = [];
  g.fillStyle = BG; g.fillRect(0, 0, W, H);
  floorAndWalls(t);
  buffet(t);
  tables(t);
  seatedPeople(t);
  floorMarks(t);
  bin(t);
  cast(t);
  roof(t);
  iso.flush();
}

// ---------- sound and cue events ----------
export function events() {
  const ev = [];
  ev.push({ t: K.lid0, type: 'lid' }, { t: K.lid1 - .3, type: 'whoosh' });
  [.6, 1.2, 1.8, 2.4].forEach(t => ev.push({ t, type: 'clink' }));
  K.scr.forEach(s => { ev.push({ t: s, type: 'scrape' }); for (let i = 0; i < SCRAPE_COINS; i++) ev.push({ t: s + .05 + i * .04 + .32, type: 'coin', i }); });
  ev.push({ t: K.overflow, type: 'overflow' });
  SPILL.forEach((c, i) => ev.push({ t: c.t0 + .45, type: 'coinfloor', i }));
  ev.push({ t: K.silence, type: 'spin' }, { t: K.outline - .08, type: 'coinflat' });
  ev.push({ t: K.outline, type: 'outline' }, { t: K.bar0, type: 'bar' }, { t: K.point, type: 'point' });
  K.light.forEach((t, i) => ev.push({ t, type: 'light', i }));
  ev.push({ t: K.back0, type: 'coinsback' }, { t: K.gbar0, type: 'gbar' }, { t: K.lid, type: 'binlid' }, { t: K.bracket, type: 'bracket' });
  // footsteps
  for (let t = K.porter0; t < K.arrive; t += .42) ev.push({ t, type: 'step', who: 'porter' });
  for (let t = 5.0; t < 7.0; t += .4) ev.push({ t, type: 'step', who: 'manager' });
  return ev.sort((a, b) => a.t - b.t);
}
