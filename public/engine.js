// Draws a thumbnail. A picture is a list of layers in a W x H space; every layer becomes a cached
// "sprite" (its pixels plus outline, shadow and glow), so moving things only re-stacks finished sprites.
let W = 1920, H = 1080; const setSize = (w, h) => { W = Math.round(w); H = Math.round(h); };
const own = (l) => [l.W || 1920, l.H || 1080]; // the space a painted layer's strokes live in
const FONTS = { montserrat: ['Montserrat', 800], anton: ['Anton', 400], bebas: ['Bebas Neue', 400], archivo: ['Archivo Black', 400], oswald: ['Oswald', 700], poppins: ['Poppins', 800], spartan: ['League Spartan', 800], geist: ['Geist Bold', 700], marker: ['Permanent Marker', 400] };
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
// a plain average of the pixels within r, across then down. Colour is weighted by alpha so clear pixels add none
function boxed(src, r) {
  r = Math.round(r); const w = src.width, h = src.height, out = canvas(w, h), g = out.getContext('2d'); if (r < 1) { g.drawImage(src, 0, 0); return out; }
  const im = src.getContext('2d').getImageData(0, 0, w, h), d = im.data, n = 2 * r + 1;
  for (let i = 0; i < d.length; i += 4) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * d[i + 3] / 255;
  const line = new Uint8ClampedArray(Math.max(w, h) * 4);
  for (const [len, lines, step, next] of [[w, h, 4, w * 4], [h, w, w * 4, 4]]) for (let q = 0; q < lines; q++) for (let c = 0; c < 4; c++) {
    const at = q * next + c, v = (i) => d[at + Math.max(0, Math.min(len - 1, i)) * step]; let sum = 0; for (let i = -r; i <= r; i++) sum += v(i);
    for (let i = 0; i < len; i++) { line[i] = sum / n; sum += v(i + r + 1) - v(i - r); } for (let i = 0; i < len; i++) d[at + i * step] = line[i];
  }
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) for (let c = 0; c < 3; c++) d[i + c] = d[i + c] * 255 / d[i + 3];
  g.putImageData(im, 0, 0); return out;
}
// light, contrast, hue, saturation, warmth, invert and punch (local contrast) in one pass
function graded(src, l, scale) {
  const { br = 0, co = 0, sa = 0, te = 0, ti = 0, vi = 0, cl = 0, bl = 0, hu = 0, inv = false, lb = 0, lw = 255, lg = 1, cv, gms, gmh, gmb = 0, gmw = 100 } = l, lev = lb || lw < 255 || lg !== 1, map = (gms || gmh) && [rgb(gms || INK[0]), rgb(gmh || INK[1])];
  if (br || co || sa || te || ti || vi || cl || hu || inv || lev || cv || map) {
    const g = src.getContext('2d'), im = g.getImageData(0, 0, src.width, src.height), d = im.data;
    const soft = cl ? blurred(src, 14 * scale).getContext('2d').getImageData(0, 0, src.width, src.height).data : null;
    const k = co < 0 ? 1 + co / 130 : 1 + co / 60, gain = 2 ** (br / 60), s = 1 + sa / 100, warm = te * .45, punch = cl / 90;
    const lut = new Float32Array(256); const bend = cv && curve(cv); for (let i = 0; i < 256; i++) { let q = inv ? 255 - i : i; if (lev) q = 255 * Math.max(0, Math.min(1, (q - lb) / Math.max(1, lw - lb))) ** (1 / lg); if (bend) q = bend[Math.round(q)]; lut[i] = (q * gain - 128) * k + 128; }
    const tint = ti * .4;
    const a = hu * Math.PI / 180, p = Math.cos(a) + (1 - Math.cos(a)) / 3, m = (1 - Math.cos(a)) / 3 - Math.sin(a) / Math.sqrt(3), n = (1 - Math.cos(a)) / 3 + Math.sin(a) / Math.sqrt(3);
    for (let i = 0; i < d.length; i += 4) {
      if (!d[i + 3]) continue;
      let r = lut[d[i]] + warm, v = lut[d[i + 1]] - tint, b = lut[d[i + 2]] - warm;
      if (soft && soft[i + 3] > 8) { const e = (d[i] + d[i + 1] + d[i + 2] - soft[i] - soft[i + 1] - soft[i + 2]) / 3 * punch; r += e; v += e; b += e; }
      if (hu) { const x = r, y = v, z = b; r = x * p + y * m + z * n; v = x * n + y * p + z * m; b = x * m + y * n + z * p; }
      const y = .3 * r + .59 * v + .11 * b;
      const z = vi ? s * (1 + vi / 100 * (1 - Math.min(1, (Math.max(r, v, b) - Math.min(r, v, b)) / 160))) : s; d[i] = y + (r - y) * z; d[i + 1] = y + (v - y) * z; d[i + 2] = y + (b - y) * z;
      if (map) { const t = Math.max(0, Math.min(1, ((.3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]) / 2.55 - gmb) / Math.max(1, gmw - gmb))), [a, c] = map; for (let j = 0; j < 3; j++) d[i + j] = a[j] + (c[j] - a[j]) * t; }
    }
    g.putImageData(im, 0, 0);
  }
  if (l.pix) { const n = Math.max(1, l.pix * scale), t = canvas(src.width / n, src.height / n), q = canvas(src.width, src.height), g = q.getContext('2d'); t.getContext('2d').drawImage(src, 0, 0, t.width, t.height); g.imageSmoothingEnabled = false; g.drawImage(t, 0, 0, q.width, q.height); src = q; }
  if (bl) src = blurred(src, bl * scale);
  if (l.bx) src = boxed(src, l.bx * scale);
  if (l.mb) src = smear(src, 24, (g, t) => { const a = (l.mba || 0) * Math.PI / 180, d = l.mb * scale * t; g.translate(Math.cos(a) * d, Math.sin(a) * d); });
  if (l.zb) src = smear(src, 24, (g, t) => { const z = 1 + l.zb / 200 * (t + .5); g.translate(src.width / 2, src.height / 2); g.scale(z, z); g.translate(-src.width / 2, -src.height / 2); });
  if (l.shp || l.noi) { const g = src.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, src.width, src.height), d = im.data, f = l.shp ? blurred(src, Math.max(.6, 1.4 * scale)).getContext('2d').getImageData(0, 0, src.width, src.height).data : null, k = (l.shp || 0) / 50, n = (l.noi || 0) * 1.2, rnd = rand(3); for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const q = n ? (rnd() - .5) * n : 0; for (let j = i; j < i + 3; j++) d[j] = d[j] + (f && f[i + 3] > 8 ? (d[j] - f[j]) * k : 0) + q; } g.putImageData(im, 0, 0); }
  return src;
}
// the layer's box from `startsAt` percent across, averaged into square cells, ready to be drawn over
function cells(src, l, scale, pad, size, startsAt) {
  const cell = Math.max(1, size * scale), top = pad * scale, left = top + l.w * scale * (startsAt || 0) / 100, wide = top + l.w * scale - left, high = l.h * scale;
  const cols = Math.ceil(wide / cell - .01), rows = Math.ceil(high / cell - .01); if (cols < 1 || rows < 1) return;
  const t = canvas(cols, rows), s = t.getContext('2d', { willReadFrequently: true }); s.imageSmoothingQuality = 'high'; s.drawImage(src, left, top, cols * cell, rows * cell, 0, 0, cols, rows);
  const im = s.getImageData(0, 0, cols, rows), out = canvas(src.width, src.height), g = out.getContext('2d');
  g.drawImage(src, 0, 0); g.beginPath(); g.rect(left, top, wide, high); g.clip(); g.clearRect(left, top, wide, high);
  return { cell, left, top, cols, rows, im, s, t, out, g };
}
// the picture as a computer reads it: a grid of cells, each showing its own brightness from 0 to 255
function numbered(src, l, scale, pad) {
  const q = cells(src, l, scale, pad, l.num, l.numf); if (!q) return src;
  const { cell, left, top, cols, rows, out, g } = q, d = q.im.data, line = Math.max(.5, cell / 24);
  g.font = `700 ${cell * .42}px Consolas, Menlo, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const at = (j * cols + i) * 4; if (d[at + 3] < 100 && !l.whole) continue; // an overlay fills empty cells too
    const x = left + i * cell, y = top + j * cell, v = Math.round(.3 * d[at] + .59 * d[at + 1] + .11 * d[at + 2]);
    g.fillStyle = '#0b0d10'; g.fillRect(x, y, cell + .5, cell + .5);
    g.fillStyle = l.numg === false ? `rgb(${d[at]},${d[at + 1]},${d[at + 2]})` : `rgb(${v},${v},${v})`; g.fillRect(x + line / 2, y + line / 2, cell - line, cell - line);
    if (cell >= 7) { g.fillStyle = v > 140 ? '#000000' : '#ffffff'; g.fillText(v, x + cell / 2, y + cell / 2); }
  }
  return out;
}
// old-screen dots: each block is fully on or off, in a fixed 4 x 4 pattern that reads as shades from a distance
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function dithered(src, l, scale, pad) {
  const q = cells(src, l, scale, pad, l.dit, l.ditf); if (!q) return src;
  const { cell, left, top, cols, rows, im, s, t, out, g } = q, d = im.data;
  for (let i = 0, p = 0; p < cols * rows; p++, i += 4) {
    const on = (BAYER[(p / cols & 3) * 4 + (p % cols & 3)] + .5) * 16, v = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2];
    for (let c = 0; c < 3; c++) d[i + c] = (l.ditg === false ? d[i + c] : v) > on ? 255 : 0;
    d[i + 3] = d[i + 3] > 127 ? 255 : 0;
  }
  s.putImageData(im, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(t, left, top, cols * cell, rows * cell);
  return out;
}
// engraving: ink black with paper-white lines, a fine outline on every edge and hatching that swells with the light and bends with the shapes
function engraved(src, l, scale) {
  const w = src.width, h = src.height, read = (c) => c.getContext('2d').getImageData(0, 0, w, h).data, fine = read(blurred(src, Math.max(.6, scale))), near = read(blurred(src, Math.max(1.5, 3.5 * scale))), soft = read(blurred(src, Math.max(2, 14 * scale)));
  const out = canvas(w, h), g = out.getContext('2d'), im = g.createImageData(w, h), d = im.data, a = read(src), [ink, paper] = INK.map(rgb);
  const gap = Math.max(2, l.eng * scale), edge = (l.engo ?? 60) / 100 / Math.max(.35, Math.min(1, scale)), shade = (l.engs ?? 60) / 100, lum = (p, i) => .3 * p[i] + .59 * p[i + 1] + .11 * p[i + 2];
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    if (!a[i + 3]) continue;
    const line = Math.max(0, Math.min(1, (lum(fine, i) - lum(near, i) - 3) * edge / 14)); // only the lit side of an edge, so each is drawn once
    const from = Math.abs(((y + lum(soft, i) / 255 * gap * 5) % gap) - gap / 2), tone = Math.max(0, (lum(soft, i) * .3 + lum(fine, i) * .7 - 35) / 220) ** 2 * shade;
    const v = Math.max(line, tone > .02 ? Math.max(0, Math.min(1, tone * gap / 2 - from + .5)) : 0);
    for (let c = 0; c < 3; c++) d[i + c] = ink[c] + (paper[c] - ink[c]) * v; d[i + 3] = a[i + 3];
  }
  g.putImageData(im, 0, 0); return out;
}
// printed dots on a turned grid, bigger where the picture is darker
function halftoned(src, l, scale, pad) {
  const cell = Math.max(2, l.ht * scale), a = (l.hta ?? 45) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a), w = src.width, h = src.height, left = pad * scale + l.w * scale * (l.htf || 0) / 100;
  const px = blurred(src, cell / 3).getContext('2d').getImageData(0, 0, w, h).data, out = canvas(w, h), g = out.getContext('2d'), grey = l.htg !== false, far = Math.ceil(Math.hypot(w, h) / 2 / cell) * cell;
  g.drawImage(src, 0, 0); g.beginPath(); g.rect(left, 0, w - left, h); g.clip(); g.fillStyle = grey ? INK[1] : '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = INK[0];
  for (let v = -far; v <= far; v += cell) for (let u = -far; u <= far; u += cell) {
    const x = w / 2 + u * cos - v * sin, y = h / 2 + u * sin + v * cos; if (x < -cell || y < -cell || x > w + cell || y > h + cell) continue;
    const i = (Math.max(0, Math.min(h - 1, Math.round(y))) * w + Math.max(0, Math.min(w - 1, Math.round(x)))) * 4; if (px[i + 3] < 8) continue;
    const dark = 1 - (grey ? .3 * px[i] + .59 * px[i + 1] + .11 * px[i + 2] : Math.min(px[i], px[i + 1], px[i + 2])) / 255; if (dark < .02) continue;
    if (!grey) g.fillStyle = `rgb(${[0, 1, 2].map((c) => 255 - (255 - px[i + c]) / dark)})`; // strong enough that dot and paper mix back to the true colour
    g.beginPath(); g.arc(x, y, Math.sqrt(dark) * cell * (.564 + .15 * dark ** 4), 0, 7); g.fill(); // ink covers as much of the paper as the picture is dark
  }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(src, 0, 0); return out; // keep the layer's own shape
}
// line halftone: one line along each row, thick where the picture is dark and gone where it is light, in one flat colour
function lined(src, l, scale, pad) {
  const w = src.width, h = src.height, gap = Math.max(2, l.ln * scale), top = pad * scale, read = (c) => c.getContext('2d').getImageData(0, 0, w, h).data;
  const px = read(blurred(src, gap / 4)), a = read(src), out = canvas(w, h), g = out.getContext('2d'), im = g.createImageData(w, h), d = im.data;
  const lum = (j) => .3 * px[j] + .59 * px[j + 1] + .11 * px[j + 2], seen = new Uint32Array(256); let all = 0; for (let j = 0; j < px.length; j += 4) if (px[j + 3] > 200) { seen[Math.round(lum(j))]++; all++; }
  // the picture's own darkest and lightest become the ends, so a dim photo still reads
  const at = (part) => { let v = 0; for (let n = 0; v < 255 && (n += seen[v]) <= all * part; v++); return v; }, low = at(.02), span = Math.max(40, at(.98) - low), hard = 1 + (l.lnc ?? 20) / 100;
  const [ink, paper] = INK.map(rgb), line = l.lnw ? paper : ink, back = l.lnw ? ink : paper, bare = l.lnt === true;
  for (let y = 0, i = 0; y < h; y++) {
    const mid = top + (Math.floor((y - top) / gap) + .5) * gap, row = Math.max(0, Math.min(h - 1, Math.round(mid))) * w * 4, from = Math.abs(y + .5 - mid);
    for (let x = 0; x < w; x++, i += 4) {
      if (!a[i + 3]) continue; const j = row + x * 4;
      const t = Math.max(0, Math.min(1, ((lum(j) - low) / span - .5) * hard + .5));
      const wide = (px[j + 3] < 8 ? 0 : l.lnw ? t : 1 - t) * gap * .875, v = wide < .35 ? 0 : Math.max(0, Math.min(1, wide / 2 - from + .5));
      for (let c = 0; c < 3; c++) d[i + c] = bare ? line[c] : back[c] + (line[c] - back[c]) * v; d[i + 3] = a[i + 3] * (bare ? v : 1);
    }
  }
  g.putImageData(im, 0, 0); return out;
}
// breaking apart: square pieces that drift off, turn and shrink, more the further right they are
function shattered(src, l, scale, pad) {
  const size = Math.max(3, (l.brks || 40) * scale), far = l.brk * scale, top = pad * scale, end = top + l.w * scale, from = top + l.w * scale * (l.brkf ?? 40) / 100, rnd = rand(7);
  const out = canvas(src.width, src.height), g = out.getContext('2d');
  for (let y = top; y < top + l.h * scale - .5; y += size) for (let x = top; x < end - .5; x += size) {
    const [a, b, c, d] = [rnd(), rnd(), rnd(), rnd()], w = Math.min(size, end - x), h = Math.min(size, top + l.h * scale - y), k = Math.max(0, (x + size / 2 - from) / Math.max(1, end - from)) ** 1.6; // slow to start, so the edge has no hairline cracks
    if (k < .04 + c * .18) { g.drawImage(src, x, y, w + .6, h + .6, x, y, w + .6, h + .6); continue; }
    if (d < k * .3) continue; // a hole where a piece has already gone
    const q = 1 - k * d * .6; g.save(); g.translate(x + w / 2 + k * far * (.15 + a), y + h / 2 + (b - .5) * k * far); g.rotate((c - .5) * k * 2); g.drawImage(src, x, y, w, h, -w * q / 2, -h * q / 2, w * q, h * q); g.restore();
  }
  return out;
}
const ADJUSTS = ['br', 'co', 'sa', 'te', 'ti', 'vi', 'cl', 'bl', 'bx', 'hu', 'inv', 'lb', 'lw', 'lg', 'cv', 'pix', 'mb', 'zb', 'shp', 'noi', 'num', 'dit', 'brk', 'gms', 'gmh', 'gmb', 'gmw', 'eng', 'ht', 'ln'];
// effects of one kind sit under one name with a drop down: a new one joins a group here
const LOOKS = { stylise: ['Stylise', ['dit', 'ht', 'ln', 'eng', 'num', 'brk', 'pix']], blur: ['Blur', ['bl', 'bx', 'mb', 'zb']] }, GROUPED = Object.values(LOOKS).flatMap((g) => g[1]);
const INK = ['#121512', '#e9ece8']; // Gradient Map's starting colours: ink black and paper white
function smear(src, n, move) { const out = canvas(src.width, src.height), g = out.getContext('2d'); for (let i = 0; i < n; i++) { g.save(); g.globalAlpha = 1 / (i + 1); move(g, i / (n - 1) - .5); g.drawImage(src, 0, 0); g.restore(); } return out; }
function curve(p) { // smooth line through the points, as 256 values
  const n = p.length, out = new Float32Array(256), h = [], m = [], t = []; for (let i = 0; i < n - 1; i++) { h[i] = Math.max(1, p[i + 1][0] - p[i][0]); m[i] = (p[i + 1][1] - p[i][1]) / h[i]; } t[0] = m[0]; t[n - 1] = m[n - 2]; for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : 2 / (1 / m[i - 1] + 1 / m[i]);
  for (let x = 0; x < 256; x++) { if (x <= p[0][0]) { out[x] = p[0][1]; continue; } if (x >= p[n - 1][0]) { out[x] = p[n - 1][1]; continue; } let i = 0; while (x > p[i + 1][0]) i++; const s = (x - p[i][0]) / h[i], s2 = s * s, s3 = s2 * s; out[x] = Math.max(0, Math.min(255, (2 * s3 - 3 * s2 + 1) * p[i][1] + (s3 - 2 * s2 + s) * h[i] * t[i] + (3 * s2 - 2 * s3) * p[i + 1][1] + (s3 - s2) * h[i] * t[i + 1])); }
  return out;
}
function silhouette(src, colour) {
  const c = canvas(src.width, src.height), g = c.getContext('2d');
  g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height); return c;
}

/* ---------- text ---------- */
const ruler = canvas(1, 1).getContext('2d'); let fontTick = 0; // fontTick goes up when a font arrives, so text is measured again
// `runs` holds [length, style] pairs; a style can set c colour, font, z size against the layer's, b bold, i italic, u underline
const PLAIN = {};
function chars(l) { const out = []; for (const [n, st] of l.runs || []) for (let i = 0; i < n && out.length < l.text.length; i++) out.push(st); while (out.length < l.text.length) out.push(PLAIN); return out; }
function keepRuns(l, list) { const runs = []; let last; for (const st of list) { const k = JSON.stringify(st); if (k === last) runs[runs.length - 1][0]++; else { runs.push([1, st]); last = k; } } if (runs.some(([, st]) => Object.keys(st).length)) l.runs = runs; else delete l.runs; }
const fontOf = (l, st = PLAIN) => { const key = st.font || l.font, [n, w] = FONTS[key] || [key.replace(/^(sys|own):/, ''), 400]; return `${st.i ?? l.i ? 'italic ' : ''}${w} ${l.size * (st.z || 1)}px "${n}", Impact, sans-serif`; };
const cased = (l, s) => (l.caps ? s.toUpperCase() : s);
const spaced = (g, l) => { if ('letterSpacing' in g) g.letterSpacing = (l.ls || 0) + 'px'; };
const wide = (l, st, t) => { ruler.font = fontOf(l, st); spaced(ruler, l); return ruler.measureText(cased(l, t)).width; };
const WARPS = { arc: 'Arc', arch: 'Arch', bulge: 'Bulge', flag: 'Flag', rise: 'Rise' };
const laid = new WeakMap();
// where everything in a text layer goes: lines, their pieces, and how the warp bends each column
function layout(l) {
  const key = JSON.stringify([l.text, l.runs, l.font, l.size, l.lh, l.ls, l.caps, l.align, l.wrap, l.tall, l.box, l.warp, l.bend, l.i, fontTick]), had = laid.get(l); if (had?.key === key) return had;
  const st = chars(l), pad = l.box ? l.size * .22 : 0, room = l.wrap ? Math.max(l.size * .5, l.wrap - pad * 2) : Infinity, list = [];
  const pieces = (a, b) => { const segs = []; let x = 0; while (a < b) { let e = a + 1; while (e < b && st[e] === st[a]) e++; const t = l.text.slice(a, e), w = wide(l, st[a], t); segs.push({ t: cased(l, t), st: st[a], x, w, at: a, n: e - a }); x += w; a = e; } return { segs, w: x }; };
  let at = 0;
  for (const raw of l.text.split('\n')) {
    const end = at + raw.length; let a = at;
    for (;;) { // break at spaces when the text has a box
      let b = end; if (pieces(a, b).w > room) { b = a; for (let i = a + 1; i <= end; i++) if (i === end || l.text[i] === ' ') { if (pieces(a, i).w > room) break; b = i; } if (b === a) { b = a + 1; while (b < end && l.text[b] !== ' ' && pieces(a, b + 1).w <= room) b++; } }
      const p = pieces(a, b), z = Math.max(...(b > a ? st.slice(a, b) : [st[a - 1] || PLAIN]).map((q) => q.z || 1)); list.push({ ...p, w: Math.max(0, p.w - (l.ls || 0)), at: a, n: b - a, size: l.size * z }); if (b >= end) break; a = l.text[b] === ' ' ? b + 1 : b;
    }
    at = end + 1;
  }
  const w = l.wrap || Math.max(20, ...list.map((x) => x.w)) + pad * 2; let y = l.box ? l.size * .12 : 0;
  for (const n of list) { n.y = y; n.h = n.size * l.lh; y += n.h; n.x = l.align === 'left' ? pad : l.align === 'right' ? w - pad - n.w : (w - n.w) / 2; ruler.font = `${(FONTS[l.font] || [0, 400])[1]} ${n.size}px "${(FONTS[l.font] || [l.font.replace(/^(sys|own):/, '')])[0]}", Impact, sans-serif`; n.cap = ruler.measureText('H').actualBoundingBoxAscent; n.base = n.y + (n.h + n.cap) / 2; }
  const h = Math.max(y + (l.box ? l.size * .12 : 0), l.wrap && !l.warp ? l.tall || 0 : 0), bend = (l.warp && l.bend || 0) / 100, out = { key, list, w, h, ox: 0, oy: 0, W: w, H: h, col: null };
  if (bend) { // each column of the flat text gets a middle point, a turn and a stretch
    const m = h / 2, R = w / 2 / (bend * 1.5), COL = { arc: (t) => ({ x: R * Math.sin(t * bend * 1.5), y: m + R * (1 - Math.cos(t * bend * 1.5)), a: t * bend * 1.5, s: 1 }), arch: (t) => ({ x: t * w / 2, y: m + bend * w * .22 * t * t, a: 0, s: 1 }), bulge: (t) => ({ x: t * w / 2, y: m, a: 0, s: bend > 0 ? 1 + bend * (1 - t * t) : 1 / (1 - bend * (1 - t * t)) }), flag: (t) => ({ x: t * w / 2, y: m - bend * w * .12 * Math.sin(t * Math.PI), a: 0, s: 1 }), rise: (t) => ({ x: t * w / 2, y: m - bend * w * .18 * Math.sin(t * Math.PI / 2), a: 0, s: 1 }) }[l.warp] || ((t) => ({ x: t * w / 2, y: m, a: 0, s: 1 }));
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i <= 40; i++) { const q = COL(i / 20 - 1); for (const e of [-m, m]) { const X = q.x - Math.sin(q.a) * e * q.s, Y = q.y + Math.cos(q.a) * e * q.s; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
    out.col = (x) => { const q = COL(x / w * 2 - 1); return { ...q, x: q.x - x0, y: q.y - y0 }; }; out.W = x1 - x0; out.H = y1 - y0;
  }
  laid.set(l, out); return out;
}
function fitText(l) {
  const { W: w, H: h } = layout(l), dx = l.w ? (l.align === 'left' ? 1 : l.align === 'right' ? -1 : 0) * (w - l.w) / 2 : 0, dy = l.h && (l.pin || l.wrap) ? (h - l.h) / 2 : 0, a = (l.rot || 0) * Math.PI / 180;
  l.x += dx * Math.cos(a) - dy * Math.sin(a); l.y += dx * Math.sin(a) + dy * Math.cos(a); l.w = w; l.h = h;
}
const bent = (o, x, y) => { if (!o.col) return [x, y]; const q = o.col(x), e = (y - o.h / 2) * q.s; return [q.x - Math.sin(q.a) * e, q.y + Math.cos(q.a) * e]; };
const lineOf = (o, i) => { let n = 0; while (n < o.list.length - 1 && o.list[n + 1].at <= i) n++; return n; };
function flatX(l, line, i) { let x = 0; for (const s of line.segs) { if (i >= s.at + s.n) x = s.x + s.w; else { if (i > s.at) x = s.x + wide(l, s.st, l.text.slice(s.at, i)); break; } } return line.x + Math.min(x, line.w + Math.max(0, l.ls || 0)); }
function caretAt(l, i) { const o = layout(l), n = lineOf(o, i), line = o.list[n], x = flatX(l, line, i); return { a: bent(o, x, line.y + line.h * .06), b: bent(o, x, line.y + line.h * .94), line: n }; }
// the character gap nearest to a point in the layer
function gapAt(l, x, y, only) { const o = layout(l); let best = Infinity, at = 0; o.list.forEach((line, n) => { if (only !== undefined && n !== only) return; for (let i = line.at; i <= line.at + line.n; i++) { const [u, v] = bent(o, flatX(l, line, i), line.y + line.h / 2), d = (u - x) ** 2 + ((v - y) * 3) ** 2; if (d < best) { best = d; at = i; } } }); return at; }
function highlight(l, a, b) { const o = layout(l), out = []; for (const line of o.list) { const s = Math.max(a, line.at), e = Math.min(b, line.at + line.n); if (e < s || (e === s && !(a <= s && b > e && line.n === 0))) continue; const x0 = flatX(l, line, s), x1 = Math.max(flatX(l, line, e), x0 + 8), n = o.col ? 16 : 1, top = [], low = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; top.push(bent(o, x, line.y)); low.unshift(bent(o, x, line.y + line.h)); } out.push([...top, ...low]); } return out; }
function paintText(g, l) {
  const o = layout(l); if (!o.col) return flatText(g, l, o);
  const k = g.getTransform().a, m = Math.ceil((l.ol + l.size * .3) * k) / k, t = canvas((o.w + m * 2) * k, (o.h + m * 2) * k), q = t.getContext('2d'); q.scale(k, k); q.translate(m, m); q.lineCap = q.lineJoin = 'round'; flatText(q, l, o);
  const step = 1 / k, reach = (o.h / 2 + m); g.imageSmoothingQuality = 'high';
  for (let x = -m; x < o.w + m; x += step) { const c = o.col(x + step / 2), n = o.col(x + step * 1.5), far = Math.abs(n.a - c.a) * reach + Math.hypot(n.x - c.x, 0) + .7 * step; g.save(); g.translate(c.x, c.y); g.rotate(c.a); g.scale(1, c.s); g.drawImage(t, Math.round((x + m) * k), 0, 1, t.height, -far / 2, -reach, far, t.height / k); g.restore(); }
}
function flatText(g, l, o) {
  if (l.box) { g.fillStyle = l.boxc; g.beginPath(); g.roundRect(0, 0, o.w, o.h, l.size * .1); g.fill(); }
  g.textBaseline = 'alphabetic'; spaced(g, l); const each = (fn) => o.list.forEach((line) => line.segs.forEach((s) => { g.font = fontOf(l, s.st); fn(s, line.x + s.x, line.base, line); })), px1 = (s) => l.size * (s.st.z || 1);
  if (l.ol) { g.lineJoin = 'round'; g.strokeStyle = l.olc; each((s, x, y) => { g.lineWidth = l.ol * 2 + (s.st.b ?? l.b ? px1(s) * .045 : 0); g.strokeText(s.t, x, y); if (s.st.u ?? l.u) g.strokeRect(x, y + px1(s) * .09, s.w, px1(s) * .07); }); }
  each((s, x, y, line) => {
    const c = s.st.c || l.c; if (l.fade) { const f = g.createLinearGradient(0, y - line.cap, 0, y); f.addColorStop(.1, c); f.addColorStop(1, l.c2); g.fillStyle = f; } else g.fillStyle = c;
    g.fillText(s.t, x, y); if (s.st.b ?? l.b) { g.lineWidth = px1(s) * .045; g.strokeStyle = g.fillStyle; g.lineJoin = 'round'; g.strokeText(s.t, x, y); } if (s.st.u ?? l.u) g.fillRect(x, y + px1(s) * .09, s.w, px1(s) * .07);
  });
}

/* ---------- shapes: drawn inside a w x h box, c = main colour, c2 = second colour, sw = line width ---------- */
const poly = (g, pts, w, h) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * w, y * h)); g.closePath(); };
const line = (g, l, pts) => { g.beginPath(); pts.forEach((p, i) => (i ? g.bezierCurveTo(p[0] * l.w, p[1] * l.h, p[2] * l.w, p[3] * l.h, p[4] * l.w, p[5] * l.h) : g.moveTo(p[0] * l.w, p[1] * l.h))); g.stroke(); };
function arrow(g, l, pts) {
  line(g, l, pts); const e = pts[pts.length - 1], x = e[4] * l.w, y = e[5] * l.h, a = Math.atan2(y - e[3] * l.h, x - e[2] * l.w), n = l.sw * 2.1 + Math.min(l.w, 400) * .05;
  g.beginPath(); if (l.solid) { const q = n * 1.05, k = l.sw * .7; g.lineWidth = l.sw * .5; g.moveTo(x + Math.cos(a) * k, y + Math.sin(a) * k); for (const s of [-1, 1]) g.lineTo(x - Math.cos(a + s * .6) * q, y - Math.sin(a + s * .6) * q); g.closePath(); g.fillStyle = l.c; g.fill(); g.stroke(); g.lineWidth = l.sw; }
  else { g.moveTo(x - Math.cos(a - .7) * n, y - Math.sin(a - .7) * n); g.lineTo(x, y); g.lineTo(x - Math.cos(a + .7) * n, y - Math.sin(a + .7) * n); g.stroke(); }
}
const badge = (g, l, mark) => { g.beginPath(); g.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); g.fill(); g.strokeStyle = l.c2; g.lineWidth = Math.min(l.w, l.h) * .13; g.beginPath(); for (const m of mark) m.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * l.w, y * l.h)); g.stroke(); };
const label = (g, l, t, x, y, size, c, align = 'center') => { g.fillStyle = c; g.font = `800 ${size}px Montserrat, Arial, sans-serif`; g.textAlign = align; g.textBaseline = 'alphabetic'; const m = g.measureText('H').actualBoundingBoxAscent; g.fillText(t, x, y + m / 2); g.textAlign = 'left'; };
const pill = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); g.fill(); };
const star = (g, l, n, inner) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, r = i % 2 ? inner : 1; g.lineTo(l.w / 2 + Math.cos(a) * r * l.w / 2, l.h / 2 + Math.sin(a) * r * l.h / 2); } g.closePath(); g.fill(); };
// words inside a part, editable in Properties
const LABELS = { subscribe: 'Subscribe', live: 'LIVE', stamp: '12:34', search: 'how to', burst: 'NEW', tag: '$0', number: '1', versus: 'VS', banner: 'FREE', bubble: 'Wait, what?' };
const SHAPES = {
  straight: ['Arrow', (g, l) => arrow(g, l, [[0, .5], [.3, .5, .7, .5, 1, .5]]), 420, 120, 'line'],
  curve: ['Curved arrow', (g, l) => arrow(g, l, [[0, .1], [.35, -.1, .95, .1, 1, 1]]), 360, 260, 'line'],
  swoop: ['Swoop arrow', (g, l) => arrow(g, l, [[0, .75], [.2, 1.15, .75, 1.1, 1, 0]]), 420, 240, 'line'],
  loop: ['Loop arrow', (g, l) => arrow(g, l, [[0, .75], [.2, .35, .55, .1, .62, .5], [.68, .95, .38, 1.25, .38, .85], [.38, .5, .7, .25, 1, .15]]), 420, 190, 'line'],
  block: ['Block arrow', (g, l) => { const n = Math.min(.55, .6 * l.h / l.w); poly(g, [[0, .28], [1 - n, .28], [1 - n, 0], [1, .5], [1 - n, 1], [1 - n, .72], [0, .72]], l.w, l.h); g.fill(); }, 420, 260, 'fill'],
  tick: ['Tick', (g, l) => badge(g, l, [[[.29, .52], [.44, .67], [.72, .36]]]), 180, 180, 'fill2', '#16a34a'],
  cross: ['Cross', (g, l) => badge(g, l, [[[.34, .34], [.66, .66]], [[.66, .34], [.34, .66]]]), 180, 180, 'fill2', '#ff3b3b'],
  up: ['Up arrow', (g, l) => badge(g, l, [[[.5, .73], [.5, .29]], [[.31, .47], [.5, .28], [.69, .47]]]), 180, 180, 'fill2', '#16a34a'],
  down: ['Down arrow', (g, l) => badge(g, l, [[[.5, .27], [.5, .71]], [[.31, .53], [.5, .72], [.69, .53]]]), 180, 180, 'fill2', '#ff3b3b'],
  ring: ['Circle mark', (g, l) => line(g, l, [[.62, .04], [.25, -.05, 0, .2, 0, .52], [0, .85, .25, 1, .52, 1], [.82, 1, 1, .78, 1, .48], [1, .15, .72, .02, .36, .1]]), 420, 300, 'line', '#ff3b3b'],
  underline: ['Underline', (g, l) => { line(g, l, [[0, .35], [.3, .1, .7, .05, 1, .2]]); line(g, l, [[.12, .9], [.4, .6, .7, .55, .92, .65]]); }, 480, 60, 'line', '#ff3b3b'],
  fat: ['Big curved arrow', (g, l) => { g.beginPath(); g.moveTo(0, l.h * .1); g.bezierCurveTo(l.w * .45, -l.h * .05, l.w * .84, l.h * .12, l.w * .87, l.h * .56); g.lineTo(l.w, l.h * .54); g.lineTo(l.w * .76, l.h); g.lineTo(l.w * .46, l.h * .62); g.lineTo(l.w * .62, l.h * .6); g.bezierCurveTo(l.w * .58, l.h * .3, l.w * .35, l.h * .14, 0, l.h * .1); g.closePath(); g.fill(); }, 400, 360, 'fill', '#ff2d2d'],
  double: ['Two-way arrow', (g, l) => { const n = Math.min(.4, .55 * l.h / l.w); poly(g, [[0, .5], [n, 0], [n, .3], [1 - n, .3], [1 - n, 0], [1, .5], [1 - n, 1], [1 - n, .7], [n, .7], [n, 1]], l.w, l.h); g.fill(); }, 460, 200, 'fill'],
  strike: ['Brush cross', (g, l) => { line(g, l, [[.04, .06], [.35, .3, .7, .68, .97, .96]]); line(g, l, [[.95, .03], [.66, .32, .3, .66, .03, .97]]); }, 300, 300, 'line', '#ff2d2d', 46],
  check: ['Brush tick', (g, l) => line(g, l, [[.03, .55], [.15, .65, .28, .8, .36, .96], [.5, .62, .7, .28, .97, .04]]), 340, 280, 'line', '#22c55e', 46],
  marker: ['Highlighter', (g, l) => { g.globalAlpha = .75; poly(g, [[.01, .12], [.5, .04], [.99, .1], [1, .86], [.52, .95], [0, .9]], l.w, l.h); g.fill(); g.globalAlpha = 1; }, 520, 120, 'fill', '#ffe600'],
  spark: ['Surprise lines', (g, l) => { for (const [a, b] of [[-1, .1], [-.5, .02], [0, 0], [.5, .02], [1, .1]]) { const x = l.w / 2, y = l.h, q = a * .95, r0 = .5, r1 = 1 - b; g.beginPath(); g.moveTo(x + Math.sin(q) * r0 * l.w * .58, y - Math.cos(q) * r0 * l.h); g.lineTo(x + Math.sin(q) * r1 * l.w * .58, y - Math.cos(q) * r1 * l.h); g.stroke(); } }, 340, 220, 'line', '#ffd92e', 22],
  play: ['Play button', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h * .24); g.fillStyle = l.c2; poly(g, [[.4, .28], [.4, .72], [.68, .5]], l.w, l.h); g.fill(); }, 380, 266, 'fill2', '#ff0033'],
  subscribe: ['Subscribe button', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h); label(g, l, l.label, l.w / 2, l.h / 2, l.h * .36, l.c2); }, 460, 130, 'fill2', '#ff0033'],
  bar: ['Progress bar', (g, l) => { const y = l.h / 2, t = l.h * .3, at = l.w * .62; const c = l.c; g.fillStyle = '#ffffff70'; g.fillRect(0, y - t / 2, l.w, t); g.fillStyle = c; g.fillRect(0, y - t / 2, at, t); g.beginPath(); g.arc(at, y, l.h / 2, 0, TAU); g.fill(); }, 1920, 44, 'fill', '#ff0033'],
  stamp: ['Video length', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h * .16); label(g, l, l.label, l.w / 2, l.h / 2, l.h * .56, l.c2); }, 220, 96, 'fill2', '#111111'],
  live: ['Live badge', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h * .16); g.fillStyle = l.c2; g.beginPath(); g.arc(l.h * .5, l.h / 2, l.h * .15, 0, TAU); g.fill(); label(g, l, l.label, (l.w + l.h * .5) / 2, l.h / 2, l.h * .5, l.c2); }, 300, 110, 'fill2', '#ff0033'],
  verified: ['Verified tick', (g, l) => { star(g, l, 12, .88); g.strokeStyle = l.c2; g.lineWidth = Math.min(l.w, l.h) * .1; g.beginPath(); g.moveTo(l.w * .29, l.h * .52); g.lineTo(l.w * .44, l.h * .66); g.lineTo(l.w * .72, l.h * .36); g.stroke(); }, 180, 180, 'fill2', '#1d9bf0'],
  cursor: ['Mouse pointer', (g, l) => { poly(g, [[.04, .02], [.04, .8], [.26, .62], [.42, .97], [.6, .89], [.45, .55], [.76, .53]], l.w, l.h); g.strokeStyle = l.c2; g.lineWidth = Math.min(l.w, l.h) * .09; g.stroke(); g.fill(); }, 210, 250, 'fill2', '#ffffff'],
  search: ['Search bar', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h); const r = l.h * .17, x = l.w - l.h * .62, y = l.h * .46; g.strokeStyle = l.c2; g.lineWidth = l.h * .065; g.beginPath(); g.arc(x, y, r, 0, TAU); g.moveTo(x + r * .75, y + r * .75); g.lineTo(x + r * 1.6, y + r * 1.6); g.stroke(); label(g, l, l.label, l.h * .45, l.h / 2, l.h * .38, l.c2, 'left'); }, 900, 130, 'fill2', '#ffffff'],
  record: ['Camera frame', (g, l) => { const n = Math.min(l.w, l.h) * .16; g.lineCap = 'butt'; g.lineJoin = 'miter'; for (const [x, y, a, b] of [[0, 0, 1, 1], [1, 0, -1, 1], [1, 1, -1, -1], [0, 1, 1, -1]]) { g.beginPath(); g.moveTo(x * l.w + a * n, y * l.h); g.lineTo(x * l.w, y * l.h); g.lineTo(x * l.w, y * l.h + b * n); g.stroke(); } g.fillStyle = '#ff0033'; g.beginPath(); g.arc(n * .75, n * .75, n * .22, 0, TAU); g.fill(); label(g, l, 'REC', n * 1.15, n * .75, n * .42, l.c, 'left'); }, 1700, 900, 'line', '#ffffff', 12],
  bubble: ['Speech bubble', (g, l) => { pill(g, 0, 0, l.w, l.h * .82, l.h * .24); poly(g, [[.16, .78], [.36, .78], [.14, 1]], l.w, l.h); g.fill(); label(g, l, l.label, l.w / 2, l.h * .41, Math.min(l.h * .26, l.w / Math.max(4, l.label.length) * 1.35), l.c2); }, 560, 270, 'fill2', '#ffffff'],
  burst: ['Starburst', (g, l) => { star(g, l, 16, .82); label(g, l, l.label, l.w / 2, l.h / 2, Math.min(l.h * .26, l.w / Math.max(2, l.label.length)), l.c2); }, 320, 320, 'fill2', '#ff2d2d'],
  tag: ['Price tag', (g, l) => { const n = Math.min(l.w * .3, l.h * .5); g.beginPath(); g.moveTo(n, 0); g.lineTo(l.w, 0); g.lineTo(l.w, l.h); g.lineTo(n, l.h); g.lineTo(0, l.h / 2); g.closePath(); g.moveTo(n + l.h * .09, l.h / 2); g.arc(n, l.h / 2, l.h * .09, 0, TAU, true); g.fill('evenodd'); label(g, l, l.label, (l.w + n * 1.2) / 2, l.h / 2, l.h * .5, l.c2); }, 420, 190, 'fill2', '#22c55e'],
  number: ['Number', (g, l) => { g.beginPath(); g.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); g.fill(); label(g, l, l.label, l.w / 2, l.h / 2, l.h * .56, l.c2); }, 190, 190, 'fill2', '#ff2d2d'],
  versus: ['VS badge', (g, l) => { poly(g, [[.14, 0], [1, 0], [.86, 1], [0, 1]], l.w, l.h); g.fill(); label(g, l, l.label, l.w / 2, l.h / 2, l.h * .62, l.c2); }, 300, 190, 'fill2', '#ff2d2d'],
  banner: ['Label', (g, l) => { pill(g, 0, 0, l.w, l.h, l.h * .12); label(g, l, l.label, l.w / 2, l.h / 2, l.h * .62, l.c2); }, 440, 150, 'fill2', '#ffd92e'],
  divide: ['Before and after line', (g, l) => { poly(g, [[.62, 0], [1, 0], [.38, 1], [0, 1]], l.w, l.h); g.fill(); }, 110, 1080, 'fill', '#ffffff'],
  frame: ['Photo frame', (g, l) => { g.lineJoin = 'miter'; g.strokeRect(l.sw / 2, l.sw / 2, l.w - l.sw, l.h - l.sw); }, 760, 460, 'line', '#ffffff', 22],
  bolt: ['Lightning', (g, l) => { poly(g, [[.62, 0], [.08, .58], [.46, .58], [.32, 1], [.92, .38], [.54, .38]], l.w, l.h); g.fill(); }, 220, 320, 'fill', '#ffd92e'],
  star: ['Star', (g, l) => star(g, l, 5, .42), 260, 250, 'fill', '#ffd92e'],
  rect: ['Rectangle', (g, l) => { g.beginPath(); g.roundRect(0, 0, l.w, l.h, Math.min(l.rad || 0, l.w / 2, l.h / 2)); g.fill(); }, 480, 270, 'box'],
  ellipse: ['Ellipse', (g, l) => { g.beginPath(); g.ellipse(l.w / 2, l.h / 2, l.w / 2, l.h / 2, 0, 0, TAU); g.fill(); }, 320, 320, 'fill'],
  triangle: ['Triangle', (g, l) => { poly(g, [[.5, 0], [1, 1], [0, 1]], l.w, l.h); g.fill(); }, 320, 280, 'fill'],
};

/* ---------- backgrounds and light: c, c2 = colours, amt = strength 0-100, sz = size 0-100, ang = angle ---------- */
function rand(seed) { let s = seed * 9301 + 49297; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
const radial = (g, w, h, stops, r = .5, x = .5, y = .5) => { g.save(); g.translate(w * x, h * y); g.scale(w, h); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => f.addColorStop(o, c)); g.fillStyle = f; g.fillRect(-x, -y, 1, 1); g.restore(); };
// worn, retro and archive looks laid over a picture, all drawn here (no image files). Variation deals a fresh set
const blot = (g, x, y, r, c, a) => { const f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, rgba(c, a)); f.addColorStop(1, rgba(c, 0)); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2); };
// scanned overlays are pictures in overlays/, fetched the first time one is used
const TEX = {};
function texture(name) {
  if (!TEX[name]) { const img = TEX[name] = new Image(); img.ready = new Promise((done) => { img.onload = () => { fontTick++; if (typeof refresh === 'function') refresh(); done(); }; img.onerror = done; }); img.src = `overlays/${name}.webp`; }
  return TEX[name];
}
// fills the page, mirror-tiled so it can be shrunk with no seams; Variation slides and flips it
const scanned = (g, l, r) => {
  const t = texture(OVERLAYS[l.look][2].img); if (!t.naturalWidth) return;
  const k = Math.max(l.w / t.naturalWidth, l.h / t.naturalHeight) * Math.max(.1, l.sz / 50), w = t.naturalWidth * k, h = t.naturalHeight * k;
  const x = l.ang ? -r() * w * 2 : (l.w - w) / 2, y = l.ang ? -r() * h * 2 : (l.h - h) / 2;
  g.globalAlpha = l.amt / 100;
  for (let i = Math.floor(-x / w); x + i * w < l.w; i++) for (let j = Math.floor(-y / h); y + j * h < l.h; j++) { g.save(); g.translate(x + (i + (i & 1)) * w, y + (j + (j & 1)) * h); g.scale(i & 1 ? -1 : 1, j & 1 ? -1 : 1); g.drawImage(t, 0, 0, w, h); g.restore(); }
};
const scan = (name, img, blend, amt = 100) => [name, scanned, { img, blend, amt, sz: 50 }];
const OVERLAYS = {
  filmDust: scan('Film dust', 'film-dust', 'screen'),
  filmScratches: scan('Film scratches', 'film-scratches', 'screen'),
  filmWear: scan('Film wear', 'film-wear', 'screen'),
  crumpled: scan('Crumpled paper', 'crumpled-paper', 'multiply'),
  oldPage: scan('Old page', 'old-page', 'multiply'),
  splatter: scan('Ink splatter', 'ink-splatter', 'multiply', 80),
  grime: scan('Grime', 'grime', 'multiply', 70),
  dust: ['Dust', (g, l, r, u) => { g.fillStyle = g.strokeStyle = l.c; const z = u * (.15 + l.sz / 70); for (let i = 0; i < l.amt * 14; i++) { g.globalAlpha = .25 + r() * .75; g.beginPath(); g.arc(r() * l.w, r() * l.h, z * (.5 + r() ** 5 * 1.8), 0, TAU); g.fill(); } g.lineWidth = z * .7; for (let i = 0; i < l.amt / 4; i++) { let x = r() * l.w, y = r() * l.h, a = r() * TAU; g.globalAlpha = .5 + r() * .5; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) { a += (r() - .5) * 1.8; x += Math.cos(a) * z * 5; y += Math.sin(a) * z * 5; g.lineTo(x, y); } g.stroke(); } }, { c: '#ffffff', amt: 40, sz: 45 }],
  scratches: ['Scratches', (g, l, r, u) => { g.strokeStyle = l.c; const z = u * (.3 + l.sz / 80); for (let i = 0; i < l.amt * .9; i++) { const long = r() < .25, x = r() * l.w, y = long ? -l.h * .1 : r() * l.h, d = long ? l.h * (.5 + r() * .7) : l.h * (.02 + r() * .14), lean = (r() - .5) * (long ? l.w * .03 : d * .9); g.globalAlpha = .2 + r() * .7; g.lineWidth = z * (.4 + r() * 1.4); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean + (r() - .5) * z * 12, y + d / 2, x + lean, y + d); g.stroke(); } }, { c: '#ffffff', amt: 40, sz: 50 }],
  creases: ['Folded paper', (g, l, r, u) => { const band = (x, y, a, long, wide, k) => { g.save(); g.translate(x, y); g.rotate(a); const f = g.createLinearGradient(0, -wide, 0, wide); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.48, `rgba(0,0,0,${k})`); f.addColorStop(.52, `rgba(255,255,255,${k})`); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(-long / 2, -wide, long, wide * 2); g.restore(); }; const k = l.amt / 100, wide = u * (10 + l.sz); band(l.w * (.47 + r() * .06), l.h / 2, Math.PI / 2, l.h * 1.1, wide, k); band(l.w / 2, l.h * (.46 + r() * .08), 0, l.w * 1.1, wide, k); for (let i = 0; i < 9; i++) band(r() * l.w, r() * l.h, r() * TAU, l.w * (.05 + r() * .15), wide * (.15 + r() * .2), k * .3); }, { amt: 70, sz: 40, blend: 'overlay' }],
  paper: ['Aged paper', (g, l, r, u) => { const k = l.amt / 100; g.globalAlpha = k; g.fillStyle = l.c; g.fillRect(0, 0, l.w, l.h); g.globalAlpha = 1; for (let i = 0; i < 70; i++) blot(g, r() * l.w, r() * l.h, u * (30 + r() * l.sz * 4), '#8a6a3a', k * r() * .35); radial(g, l.w, l.h, [[0, 'rgba(90,60,25,0)'], [.5, 'rgba(90,60,25,0)'], [1, `rgba(90,60,25,${k * .8})`]], .72); g.fillStyle = '#5c4326'; for (let i = 0; i < 2500; i++) { g.globalAlpha = r() * k * .6; g.fillRect(r() * l.w, r() * l.h, u * (1 + r() * 2), u * (1 + r() * 2)); } }, { c: '#e6d3a8', amt: 75, sz: 50, blend: 'multiply' }],
  stains: ['Stains', (g, l, r, u) => { const k = l.amt / 100; for (let i = 0; i < 9; i++) { const x = r() * l.w, y = r() * l.h, q = u * (25 + r() * l.sz * 3.5), ring = () => { g.beginPath(); for (let a = 0, j = 0; j <= 40; j++, a = j / 40 * TAU) { const m = q * (1 + Math.sin(a * 3 + i) * .08 + Math.sin(a * 7 + i * 2) * .05); g.lineTo(x + Math.cos(a) * m, y + Math.sin(a) * m); } g.closePath(); }; ring(); g.fillStyle = rgba(l.c, k * .35); g.fill(); g.strokeStyle = rgba(l.c, k * .8); g.lineWidth = u * (1.5 + r() * 4); g.stroke(); } }, { c: '#8a5a24', amt: 60, sz: 50, blend: 'multiply' }],
  leak: ['Light leak', (g, l, r) => { const k = l.amt / 100, q = Math.max(l.w, l.h) * (.25 + l.sz / 160), side = r() < .5 ? 0 : l.w; blot(g, side, l.h * r(), q, l.c, k); blot(g, side ? side - l.w * .08 : l.w * .08, l.h * r(), q * .7, '#ffd23d', k * .8); blot(g, l.w - side, l.h * r(), q * .6, '#ff2d6f', k * .6); }, { c: '#ff6a1f', amt: 90, sz: 50, blend: 'screen' }],
  scan: ['VHS scanlines', (g, l, r, u) => { const k = l.amt / 100, gap = Math.max(2, u * (2 + l.sz / 12)); g.fillStyle = rgba('#000000', k * .6); for (let y = 0; y < l.h; y += gap * 2) g.fillRect(0, y, l.w, gap); for (let i = 0; i < 5; i++) { const y = r() * l.h, tall = gap * (1 + r() * 5); for (let j = 0; j < 260; j++) { g.fillStyle = rgba(r() < .15 ? '#ff3df0' : r() < .2 ? '#3dfbff' : l.c, r() * k); g.fillRect(r() * l.w, y + r() * tall, u * (4 + r() * 50), Math.max(1, gap / 3)); } } }, { c: '#ffffff', amt: 55, sz: 40 }],
  frame: ['Film frame', (g, l, r, u) => { const m = u * (15 + l.sz), soft = (k, a) => { g.globalAlpha = a; g.fillStyle = l.c; g.beginPath(); g.rect(0, 0, l.w, l.h); const q = m * k; for (let i = 0, n = 240; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t), j = (r() - .5) * m * .12; g[i ? 'lineTo' : 'moveTo'](l.w / 2 + Math.sign(c) * Math.abs(c) ** .12 * (l.w / 2 - q) + j, l.h / 2 + Math.sign(s) * Math.abs(s) ** .12 * (l.h / 2 - q) + j); } g.fill('evenodd'); }; soft(1.35, l.amt / 250); soft(1, l.amt / 100); }, { c: '#0c0a08', amt: 100, sz: 25 }],
};
const FILLS = {
  overlay: ['Overlay', (g, l) => { g.save(); g.beginPath(); g.rect(0, 0, l.w, l.h); g.clip(); OVERLAYS[l.look][1](g, l, rand(3 + (l.ang || 0)), l.w / 1000); g.restore(); }, {}],
  solid: ['Solid colour', (g, l) => { g.fillStyle = l.c; g.fillRect(0, 0, l.w, l.h); }, { c: '#141414' }],
  linear: ['Gradient', (g, l) => { const a = l.ang * Math.PI / 180, x = Math.cos(a) * l.w / 2, y = Math.sin(a) * l.h / 2, f = g.createLinearGradient(l.w / 2 - x, l.h / 2 - y, l.w / 2 + x, l.h / 2 + y); f.addColorStop(0, l.c); f.addColorStop(1, l.c2); g.fillStyle = f; g.fillRect(0, 0, l.w, l.h); }, { c: '#111111', c2: '#ffffff', ang: 90 }],
  radial: ['Radial gradient', (g, l) => radial(g, l.w, l.h, [[0, l.c], [1, l.c2]], .25 + l.sz / 100), { c: '#3b3b46', c2: '#08080a', sz: 45 }],
  fade: ['Fade', (g, l) => { const a = l.ang * Math.PI / 180, x = Math.cos(a) * l.w / 2, y = Math.sin(a) * l.h / 2, f = g.createLinearGradient(l.w / 2 + x, l.h / 2 + y, l.w / 2 - x, l.h / 2 - y); f.addColorStop(0, rgba(l.c, l.amt / 100)); f.addColorStop(.1 + l.sz / 112, rgba(l.c, 0)); g.fillStyle = f; g.fillRect(0, 0, l.w, l.h); }, { c: '#000000', ang: 90, amt: 90, sz: 60 }],
  vignette: ['Vignette', (g, l) => radial(g, l.w, l.h, [[0, rgba(l.c, 0)], [Math.min(.95, l.sz / 110), rgba(l.c, 0)], [1, rgba(l.c, l.amt / 100)]], .72), { c: '#000000', amt: 80, sz: 35 }],
  glow: ['Glow', (g, l) => radial(g, l.w, l.h, [[0, rgba(l.c, l.amt / 100)], [.35, rgba(l.c, l.amt / 260)], [.7, rgba(l.c, l.amt / 1400)], [1, rgba(l.c, 0)]]), { c: '#ffffff', amt: 80, blend: 'screen' }],
  rays: ['Sun rays', (g, l) => { g.fillStyle = l.c2; g.fillRect(0, 0, l.w, l.h); g.fillStyle = l.c; const n = 8 + Math.round(l.sz / 4), r = l.w; for (let i = 0; i < n; i++) { const a = i / n * TAU, b = a + Math.PI / n; g.beginPath(); g.moveTo(l.w / 2, l.h / 2); g.lineTo(l.w / 2 + Math.cos(a) * r, l.h / 2 + Math.sin(a) * r); g.lineTo(l.w / 2 + Math.cos(b) * r, l.h / 2 + Math.sin(b) * r); g.fill(); } radial(g, l.w, l.h, [[0, rgba('#ffffff', .25)], [1, rgba('#000000', .35)]], .7); }, { c: '#ffb300', c2: '#ff8a00', sz: 40 }],
  split: ['Two halves', (g, l) => { const k = Math.tan((l.ang - 90) * Math.PI / 180) * l.h / 2; g.fillStyle = l.c; g.fillRect(0, 0, l.w, l.h); g.fillStyle = l.c2; g.beginPath(); g.moveTo(l.w / 2 - k, 0); g.lineTo(l.w, 0); g.lineTo(l.w, l.h); g.lineTo(l.w / 2 + k, l.h); g.fill(); radial(g, l.w, l.h, [[.3, rgba('#000000', 0)], [1, rgba('#000000', .5)]], .7); }, { c: '#c81e1e', c2: '#15803d', ang: 80 }],
  grid: ['Grid', (g, l) => { g.fillStyle = l.c2; g.fillRect(0, 0, l.w, l.h); g.strokeStyle = l.c; g.lineWidth = 2; const n = 40 + l.sz * 1.6; g.beginPath(); for (let x = l.w / 2 % n; x < l.w; x += n) { g.moveTo(x, 0); g.lineTo(x, l.h); } for (let y = l.h / 2 % n; y < l.h; y += n) { g.moveTo(0, y); g.lineTo(l.w, y); } g.stroke(); radial(g, l.w, l.h, [[.15, rgba(l.c2, 0)], [1, rgba(l.c2, 1)]], .62); }, { c: '#5a5a63', c2: '#0a0a0c', sz: 35 }],
  dots: ['Comic dots', (g, l) => { g.fillStyle = l.c2; g.fillRect(0, 0, l.w, l.h); g.fillStyle = l.c; const n = 22 + l.sz * .6; g.beginPath(); for (let y = 0, i = 0; y < l.h + n; y += n * .5, i++) for (let x = i % 2 ? n / 2 : 0; x < l.w + n; x += n) { const r = n * .46 * Math.pow(y / l.h, .8); if (r > .5) { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); } } g.fill(); }, { c: '#e11d48', c2: '#ff4d6d', sz: 35 }],
  speed: ['Speed lines', (g, l) => { const r = rand(5); g.fillStyle = rgba(l.c, l.amt / 100); for (let i = 0; i < 90; i++) { const a = r() * TAU, w = .004 + r() * .016, d = .3 + r() * .22; g.beginPath(); g.moveTo(l.w / 2 + Math.cos(a) * l.w * d, l.h / 2 + Math.sin(a) * l.h * d * 1.1); g.lineTo(l.w / 2 + Math.cos(a - w) * l.w, l.h / 2 + Math.sin(a - w) * l.w); g.lineTo(l.w / 2 + Math.cos(a + w) * l.w, l.h / 2 + Math.sin(a + w) * l.w); g.fill(); } }, { c: '#ffffff', amt: 85 }],
  grain: ['Grain', (g, l) => { const t = canvas(256, 256), q = t.getContext('2d'), im = q.createImageData(256, 256), r = rand(9); for (let i = 0; i < im.data.length; i += 4) { im.data[i] = im.data[i + 1] = im.data[i + 2] = r() * 255; im.data[i + 3] = l.amt * 1.6; } q.putImageData(im, 0, 0); const p = g.createPattern(t, 'repeat'), z = 1 + l.sz / 50; g.save(); g.scale(z, z); g.fillStyle = p; g.fillRect(0, 0, l.w / z, l.h / z); g.restore(); }, { amt: 30, sz: 30, blend: 'overlay' }],
};

/* ---------- a layer's pixels ---------- */
function paint(g, l) {
  g.lineCap = g.lineJoin = 'round';
  if (l.type === 'text') paintText(g, l);
  else if (l.type === 'fill') FILLS[l.kind][1](g, l);
  else if (l.type === 'shape') { const s = SHAPES[l.kind]; g.fillStyle = g.strokeStyle = l.c; if (l.grad && s[4] !== 'line') { const f = g.createLinearGradient(0, 0, 0, l.h); f.addColorStop(0, l.c); f.addColorStop(1, l.gradc); g.fillStyle = f; } g.lineWidth = l.sw || 1; s[1](g, l); }
  else if (l.type === 'draw') { g.save(); g.scale(l.w / own(l)[0], l.h / own(l)[1]); paintStrokes(g, l, g.getTransform().a); g.restore(); }
  else if (l.type === 'image') {
    const a = assets.get(l.asset); if (!a) return;
    g.save(); g.beginPath(); g.roundRect(0, 0, l.w, l.h, Math.min(l.rad || 0, l.w / 2, l.h / 2)); if (l.rad) g.clip();
    g.imageSmoothingQuality = 'high'; g.drawImage(a.img, ...l.src, 0, 0, l.w, l.h); g.restore();
  }
}
/* ---------- brushes: s size, h hardness, t tip, a angle, r roundness, sp spacing, sc scatter, js and ja random size and angle ---------- */
const TIPS = {
  round: (g) => { g.beginPath(); g.arc(128, 128, 128, 0, TAU); g.fill(); },
  square: (g) => g.fillRect(16, 16, 224, 224),
  chalk: (g, r) => { for (let i = 0; i < 2600; i++) { const a = r() * TAU, d = 112 * Math.sqrt(r()), n = 2 + r() * 7; g.globalAlpha = .35 + r() * .65; g.fillRect(128 + Math.cos(a) * d, 128 + Math.sin(a) * d * .8, n, n); } g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 1500; i++) g.fillRect(r() * 256, r() * 256, 1 + r() * 7, 1 + r() * 7); },
  bristle: (g, r) => { for (let i = 0; i < 85; i++) { const y = 8 + r() * 240, n = 1.5 + r() * 5; g.globalAlpha = .3 + r() * .7; g.beginPath(); g.ellipse(128 + (r() - .5) * 36, y, 7 + r() * 13, n, 0, 0, TAU); g.fill(); } },
  spatter: (g, r) => { for (let i = 0; i < 95; i++) { const a = r() * TAU, d = 118 * Math.pow(r(), .7), n = (1 - d / 150) * (3 + r() * 15); g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, n, 0, TAU); g.fill(); } },
  sponge: (g, r) => { for (let i = 0; i < 230; i++) { const a = r() * TAU, d = 108 * Math.sqrt(r()); g.globalAlpha = .5 + r() * .5; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3 + r() * 11, 0, TAU); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 190; i++) { g.beginPath(); g.arc(r() * 256, r() * 256, 2 + r() * 8, 0, TAU); g.fill(); } },
};
const tipArt = {}, stamps = new Map();
const tipShape = (t) => (tipArt[t] ||= (() => { const c = canvas(256, 256); (TIPS[t] || TIPS.round)(c.getContext('2d'), rand(7)); return c; })());
function stamp(s, k) { // one dab of the brush, coloured, `over` times as wide as the brush so soft edges fit
  const t = TIPS[s.t] ? s.t : 'round', d = Math.max(1, Math.min(1400, Math.ceil(s.s * k))), h = (s.h ?? 100) / 100, key = [t, d, h, s.c].join(), had = stamps.get(key); if (had) return had;
  const soft = t === 'round' ? 0 : (1 - h) * .22, over = 1 + soft * 3, n = Math.ceil(d * over), c = canvas(n, n), g = c.getContext('2d');
  if (t === 'round') { const r = n / 2, e = Math.min(h, Math.max(0, 1 - 1.2 / r)), f = g.createRadialGradient(r, r, 0, r, r, r); f.addColorStop(0, s.c); for (let i = 0; i <= 8; i++) { const q = i / 8; f.addColorStop(e + (1 - e) * q, rgba(s.c, .5 + .5 * Math.cos(q * Math.PI))); } g.fillStyle = f; g.fillRect(0, 0, n, n); }
  else { g.imageSmoothingQuality = 'high'; g.drawImage(tipShape(t), (n - d) / 2, (n - d) / 2, d, d); g.globalCompositeOperation = 'source-in'; g.fillStyle = s.c; g.fillRect(0, 0, n, n); }
  const out = { c: soft * d > .5 ? blurred(c, soft * d) : c, over }; if (stamps.size > 40) stamps.delete(stamps.keys().next().value); stamps.set(key, out); return out;
}
// lay dabs along a stroke, carrying on from where `was` stopped
function dabs(g, s, k, was = {}) {
  const p = s.p, m = stamp(s, k), round = (s.r ?? 100) / 100, step = Math.max(.6, s.s * (s.sp ?? 25) / 100 * Math.max(.2, round)); was.r ||= rand(s.q || 1);
  const dab = (x, y) => { const r = was.r, z = s.s * m.over * (1 - (s.js || 0) / 100 * r()), a = (s.a || 0) + (r() - .5) * 3.6 * (s.ja || 0), sc = s.s * (s.sc || 0) / 100; g.save(); g.translate(x + (r() - .5) * 2 * sc, y + (r() - .5) * 2 * sc); g.rotate(a * Math.PI / 180); g.scale(1, round); g.drawImage(m.c, -z / 2, -z / 2, z, z); g.restore(); };
  if (!was.i) { dab(p[0], p[1]); was.i = 2; was.left = step; }
  for (; was.i < p.length; was.i += 2) { const i = was.i, x = p[i - 2], y = p[i - 1], u = p[i] - x, v = p[i + 1] - y, n = Math.hypot(u, v); let d = was.left; for (; d <= n; d += step) dab(x + u * d / n, y + v * d / n); was.left = d - n; }
  return was;
}
const plain = (s) => (s.t || 'round') === 'round' && (s.h ?? 100) >= 100 && (s.r ?? 100) >= 100 && (s.sp ?? 25) <= 25 && !s.sc && !s.js && !apart(s);
const apart = (s) => (s.o ?? 100) < 100 || !!s.clip; // strokes that are see-through or kept inside a selection are painted on their own first
function stroke(g, s, k) {
  if (!plain(s)) return dabs(g, s, k);
  const p = s.p; g.lineCap = g.lineJoin = 'round'; g.lineWidth = s.s; g.strokeStyle = s.c; g.beginPath(); g.moveTo(p[0], p[1]);
  if (p.length < 6) g.lineTo(p[p.length - 2] + .01, p[p.length - 1]);
  else { let i = 2; for (; i < p.length - 2; i += 2) g.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); g.lineTo(p[i], p[i + 1]); }
  g.stroke();
}
// finished strokes stay painted on one canvas, so a long drawing costs no more than its newest stroke
const baked = new WeakMap();
function paintStrokes(g, l, k) {
  const all = l.strokes, [lw, lh] = own(l), most = Math.min(2.5, Math.sqrt(16e6 / (lw * lh))); k = Math.min(most, k); let b = baked.get(all);
  if (!b || k > b.k * 1.001 || k < b.k * .4 || b.n > all.length) { const K = b && k > b.k && k < b.k * 1.25 ? Math.min(most, k * 1.25) : k; b = { k: K, n: 0, c: canvas(lw * K, lh * K) }; b.g = b.c.getContext('2d'); b.g.scale(K, K); baked.set(all, b); }
  const show = (q, s) => { let t = b.t; const a = s.clip && assets.get(s.clip); if (a) { t = b.u ||= canvas(b.c.width, b.c.height); const z = t.getContext('2d'); z.setTransform(1, 0, 0, 1, 0, 0); z.globalCompositeOperation = 'copy'; z.drawImage(b.t, 0, 0); z.globalCompositeOperation = 'destination-in'; z.scale(b.k, b.k); z.drawImage(a.img, s.X || 0, s.Y || 0, s.W || lw, s.H || lh); } q.save(); q.globalAlpha *= (s.o ?? 100) / 100; q.drawImage(t, 0, 0, lw, lh); q.restore(); };
  for (; b.n < all.length; b.n++, b.was = b.t = null) {
    const s = all[b.n], last = b.n === all.length - 1; if (s.fill) { const a = assets.get(s.fill); if (a) b.g.drawImage(a.img, s.X || 0, s.Y || 0, s.W || lw, s.H || lh); }
    else if (apart(s)) { if (!b.t) { b.t = canvas(b.c.width, b.c.height); b.tg = b.t.getContext('2d'); b.tg.scale(b.k, b.k); } b.was = dabs(b.tg, s, b.k, b.was || {}); if (last) break; show(b.g, s); }
    else if (plain(s)) { if (last) break; stroke(b.g, s, b.k); } else { b.was = dabs(b.g, s, b.k, b.was || {}); if (last) break; }
  }
  g.drawImage(b.c, 0, 0, lw, lh); const s = all[all.length - 1]; if (s && !s.fill) { if (apart(s)) show(g, s); else if (plain(s)) stroke(g, s, k); }
}
// the box a layer covers on the page, turned or not
const bounds = (l) => { const a = (l.rot || 0) * Math.PI / 180, w = Math.abs(l.w * Math.cos(a)) + Math.abs(l.h * Math.sin(a)), h = Math.abs(l.w * Math.sin(a)) + Math.abs(l.h * Math.cos(a)); return [l.x - w / 2, l.y - h / 2, l.x + w / 2, l.y + h / 2]; };
// how far a layer draws past its box: its own paint, then its style
const bleed = (l) => (l.type === 'shape' ? (l.sw || 0) * 2 + 30 : l.type === 'text' ? l.size * .3 : 0);
const reach = (l) => (l.ol || 0) + (l.type === 'image' ? 0 : (l.bl || 0) * 3 + (l.bx || 0)) + (l.mb || 0) / 2 + (l.brk || 0) * 1.2 + Math.max((l.gl || 0) * 2.2, l.sh ? (l.shb || 0) * 1.6 + (l.shd || 0) : 0);
// the layer style: blurs, overlays, inner light, stroke, glow and shadow, put on an already painted canvas
function dress(base, l, m, scale, pad) {
  const w = base.width, h = base.height;
  if (ADJUSTS.some((k) => l[k])) { const soft = graded(base, l, scale); if (soft !== base && !m && l.type === 'image' && !l.feather && (l.bl || l.bx) && !l.mb && !l.zb && !l.pix && !l.num && !l.dit && !l.brk && !l.eng && !l.ht && !l.ln) { base.getContext('2d').setTransform(1, 0, 0, 1, 0, 0); base.getContext('2d').drawImage(soft, 0, 0); } else base = soft; } // a blurred photo keeps solid edges
  if (l.eng) base = engraved(base, l, scale);
  if (l.ht) base = halftoned(base, l, scale, pad);
  if (l.ln) base = lined(base, l, scale, pad);
  if (l.num) base = numbered(base, l, scale, pad);
  if (l.dit) base = dithered(base, l, scale, pad);
  if (l.brk) base = shattered(base, l, scale, pad);
  if (l.ov) { const q = base.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = l.ov / 100; q.fillStyle = l.ovc; q.fillRect(0, 0, w, h); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
  if (l.go) { const q = base.getContext('2d'), a = (l.goa ?? 90) * Math.PI / 180, x = Math.cos(a) * l.w / 2, y = Math.sin(a) * l.h / 2; q.setTransform(scale, 0, 0, scale, pad * scale, pad * scale); const f = q.createLinearGradient(l.w / 2 - x, l.h / 2 - y, l.w / 2 + x, l.h / 2 + y); f.addColorStop(0, l.goc); f.addColorStop(1, l.goc2); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = l.go / 100; q.fillStyle = f; q.fillRect(-pad, -pad, l.w + pad * 2, l.h + pad * 2); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; }
  for (const [amt, size, far, ang, colour] of [[l.is, l.isb, l.isd, l.isa, l.isc], [l.ig, l.igb, 0, 0, l.igc]]) if (amt) { // light or shade falling inwards from the edge
    const e = Math.ceil(((size || 0) * 2 + (far || 0)) * scale) + 2, t = canvas(w + e * 2, h + e * 2), q = t.getContext('2d'); q.fillStyle = colour; q.fillRect(0, 0, t.width, t.height); q.globalCompositeOperation = 'destination-out'; q.drawImage(base, e, e); const b = base.getContext('2d'), a = (ang ?? 90) * Math.PI / 180; b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.globalAlpha = amt / 100; b.drawImage(blurred(t, (size || 0) * scale * .5), Math.cos(a) * (far || 0) * scale - e, Math.sin(a) * (far || 0) * scale - e); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; }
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
  return base;
}
const styledFolder = (l) => l?.type === 'group' && [...GROUPED, 'ol', 'is', 'ig', 'go', 'ov', 'gl', 'sh'].some((k) => l[k]);
// a folder with a style is painted as one picture, then dressed like a layer
function folderSprite(f, kids, scale, cache) {
  const seen = kids.filter((l) => !l.hide && l.type !== 'adjust'); if (!seen.length) return;
  const all = seen.map(bounds), [x, y] = [0, 1].map((i) => Math.floor(Math.min(...all.map((q) => q[i])))), [X, Y] = [2, 3].map((i) => Math.ceil(Math.max(...all.map((q) => q[i]))));
  const own = kids.map((l) => ({ ...l, x: l.x - x, y: l.y - y, in: undefined })), key = JSON.stringify([{ ...f, name: 0, op: 0, shut: 0 }, own]) + scale + '/' + fontTick, had = cache?.get(f.id); if (had?.key === key) return Object.assign(had, { x, y });
  const pad = Math.ceil(reach(f) + Math.max(...seen.map((l) => reach(l) + bleed(l)))) + 2, base = canvas((X - x + pad * 2) * scale, (Y - y + pad * 2) * scale);
  compose(base, own.map((l) => ({ ...l, x: l.x + pad, y: l.y + pad })), scale, { cache });
  const out = { key, c: dress(base, { ...f, w: X - x, h: Y - y }, null, scale, pad), pad, x, y }; cache?.set(f.id, out); return out;
}
const FREE = new Set(['x', 'y', 'rot', 'op', 'blend', 'name', 'hide', 'lock', 'fx', 'fy', 'id', 'in', 'clip', 'shut']);
function sprite(l, scale, cache) {
  const key = JSON.stringify(l, (k, v) => (FREE.has(k) ? undefined : v)) + scale + '/' + fontTick, had = cache?.get(l.id); if (had?.key === key) return had;
  const pad = Math.ceil(reach(l) + bleed(l)) + (l.type === 'fill' ? 0 : 2);
  const w = (l.w + pad * 2) * scale, h = (l.h + pad * 2) * scale;
  let base = canvas(w, h), g = base.getContext('2d');
  g.scale(scale, scale); g.translate(pad, pad); paint(g, l);
  const m = l.mask && !l.nomask && assets.get(l.mask);
  if (m) {
    g.globalCompositeOperation = 'destination-in'; g.imageSmoothingQuality = 'high';
    const a = l.type === 'image' && assets.get(l.asset);
    if (a) { const kx = m.w / a.w, ky = m.h / a.h; g.drawImage(m.img, l.src[0] * kx, l.src[1] * ky, l.src[2] * kx, l.src[3] * ky, 0, 0, l.w, l.h); } else g.drawImage(m.img, 0, 0, l.w, l.h);
    g.globalCompositeOperation = 'source-over';
  }
  base = dress(base, l, m, scale, pad);
  const out = { key, c: base, pad, scale }; cache?.set(l.id, out); return out;
}
function place(g, l, scale) { g.setTransform(scale, 0, 0, scale, l.x * scale, l.y * scale); g.rotate((l.rot || 0) * Math.PI / 180); g.scale(l.fx ? -1 : 1, l.fy ? -1 : 1); }
// stack the layers onto a canvas; `scale` is output pixels per unit
function compose(c, layers, scale, { cache } = {}) {
  const g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
  g.imageSmoothingQuality = 'high';
  const folder = new Map(layers.filter((l) => l.type === 'group').map((l) => [l.id, l])), gone = (l) => l.hide || folder.get(l.in)?.hide, clear = (l) => (l.op ?? 1) * (folder.get(l.in)?.op ?? 1);
  const put1 = (g, c, l, op, blend) => {
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = op; g.globalCompositeOperation = blend || 'source-over';
    if (l.type === 'adjust') { let t = canvas(c.width, c.height); t.getContext('2d').drawImage(c, 0, 0); t = graded(t, l, scale); const page = { ...l, w: W, h: H, whole: true }; if (l.eng) t = engraved(t, page, scale); if (l.ht) t = halftoned(t, page, scale, 0); if (l.ln) t = lined(t, page, scale, 0); if (l.num) t = numbered(t, page, scale, 0); if (l.dit) t = dithered(t, page, scale, 0); let under1; if (l.brk) { under1 = t; t = shattered(t, page, scale, 0); } // an overlay: its grid stays on the page and reads whatever is below
      const m = l.mask && !l.nomask && assets.get(l.mask); if (m) { const q = t.getContext('2d'); q.setTransform(scale, 0, 0, scale, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(m.img, l.x - l.w / 2, l.y - l.h / 2, l.w, l.h); } if (l.brk) { g.globalCompositeOperation = 'destination-out'; if (m) { const q = under1.getContext('2d'); q.setTransform(scale, 0, 0, scale, 0, 0); q.globalCompositeOperation = 'destination-in'; q.drawImage(m.img, l.x - l.w / 2, l.y - l.h / 2, l.w, l.h); } g.drawImage(under1, 0, 0); g.globalCompositeOperation = blend || 'source-over'; } g.drawImage(t, 0, 0); return; }
    const s = sprite(l, scale, cache); place(g, l, scale); g.drawImage(s.c, -l.w / 2 - s.pad, -l.h / 2 - s.pad, s.c.width / scale, s.c.height / scale);
  };
  for (let i = 0; i < layers.length; i++) {
    const l = layers[i], tops = []; if (l.type === 'group') { const s = !l.hide && styledFolder(l) && folderSprite(l, layers.filter((q) => q.in === l.id), scale, cache); if (s) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = l.op ?? 1; g.globalCompositeOperation = 'source-over'; g.drawImage(s.c, (s.x - s.pad) * scale, (s.y - s.pad) * scale); } continue; } while (layers[i + 1]?.clip && layers[i + 1].type !== 'group' && l.type !== 'adjust') tops.push(layers[++i]); if (gone(l) || styledFolder(folder.get(l.in))) continue; const live = tops.filter((q) => !gone(q));
    if (!live.length) { put1(g, c, l, clear(l), l.blend); continue; }
    let t = canvas(c.width, c.height); put1(t.getContext('2d'), t, l, 1); // layers clipped to this one only show where it does
    for (const q of live) { const n = canvas(c.width, c.height), z = n.getContext('2d'); z.imageSmoothingQuality = 'high'; z.drawImage(t, 0, 0); put1(z, n, q, clear(q), q.blend); z.setTransform(1, 0, 0, 1, 0, 0); z.globalAlpha = 1; z.globalCompositeOperation = 'destination-in'; z.drawImage(t, 0, 0); t = n; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = clear(l); g.globalCompositeOperation = l.blend || 'source-over'; g.drawImage(t, 0, 0);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}

/* ---------- new layers ---------- */
const fill = (kind, o = {}) => ({ type: 'fill', name: FILLS[kind][0], x: W / 2, y: H / 2, w: W, h: H, sz: 50, amt: 50, ang: 0, c: '#ffffff', c2: '#000000', ...FILLS[kind][2], kind, lock: true, ...o });
const text = (t, x, y, size, o = {}) => ({ type: 'text', name: t || 'Text', text: t, x, y, size, font: 'montserrat', c: '#111111', c2: '#8e8e93', boxc: '#111111', align: 'left', lh: 1.02, ls: 0, caps: false, ol: 0, olc: '#000000', ...o });
const shape = (kind, x, y, o = {}) => { const s = SHAPES[kind]; return { type: 'shape', kind, name: s[0], x, y, w: s[2], h: s[3], c: s[5] || '#111111', c2: '#ffffff', gradc: '#8e8e93', sw: s[4] === 'line' ? s[6] || 24 : 0, ol: 0, olc: '#000000', ...(LABELS[kind] ? { label: LABELS[kind] } : {}), ...(DARK[kind] ? { c2: '#111111' } : {}), ...o }; };
const drawing = (name, o = {}) => ({ type: 'draw', name, x: W / 2, y: H / 2, w: W, h: H, W, H, strokes: [], ol: 0, olc: '#000000', ...o });
const DARK = { banner: 1, bubble: 1, search: 1, cursor: 1 };
