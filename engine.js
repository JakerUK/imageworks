// Draws a thumbnail. A picture is a list of layers in a 1920 x 1080 space; every layer becomes a cached
// "sprite" (its pixels plus outline, shadow and glow), so moving things only re-stacks finished sprites.
const W = 1920, H = 1080;
const FONTS = { montserrat: ['Montserrat', 800], anton: ['Anton', 400], bebas: ['Bebas Neue', 400], archivo: ['Archivo Black', 400], oswald: ['Oswald', 700], poppins: ['Poppins', 800], spartan: ['League Spartan', 800], geist: ['Geist Bold', 700], bangers: ['Bangers', 400], luckiest: ['Luckiest Guy', 400], marker: ['Permanent Marker', 400] };
const BLENDS = [['source-over', 'Normal'], ['multiply', 'Multiply'], ['darken', 'Darken'], ['color-burn', 'Colour burn'], ['screen', 'Screen'], ['lighten', 'Lighten'], ['color-dodge', 'Colour dodge'], ['lighter', 'Add'], ['overlay', 'Overlay'], ['soft-light', 'Soft light'], ['hard-light', 'Hard light'], ['difference', 'Difference'], ['exclusion', 'Exclusion'], ['hue', 'Hue'], ['saturation', 'Saturation'], ['color', 'Colour'], ['luminosity', 'Luminosity']];
const assets = new Map(); // id -> { img, w, h, blob }
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rgba = (h, a) => `rgba(${rgb(h)},${a})`;
const TAU = Math.PI * 2;

/* ---------- pixels ---------- */
const canFilter = 'filter' in CanvasRenderingContext2D.prototype;
function blurred(src, r) {
  const out = canvas(src.width, src.height), g = out.getContext('2d');
  if (r < .3) { g.drawImage(src, 0, 0); return out; }
  if (canFilter) { g.filter = `blur(${r}px)`; g.drawImage(src, 0, 0); return out; }
  const f = Math.max(1, r / 1.5), small = canvas(src.width / f, src.height / f), s = small.getContext('2d');
  s.imageSmoothingQuality = g.imageSmoothingQuality = 'high';
  s.drawImage(src, 0, 0, small.width, small.height); g.drawImage(small, 0, 0, out.width, out.height); return out;
}
// light, contrast, hue, saturation, warmth, invert and punch (local contrast) in one pass
function graded(src, l, scale) {
  const { br = 0, co = 0, sa = 0, te = 0, cl = 0, bl = 0, hu = 0, inv = false } = l;
  if (br || co || sa || te || cl || hu || inv) {
    const g = src.getContext('2d'), im = g.getImageData(0, 0, src.width, src.height), d = im.data;
    const soft = cl ? blurred(src, 14 * scale).getContext('2d').getImageData(0, 0, src.width, src.height).data : null;
    const k = co < 0 ? 1 + co / 130 : 1 + co / 60, gain = 2 ** (br / 60), s = 1 + sa / 100, warm = te * .45, punch = cl / 90;
    const lut = new Float32Array(256); for (let i = 0; i < 256; i++) lut[i] = ((inv ? 255 - i : i) * gain - 128) * k + 128;
    const a = hu * Math.PI / 180, p = Math.cos(a) + (1 - Math.cos(a)) / 3, m = (1 - Math.cos(a)) / 3 - Math.sin(a) / Math.sqrt(3), n = (1 - Math.cos(a)) / 3 + Math.sin(a) / Math.sqrt(3);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let r = lut[d[i]] + warm, v = lut[d[i + 1]], b = lut[d[i + 2]] - warm;
      if (soft && soft[i + 3] > 8) { const e = (d[i] + d[i + 1] + d[i + 2] - soft[i] - soft[i + 1] - soft[i + 2]) / 3 * punch; r += e; v += e; b += e; }
      if (hu) { const x = r, y = v, z = b; r = x * p + y * m + z * n; v = x * n + y * p + z * m; b = x * m + y * n + z * p; }
      const y = .3 * r + .59 * v + .11 * b;
      d[i] = y + (r - y) * s; d[i + 1] = y + (v - y) * s; d[i + 2] = y + (b - y) * s;
    }
    g.putImageData(im, 0, 0);
  }
  return bl ? blurred(src, bl * scale) : src;
}
function silhouette(src, colour) {
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c;
}

