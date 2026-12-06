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