/* ---------- text ---------- */
const ruler = canvas(1, 1).getContext('2d');
const fontOf = (l, size) => { const [n, w] = FONTS[l.font] || [l.font, 400]; return `${w} ${size}px "${n}", Impact, sans-serif`; };
const cased = (l, s) => (l.caps ? s.toUpperCase() : s);
// *stars* around words switch to the second colour; the stars themselves take no room
function lines(l) {
  ruler.font = fontOf(l, l.size); if ('letterSpacing' in ruler) ruler.letterSpacing = (l.ls || 0) + 'px';
  let at = 0, hi = false;
  return l.text.split('\n').map((raw) => {
    const segs = []; let x = 0, from = 0;
    const push = (to) => { if (to > from) { const t = cased(l, raw.slice(from, to)), w = ruler.measureText(t).width; segs.push({ t, hi, x, w, at: at + from, n: to - from }); x += w; } from = to + 1; };
    for (let i = 0; i < raw.length; i++) if (raw[i] === '*') { push(i); hi = !hi; }
    push(raw.length);
    const line = { segs, w: Math.max(0, x - (l.ls || 0)), at, n: raw.length }; at += raw.length + 1; return line;
  });
}
function fitText(l) {
  const ls = lines(l), p = l.box ? l.size * .22 : 0, w = Math.max(20, ...ls.map((x) => x.w)) + p * 2, h = ls.length * l.size * l.lh + p * 1.1;
  const dx = l.w ? (l.align === 'left' ? 1 : l.align === 'right' ? -1 : 0) * (w - l.w) / 2 : 0, a = (l.rot || 0) * Math.PI / 180;
  l.x += dx * Math.cos(a); l.y += dx * Math.sin(a); l.w = w; l.h = h;
}
const lineX = (l, line) => { const p = l.box ? l.size * .22 : 0; return l.align === 'left' ? p : l.align === 'right' ? l.w - p - line.w : (l.w - line.w) / 2; };
function caretAt(l, i) {
  const all = lines(l), n = Math.max(0, all.findIndex((x) => i <= x.at + x.n)), line = all[n]; let x = 0;
  for (const s of line.segs) { if (i >= s.at + s.n) x = s.x + s.w; else { if (i > s.at) x = s.x + ruler.measureText(s.t.slice(0, i - s.at)).width; break; } }
  return { x: lineX(l, line) + x, y: (l.box ? l.size * .12 : 0) + n * l.size * l.lh, h: l.size * l.lh };
}
function paintText(g, l) {
  const all = lines(l), lh = l.size * l.lh, top = l.box ? l.size * .12 : 0;
  if (l.box) { g.fillStyle = l.boxc; g.beginPath(); g.roundRect(0, 0, l.w, l.h, l.size * .1); g.fill(); }
  g.font = fontOf(l, l.size); if ('letterSpacing' in g) g.letterSpacing = (l.ls || 0) + 'px';
  g.textBaseline = 'alphabetic'; const cap = g.measureText('H').actualBoundingBoxAscent;
  const each = (fn) => all.forEach((line, i) => line.segs.forEach((s) => fn(s, lineX(l, line) + s.x, top + i * lh + (lh + cap) / 2)));
  if (l.ol) { g.lineJoin = 'round'; g.lineWidth = l.ol * 2; g.strokeStyle = l.olc; each((s, x, y) => g.strokeText(s.t, x, y)); }
  each((s, x, y) => {
    if (l.fade) { const f = g.createLinearGradient(0, y - cap, 0, y); f.addColorStop(.1, s.hi ? l.hic : l.c); f.addColorStop(1, l.c2); g.fillStyle = f; } else g.fillStyle = s.hi ? l.hic : l.c;
    g.fillText(s.t, x, y);
  });
}

/* ---------- shapes: drawn inside a w x h box, c = main colour, c2 = second colour, sw = line width ---------- */
const poly = (g, pts, w, h) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y * h)); g.closePath(); };
const star = (n, inner) => Array.from({ length: n * 2 }, (_, i) => { const r = i % 2 ? inner : .5, a = i * Math.PI / n - Math.PI / 2; return [.5 + r * Math.cos(a), .5 + r * Math.sin(a)]; });
const line = (g, l, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.bezierCurveTo(p[0] * l.w, p[1] * l.h, p[2] * l.w, p[3] * l.h, p[4] * l.w, p[5] * l.h) : g.moveTo(p[0] * l.w, p[1] * l.h))); g.stroke(); };
function arrow(g, l, pts) {
  line(g, l, pts); const e = pts[pts.length - 1], x = e[4] * l.w, y = e[5] * l.h, a = Math.atan2(y - e[3] * l.h, x - e[2] * l.w), n = l.sw * 2.1 + Math.min(l.w, 400) * .05;
  g.beginPath(); if (l.solid) { const q = n * 1.05, k = l.sw * .7; g.lineWidth = l.sw * .5; g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); for (const s of [-1, 1]) g.lineTo(x - Math.cos(a + s * .6) * q, y - Math.sin(a + s * .6) * q); g.closePath(); g.fillStyle = l.c; g.fill(); g.stroke(); g.lineWidth = l.sw; }
  else { g.moveTo(x - Math.cos(a - .7) * n, y - Math.sin(a - .7) * n); g.lineTo(x, y); g.lineTo(x - Math.cos(a + .7) * n, y - Math.sin(a + .7) * n); g.stroke(); }
}
const badge = (g, l, mark) => { g.beginPath(); g.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); g.fill(); g.strokeStyle = l.c2; g.lineWidth = Math.min(l.w, l.h) * .13; g.beginPath(); for (const m of mark) m.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * l.w, y * l.h)); g.stroke(); };
const glyph = (g, l, t) => { g.font = `400 ${l.h * 1.3}px "Luckiest Guy", Impact, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; const m = g.measureText(t); g.save(); g.translate(l.w / 2, l.h); const k = l.h / (m.actualBoundingBoxAscent + m.actualBoundingBoxDescent); g.scale(k, k); g.fillText(t, 0, -m.actualBoundingBoxDescent); g.restore(); };
const SHAPES = {
  // arrows
  straight: ['Arrow', (g, l) => arrow(g, l, [[0, .5], [.3, .5, .7, .5, 1, .5]]), 420, 120, 'line'],
  curve: ['Curved arrow', (g, l) => arrow(g, l, [[0, .1], [.35, -.1, .95, .1, 1, 1]]), 360, 260, 'line'],
  swoop: ['Swoop arrow', (g, l) => arrow(g, l, [[0, .75], [.2, 1.15, .75, 1.1, 1, 0]]), 420, 240, 'line'],
  loop: ['Loop arrow', (g, l) => arrow(g, l, [[0, .75], [.2, .35, .55, .1, .62, .5], [.68, .95, .38, 1.25, .38, .85], [.38, .5, .7, .25, 1, .15]]), 420, 190, 'line'],
  wiggle: ['Wiggle arrow', (g, l) => arrow(g, l, [[0, .5], [.12, -.15, .2, -.15, .3, .5], [.4, 1.15, .5, 1.15, .6, .5], [.7, -.1, .8, .1, 1, .5]]), 460, 160, 'line'],
  block: ['Block arrow', (g, l) => { const n = Math.min(.55, .6 * l.h / l.w); poly(g, [[0, .28], [1 - n, .28], [1 - n, 0], [1, .5], [1 - n, 1], [1 - n, .72], [0, .72]], l.w, l.h); g.fill(); }, 420, 260, 'fill'],
  // marks
  tick: ['Tick', (g, l) => badge(g, l, [[[.29, .52], [.44, .67], [.72, .36]]]), 180, 180, 'fill2', '#16a34a'],
  cross: ['Cross', (g, l) => badge(g, l, [[[.34, .34], [.66, .66]], [[.66, .34], [.34, .66]]]), 180, 180, 'fill2', '#ff3b3b'],
  bigx: ['Big X', (g, l) => { line(g, l, [[.02, .05], [.3, .3, .7, .75, .98, .96]]); line(g, l, [[.96, .03], [.7, .35, .3, .7, .04, .98]]); }, 380, 380, 'line', '#ff3b3b', 44],
  ring: ['Hand-drawn circle', (g, l) => line(g, l, [[.62, .04], [.25, -.05, 0, .2, 0, .52], [0, .85, .25, 1, .52, 1], [.82, 1, 1, .78, 1, .48], [1, .15, .72, .02, .36, .1]]), 420, 300, 'line', '#ff3b3b'],
  underline: ['Underline', (g, l) => { line(g, l, [[0, .35], [.3, .1, .7, .05, 1, .2]]); line(g, l, [[.12, .9], [.4, .6, .7, .55, .92, .65]]); }, 480, 60, 'line', '#ffd92e'],
  strike: ['Strike through', (g, l) => line(g, l, [[0, .9], [.3, .7, .7, .3, 1, .1]]), 480, 90, 'line', '#ff3b3b', 30],
  question: ['Question mark', (g, l) => glyph(g, l, '?'), 220, 340, 'fill', '#ffd92e'],
  exclaim: ['Exclamation mark', (g, l) => glyph(g, l, '!'), 110, 340, 'fill', '#ff3b3b'],
  // shapes
  rect: ['Rectangle', (g, l) => { g.beginPath(); g.roundRect(0, 0, l.w, l.h, Math.min(l.rad || 0, l.w / 2, l.h / 2)); g.fill(); }, 480, 270, 'box'],
  ellipse: ['Circle', (g, l) => { g.beginPath(); g.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); g.fill(); }, 320, 320, 'fill'],
  triangle: ['Triangle', (g, l) => { poly(g, [[.5, 0], [1, 1], [0, 1]], l.w, l.h); g.fill(); }, 320, 280, 'fill'],
  slant: ['Slanted panel', (g, l) => { poly(g, [[.18, 0], [1, 0], [.82, 1], [0, 1]], l.w, l.h); g.fill(); }, 640, 270, 'fill'],
  burst: ['Burst', (g, l) => { poly(g, star(16, .4), l.w, l.h); g.fill(); }, 360, 360, 'fill', '#ff3b3b'],
  star: ['Star', (g, l) => { poly(g, star(5, .21), l.w, l.h); g.lineWidth = l.w * .04; g.fill(); g.stroke(); }, 260, 260, 'fill', '#ffd92e'],
  bubble: ['Speech bubble', (g, l) => { const h = l.h * .8; g.beginPath(); g.roundRect(0, 0, l.w, h, Math.min(l.w, h) * .28); g.fill(); poly(g, [[.2, .7], [.42, .7], [.18, 1]], l.w, l.h); g.fill(); }, 460, 300, 'fill'],
  bolt: ['Lightning', (g, l) => { poly(g, [[.62, 0], [.05, .58], [.44, .58], [.3, 1], [.95, .38], [.54, .38]], l.w, l.h); g.fill(); }, 220, 320, 'fill', '#ffd92e'],
  play: ['Play button', (g, l) => { g.beginPath(); g.roundRect(0, 0, l.w, l.h, l.h * .27); g.fill(); g.fillStyle = l.c2; poly(g, [[.4, .27], [.4, .73], [.68, .5]], l.w, l.h); g.fill(); }, 320, 224, 'fill2', '#ff0033'],
  cursor: ['Cursor', (g, l) => { poly(g, [[.05, 0], [.05, .82], [.3, .62], [.47, 1], [.66, .92], [.5, .56], [.86, .55]], l.w, l.h); g.lineWidth = l.w * .09; g.strokeStyle = l.c2; g.stroke(); g.fill(); }, 190, 260, 'fill2', '#ffffff', 0, '#111111'],
};

/* ---------- backgrounds and light: c, c2 = colours, amt = strength 0-100, sz = size 0-100, ang = angle ---------- */
function rand(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
let clouds;
function noise() { // soft cloud, built once
  if (clouds) return clouds; const c = canvas(512, 288), g = c.getContext('2d'), r = rand(7);
  for (let o = 0; o < 6; o++) {
    const n = 3 * 2 ** o, t = canvas(n * 2, n * 1.2 + 1), q = t.getContext('2d'), im = q.createImageData(t.width, t.height);
    for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255; im.data[i + 3] = 255; }
    q.putImageData(im, 0, 0); g.globalAlpha = 1 / (2 ** (o + 1) - 1); g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, 512, 288);
  }
  const im = g.getImageData(0, 0, 512, 288), d = im.data;
  for (let i = 0; i < d.length; i += 4) { const v = Math.max(0, Math.min(1, (d[i] / 255 - .32) * 2.6)); d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = v * v * (3 - 2 * v) * 255; }
  g.putImageData(im, 0, 0); return (clouds = c);
}
const radial = (g, w, h, stops, r = .5, x = .5, y = .5) => { g.save(); g.translate(w * x, h * y); g.scale(w, h); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.fillStyle = f; g.fillRect(-x, -y, 1, 1); g.restore(); };
const FILLS = {
  solid: ['Plain colour', (g, l) => { g.fillStyle = l.c; g.fillRect(0, 0, l.w, l.h); }, { c: '#141414' }],
  linear: ['Gradient', (g, l) => { const a = l.ang * Math.PI / 180, x = Math.cos(a) * l.w / 2, y = Math.sin(a) * l.h / 2, f = g.createLinearGradient(l.w / 2 - x, l.h / 2 - y, l.w / 2 + x, l.h / 2 + y); f.addColorStop(0, l.c); f.addColorStop(1, l.c2); g.fillStyle = f; g.fillRect(0, 0, l.w, l.h); }, { c: '#7a2cff', c2: '#ff4d8d', ang: 35 }],
  radial: ['Spotlight', (g, l) => radial(g, l.w, l.h, [[0, l.c], [1, l.c2]], .25 + l.sz / 100), { c: '#3b3b46', c2: '#08080a', sz: 45 }],
  fade: ['Fade to colour', (g, l) => { const a = l.ang * Math.PI / 180, x = Math.cos(a) * l.w / 2, y = Math.sin(a) * l.h / 2, f = g.createLinearGradient(l.w / 2 + x, l.h / 2 + y, l.w / 2 - x, l.h / 2 - y); f.addColorStop(0, rgba(l.c, l.amt / 100)); f.addColorStop(.1 + l.sz / 112, rgba(l.c, 0)); g.fillStyle = f; g.fillRect(0, 0, l.w, l.h); }, { c: '#000000', ang: 90, amt: 90, sz: 60 }],
  vignette: ['Vignette', (g, l) => radial(g, l.w, l.h, [[0, rgba(l.c, 0)], [Math.min(.95, l.sz / 110), rgba(l.c, 0)], [1, rgba(l.c, l.amt / 100)]], .72), { c: '#000000', amt: 80, sz: 35 }],
  glow: ['Light glow', (g, l) => radial(g, l.w, l.h, [[0, rgba(l.c, l.amt / 100)], [.35, rgba(l.c, l.amt / 260)], [.7, rgba(l.c, l.amt / 1400)], [1, rgba(l.c, 0)]]), { c: '#ffd92e', amt: 80, blend: 'screen' }],
  rays: ['Light rays', (g, l) => { const n = 6 + Math.round(l.sz / 4), R = Math.hypot(l.w, l.h); g.save(); g.beginPath(); g.rect(0, 0, l.w, l.h); g.clip(); g.translate(l.w / 2, l.h / 2); g.rotate(l.ang * Math.PI / 180); const f = g.createRadialGradient(0, 0, 0, 0, 0, R / 2); f.addColorStop(0, rgba(l.c, l.amt / 100)); f.addColorStop(1, rgba(l.c, l.amt / 500)); g.fillStyle = f; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = TAU / n / 4; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - b) * R, Math.sin(a - b) * R); g.lineTo(Math.cos(a + b) * R, Math.sin(a + b) * R); g.fill(); } g.restore(); }, { c: '#ffffff', amt: 28, sz: 40, ang: 0 }],
  speed: ['Speed lines', (g, l) => { const r = rand(3), R = Math.hypot(l.w, l.h) / 2; g.save(); g.beginPath(); g.rect(0, 0, l.w, l.h); g.clip(); g.translate(l.w / 2, l.h / 2); g.fillStyle = rgba(l.c, l.amt / 100); for (let i = 0; i < 150; i++) { const a = r() * TAU, s = R * (.3 + l.sz / 160 + r() * .35), b = .003 + r() * .011; g.beginPath(); g.moveTo(Math.cos(a) * s, Math.sin(a) * s); g.lineTo(Math.cos(a - b) * R * 1.1, Math.sin(a - b) * R * 1.1); g.lineTo(Math.cos(a + b) * R * 1.1, Math.sin(a + b) * R * 1.1); g.fill(); } g.restore(); }, { c: '#ffffff', amt: 80, sz: 40 }],
  smoke: ['Smoke', (g, l) => { const n = noise(), z = 1 + (100 - l.sz) / 60, c = canvas(1024, 576), q = c.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(n, 0, 0, 512 / z, 288 / z, 0, 0, 1024, 576); q.globalCompositeOperation = 'source-in'; q.fillStyle = l.c; q.fillRect(0, 0, 1024, 576); g.globalAlpha = l.amt / 100; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, l.w, l.h); g.globalAlpha = 1; }, { c: '#8a5cff', amt: 55, sz: 60, blend: 'screen' }],
  bokeh: ['Soft lights', (g, l) => { const r = rand(11); for (let i = 0; i < 46; i++) { const x = r() * l.w, y = r() * l.h, s = l.h * (.02 + r() * .001 * l.sz), a = l.amt / 100 * (.12 + r() * .5), f = g.createRadialGradient(x, y, 0, x, y, s), c = r() > .5 ? l.c : l.c2; f.addColorStop(0, rgba(c, a * .7)); f.addColorStop(.8, rgba(c, a)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(x - s, y - s, s * 2, s * 2); } }, { c: '#ffb347', c2: '#ff5fa2', amt: 60, sz: 60, blend: 'screen' }],
  grid: ['Grid', (g, l) => { const s = 30 + l.sz * 1.6; g.strokeStyle = rgba(l.c, l.amt / 100); g.lineWidth = 2; g.beginPath(); for (let x = l.w / 2 % s; x < l.w; x += s) { g.moveTo(x, 0); g.lineTo(x, l.h); } for (let y = l.h / 2 % s; y < l.h; y += s) { g.moveTo(0, y); g.lineTo(l.w, y); } g.stroke(); }, { c: '#ffffff', amt: 10, sz: 40 }],
  floor: ['Neon floor', (g, l) => { const y0 = l.h * .56; g.save(); g.beginPath(); g.rect(0, y0, l.w, l.h - y0); g.clip(); const f = g.createLinearGradient(0, y0, 0, l.h); f.addColorStop(0, rgba(l.c, l.amt / 700)); f.addColorStop(1, rgba(l.c, l.amt / 100)); g.strokeStyle = f; g.lineWidth = 4; g.beginPath(); const s = 40 + l.sz * 2; for (let i = -40; i <= 40; i++) { g.moveTo(l.w / 2 + i * s * .35, y0); g.lineTo(l.w / 2 + i * s * 3.2, l.h); } for (let i = 0; i < 16; i++) { const y = y0 + (l.h - y0) * (i / 15) ** 2.2; g.moveTo(0, y); g.lineTo(l.w, y); } g.stroke(); g.restore(); }, { c: '#ff3df0', amt: 90, sz: 50 }],
  dots: ['Half-tone dots', (g, l) => { const s = 14 + l.sz * .4, a = l.ang * Math.PI / 180, R = Math.abs(Math.cos(a)) * l.w + Math.abs(Math.sin(a)) * l.h; g.fillStyle = rgba(l.c, l.amt / 100); g.beginPath(); for (let j = 0, y = s / 2; y < l.h + s; y += s * .87, j++) for (let x = j % 2 ? s / 2 : 0; x < l.w + s; x += s) { const t = ((x - l.w / 2) * Math.cos(a) + (y - l.h / 2) * Math.sin(a)) / R + .5, r = s * .56 * Math.max(0, t * 1.25 - .3); if (r > .5) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); }, { c: '#000000', amt: 35, sz: 50, ang: 60 }],
  stripes: ['Stripes', (g, l) => { const s = 30 + l.sz * 2; g.save(); g.beginPath(); g.rect(0, 0, l.w, l.h); g.clip(); g.translate(l.w / 2, l.h / 2); g.rotate(l.ang * Math.PI / 180); g.fillStyle = rgba(l.c, l.amt / 100); for (let x = -2400; x < 2400; x += s * 2) g.fillRect(x, -2400, s, 4800); g.restore(); }, { c: '#000000', amt: 15, sz: 40, ang: 30 }],
  space: ['Stars', (g, l) => { const r = rand(5); for (let i = 0; i < 200 + l.sz * 6; i++) { const x = r() * l.w, y = r() * l.h, s = .7 + r() ** 6 * 5; g.fillStyle = rgba(l.c, l.amt / 100 * (.25 + r() * .75)); g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill(); } }, { c: '#ffffff', amt: 90, sz: 50 }],
  grain: ['Film grain', (g, l) => { const t = canvas(256, 256), q = t.getContext('2d'), im = q.createImageData(256, 256), r = rand(9); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255; im.data[i + 3] = l.amt * 1.6; } q.putImageData(im, 0, 0); const p = g.createPattern(t, 'repeat'), z = 1 + l.sz / 50; g.save(); g.scale(z, z); g.fillStyle = p; g.fillRect(0, 0, l.w / z, l.h / z); g.restore(); }, { amt: 30, sz: 30, blend: 'overlay' }],
};

/* ---------- empty photo slots in the starters ---------- */
function paintSlot(g, l) {
  const { w, h } = l; g.save();
  if (l.slot === 'person') {
    const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#d8d4e2'); f.addColorStop(1, '#8d879c'); g.fillStyle = f;
    g.beginPath(); g.ellipse(w / 2, h * .28, w * .21, h * .235, 0, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(w * .03, h); g.bezierCurveTo(w * .03, h * .68, w * .2, h * .59, w * .5, h * .59); g.bezierCurveTo(w * .8, h * .59, w * .97, h * .68, w * .97, h); g.fill();
  } else {
    const f = g.createLinearGradient(0, 0, w, h); f.addColorStop(0, l.tint || '#d8d4e2'); f.addColorStop(1, l.tint2 || '#9d97ab'); g.fillStyle = f;
    g.beginPath(); g.roundRect(0, 0, w, h, Math.min(l.rad || 0, w / 2, h / 2)); g.fill();
  }
  const s = Math.min(w, h) * .11, y = l.slot === 'person' ? h * .8 : h / 2; g.strokeStyle = l.slot === 'person' ? '#ffffffcc' : '#00000055'; g.lineWidth = s * .28; g.lineCap = 'round';
  g.beginPath(); g.moveTo(w / 2 - s, y); g.lineTo(w / 2 + s, y); g.moveTo(w / 2, y - s); g.lineTo(w / 2, y + s); g.stroke(); g.restore();
}

/* ---------- a layer's pixels ---------- */
function paint(g, l) {
  g.lineCap = g.lineJoin = 'round';
  if (l.type === 'text') paintText(g, l);
  else if (l.type === 'fill') FILLS[l.kind][1](g, l);
  else if (l.type === 'shape') { const s = SHAPES[l.kind]; g.fillStyle = g.strokeStyle = l.c; if (l.grad && s[4] !== 'line') { const f = g.createLinearGradient(0, 0, 0, l.h); f.addColorStop(0, l.c); f.addColorStop(1, l.gradc); g.fillStyle = f; } g.lineWidth = l.sw || 1; s[1](g, l); }
  else if (l.type === 'draw') { g.save(); g.scale(l.w / W, l.h / H); for (const s of l.strokes) stroke(g, s); g.restore(); }
  else if (l.type === 'image') {
    const a = assets.get(l.asset); if (!a) return paintSlot(g, l);
    g.save(); g.beginPath(); g.roundRect(0, 0, l.w, l.h, Math.min(l.rad || 0, l.w / 2, l.h / 2)); if (l.rad) g.clip();
    g.imageSmoothingQuality = 'high'; g.drawImage(a.img, ...l.src, 0, 0, l.w, l.h); g.restore();
  }
}
function stroke(g, s) {
  const p = s.p; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.s; g.strokeStyle = s.c; g.beginPath(); g.moveTo(p[0], p[1]);
  if (p.length < 6) g.lineTo(p[p.length - 2] + .01, p[p.length - 1]);
  else { let i = 2; for (; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p[i], p[i + 1]); }
  g.stroke();
}
const FREE = new Set(['x', 'y', 'rot', 'op', 'blend', 'name', 'hide', 'lock', 'fx', 'fy', 'id']);
function sprite(l, scale, cache) {
  const key = JSON.stringify(l, (k, v) => (FREE.has(k) ? undefined : v)) + scale, had = cache?.get(l.id); if (had?.key === key) return had;
  const line = l.type === 'shape' ? (l.sw || 0) * 2 + 30 : l.type === 'text' ? l.size * .3 : 0;
  const pad = Math.ceil((l.ol || 0) + (l.bl || 0) * 3 + line + Math.max((l.gl || 0) * 2.2, l.sh ? (l.shb || 0) * 1.6 + (l.shd || 0) : 0)) + (l.type === 'fill' ? 0 : 2);
  const w = (l.w + pad * 2) * scale, h = (l.h + pad * 2) * scale;
  let base = canvas(w, h), g = base.getContext('2d');
  g.scale(scale, scale); g.translate(pad, pad); paint(g, l);
  const m = l.mask && assets.get(l.mask);
  if (m) {
    g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high';
    const a = l.type === 'image' && assets.get(l.asset);
    if (a) { const kx = m.w / a.w, ky = m.h / a.h; g.drawImage(m.img, l.src[0] * kx, l.src[1] * ky, l.src[2] * kx, l.src[3] * ky, 0, 0, l.w, l.h); } else g.drawImage(m.img, 0, 0, l.w, l.h);
    g.globalCompositeOperation = 'source-over';
  }
  if (l.type === 'image' && l.asset) { const soft = graded(base, l, scale); if (soft !== base && !m) { base.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); base.getContext('2d').drawImage(soft, 0, 0); } else base = soft; } // a blurred photo keeps solid edges
  if (l.ol && l.type !== 'text') {
    const s = silhouette(base, l.olc), o = canvas(w, h), q = o.getContext('2d'), n = Math.min(64, 16 + l.ol * scale);
    for (const k of [1, .55]) for (let i = 0; i < n; i++) q.drawImage(s, Math.cos(i / n * TAU) * l.ol * scale * k, Math.sin(i / n * TAU) * l.ol * scale * k);
    q.drawImage(base, 0, 0); base = o;
  }
  if (l.gl || l.sh) {
    const o = canvas(w, h), q = o.getContext('2d'), far = w + 4000 * scale; q.shadowOffsetX = far;
    if (l.sh) { const a = (l.sha ?? 90) * Math.PI / 180; q.shadowColor = rgba(l.shc, l.sh / 100); q.shadowBlur = (l.shb || 0) * scale; q.shadowOffsetX = far + Math.cos(a) * (l.shd || 0) * scale; q.shadowOffsetY = Math.sin(a) * (l.shd || 0) * scale; q.drawImage(base, -far, 0); }
    if (l.gl) { q.shadowOffsetX = far; q.shadowOffsetY = 0; for (const [k, a] of [[2, .75], [1, .6], [.4, .5]]) { q.shadowColor = rgba(l.glc, a * (l.gls ?? 80) / 100); q.shadowBlur = l.gl * k * scale; q.drawImage(base, -far, 0); } }
    q.shadowColor = 'transparent'; q.drawImage(base, 0, 0); base = o;
  }
  const out = { key, c: base, pad, scale }; cache?.set(l.id, out); return out;
}
function place(g, l, scale) { g.setTransform(scale, 0, 0, scale, l.x * scale, l.y * scale); g.rotate((l.rot || 0) * Math.PI / 180); g.scale(l.fx ? -1 : 1, l.fy ? -1 : 1); }
// stack the layers onto a canvas; `scale` is output pixels per unit
function compose(c, layers, scale, { cache, slots = true, only } = {}) {
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  for (const l of layers) {
    if (l.hide || (only && !only(l)) || (!slots && l.type === 'image' && !l.asset)) continue;
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = l.blend || 'source-over';
    if (l.type === 'adjust') { const t = canvas(c.width, c.height); t.getContext('2d').drawImage(c, 0, 0); g.globalCompositeOperation = 'source-over'; g.drawImage(graded(t, l, scale), 0, 0); continue; }
    const s = sprite(l, scale, cache); place(g, l, scale); g.drawImage(s.c, -l.w / 2 - s.pad, -l.h / 2 - s.pad, s.c.width / scale, s.c.height / scale);
  }
}
