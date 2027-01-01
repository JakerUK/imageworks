// The document: selection, dragging, history, photos and saving. Drawing lives in engine.js, the interface in ui.js.
const $ = (i) => document.getElementById(i), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
/* ---------- the document ---------- */
let layers = [], sel = new Set(), tool = 'move', zoom = .5, px = 0, py = 0, fitted = true, guides = false, dirty = true, serial = 0, area = null, box1 = null, brush = { s: 24, h: 100, t: 'round', a: 0, r: 100, sp: 10, sc: 0, js: 0, ja: 0, o: 100 }, rubber = { ...brush, s: 90, h: 80, back: false }, mend = { ...brush, s: 70, h: 30, o: 50 }, auto = false, handles = true, maskOn = null, lines = [], rulers = true, ink = { fg: '#111111', bg: '#ffffff' };
const cache = new Map(), view = $('view'), page = $('page'), c = $('c'), over = $('over');
const newId = () => 'l' + Date.now().toString(36) + (serial++).toString(36);
const find = (id) => layers.find((l) => l.id === id), picked = () => layers.filter((l) => sel.has(l.id) || sel.has(l.in)), chosen = () => picked().filter((l) => l.type !== 'group'), one = () => { const l = sel.size === 1 ? find([...sel][0]) : null; return l?.type === 'group' ? null : l; };
const shown = (l) => !l.hide && !find(l.in)?.hide, PAINT = new Set(['brush', 'eraser', 'clone', 'heal', 'blur', 'sharpen', 'dodge', 'burn', 'sponge']);
function tidy() { // a folder's layers always sit together, right under the folder
  const kids = new Map(layers.filter((l) => l.type === 'group').map((l) => [l.id, []])), top = []; for (const l of layers) { if (l.in && !kids.has(l.in)) delete l.in; if (l.in) kids.get(l.in).push(l); else top.push(l); } layers = top.flatMap((l) => (l.type === 'group' ? [...kids.get(l.id), l] : [l]));
}
const ready = (l) => { l.id = newId(); if (l.type === 'text') fitText(l); return l; };
const redraw = () => { if (!dirty) { dirty = true; requestAnimationFrame(draw); } };
let noteTimer; const say = (t, stay) => { $('note').textContent = t; $('note').classList.add('on'); clearTimeout(noteTimer); if (!stay) noteTimer = setTimeout(() => $('note').classList.remove('on'), 3200); };

/* ---------- history: the layers as text; pictures sit in `assets` and are never copied ---------- */
let past = [], next = [], now = '', names = ['Open'];
function describe(a, b) { // what changed, for the History panel
  a = JSON.parse(a || '{"layers":[]}'); b = JSON.parse(b); if (a.W && a.W + 'x' + a.H !== b.W + 'x' + b.H) return 'Canvas Size'; a = a.layers; b = b.layers; const word = (l) => ({ text: 'Type', image: 'Place', shape: 'Shape', fill: 'Fill', draw: 'Brush', adjust: 'Adjustment', group: 'Group' })[l.type];
  if (b.length > a.length) return b.length - a.length > 1 ? 'New Layers' : `${word(b.find((l) => !a.some((q) => q.id === l.id)))} Layer`; if (b.length < a.length) return 'Delete Layer';
  for (const l of b) { const o = a.find((q) => q.id === l.id); if (!o) return 'Open'; const k = [...new Set([...Object.keys(l), ...Object.keys(o)])].filter((q) => JSON.stringify(l[q]) !== JSON.stringify(o[q])); if (!k.length) continue; const has = (...q) => q.some((x) => k.includes(x));
    if (has('strokes')) return l.strokes.at(-1)?.fill ? 'Paint Bucket' : 'Brush Tool'; if (has('asset')) return 'Edit Pixels'; if (has('in')) return 'Group Layers'; if (has('clip')) return 'Clipping Mask'; if (has('mask', 'nomask')) return 'Layer Mask'; if (has('src')) return 'Crop'; if (has('text')) return 'Edit Type'; if (has('warp', 'bend')) return 'Warp Text'; if (has('runs', 'b', 'i', 'u', 'wrap', 'tall', 'caps')) return 'Character'; if (has('w', 'h', 'size') && l.type !== 'text') return 'Free Transform'; if (has('font', 'size', 'ls', 'lh', 'align')) return 'Character'; if (has('rot')) return 'Rotate'; if (has('x', 'y')) return 'Move'; if (has('op', 'blend')) return 'Blending Change'; if (has('hide')) return 'Layer Visibility'; if (has('lock')) return 'Lock Layer'; if (has('name')) return 'Rename Layer'; if (has('pix', 'mb', 'zb', 'shp', 'noi', 'bl', 'bx')) return 'Filter'; if (has(...ADJUSTS)) return 'Adjustment'; if (has('ol', 'olc', 'sh', 'shb', 'shd', 'sha', 'shc', 'gl', 'gls', 'glc', 'ov', 'ovc', 'go', 'goc', 'goc2', 'goa', 'is', 'isb', 'isd', 'isa', 'isc', 'ig', 'igb', 'igc', 'grad', 'fade')) return 'Layer Style'; return 'Properties'; }
  return 'Layer Order';
}
const snap = () => JSON.stringify({ W, H, layers });
function commit() {
  if (docs[di]) docs[di].t = Date.now();
  const s = snap(); if (s === now) return; names.length = past.length + 1; names.push(describe(now, s)); past.push(now); if (past.length > 100) { past.shift(); names.shift(); } next = []; now = s; buttons(); keepDraft(); list();
}
function travel(from, to) { if (!from.length) return; to.push(now); now = from.pop(); const d = JSON.parse(now), size = W + 'x' + H; layers = d.layers; setSize(d.W, d.H); if (size !== W + 'x' + H) { cropBox = null; area = null; fit(); } sel = new Set([...sel].filter(find)); buttons(); keepDraft(); refresh(); }
const buttons = () => { if (dock === 'history') panel(); };
const undo = () => travel(past, next), redo = () => travel(next, past);
function refresh() { redraw(); list(); props(); options(); }
function select(ids, add) { if (!add) sel = new Set(); for (const i of [].concat(ids)) if (add && sel.has(i)) sel.delete(i); else sel.add(i); refresh(); }
function add(l) { ready(l); const top = one(); const at = top && !top.lock ? layers.indexOf(top) + 1 : layers.length; if (top?.in && at < layers.length) l.in = top.in; layers.splice(at, 0, l); tidy(); commit(); select(l.id); return l; }
function remove() { const gone = picked(); if (!gone.length) return; layers = layers.filter((l) => !gone.includes(l)); sel = new Set(); commit(); refresh(); }
function duplicate(from = chosen(), by = 40) { // a selected folder is copied as a folder of its own, above the first
  const dirs = layers.filter((g) => g.type === 'group' && sel.has(g.id)), ids = new Map(dirs.map((g) => [g.id, newId()]));
  const copy = (l) => { const n = structuredClone(l); n.id = newId(); if (n.type !== 'fill') { n.x += by; n.y += by; } n.lock = false; return n; };
  const loose = from.filter((l) => !ids.has(l.in)), made = loose.map(copy); if (!made.length && !dirs.length) return;
  made.forEach((n, i) => { const q = layers.indexOf(loose[i]); if (n.in && !find(n.in)) delete n.in; layers.splice(q < 0 ? layers.length : q + 1, 0, n); });
  for (const g of dirs) layers.splice(layers.indexOf(g) + 1, 0, ...layers.filter((l) => l.in === g.id).map((l) => Object.assign(copy(l), { in: ids.get(g.id) })), { ...structuredClone(g), id: ids.get(g.id) });
  tidy(); commit(); select([...ids.values(), ...made.map((l) => l.id)]);
}
function shift(d) { const s = chosen(); for (const l of d > 0 ? s.reverse() : s) { const i = layers.indexOf(l), j = i + d; if (j < 0 || j >= layers.length || sel.has(layers[j].id)) continue; layers.splice(i, 1); layers.splice(j, 0, l); } tidy(); commit(); refresh(); }

/* ---------- fonts ---------- */
const loaded = new Set();
const fontsOf = (l) => [l.font, ...(l.runs || []).map(([, s]) => s.font).filter(Boolean)];
async function needFonts() {
  await Promise.all(layers.map((l) => l.kind === 'overlay' && OVERLAYS[l.look]?.[2].img).filter(Boolean).map((n) => texture(n).ready)); // export waits for scans too
  const want = new Set(layers.filter((l) => l.type === 'text' || l.label).flatMap((l) => (l.label ? 'montserrat' : fontsOf(l))));
  const fresh = [...want].filter((f) => FONTS[f] && !loaded.has(f)); if (!fresh.length) return;
  await Promise.all(fresh.map((f) => document.fonts.load(`${FONTS[f][1]} 40px "${FONTS[f][0]}"`).then(() => loaded.add(f)).catch(() => {}))); fontTick++;
  layers.forEach((l) => l.type === 'text' && fitText(l)); if (now) now = snap(); cache.clear(); redraw();
}

/* ---------- drawing the page ---------- */
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
let scale = 0, hurry = false;
function draw() {
  dirty = false; const want = Math.min(3, Math.sqrt(1.2e7 / (W * H)), Math.max(.2, zoom * dpr())); if (!hurry || !scale) scale = Math.round(want * 50) / 50;
  const w = Math.round(W * scale), h = Math.round(H * scale); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  for (const id of cache.keys()) if (!find(id)) cache.delete(id);
  compose(c, layers, scale, { cache }); marks();
}
function put() { page.style.width = W * zoom + 'px'; page.style.height = H * zoom + 'px'; page.style.transform = `translate(${px}px,${py}px)`; $('zoomed').textContent = Math.round(zoom * 10000 / 100) + '%'; $('dims').textContent = `${W} px x ${H} px`; redraw(); }
function fit() { const b = view.getBoundingClientRect(); if (!b.width) return; zoom = Math.max(.05, Math.min((b.width - 64) / W, (b.height - 64) / H)); px = (b.width - W * zoom) / 2; py = (b.height - H * zoom) / 2; fitted = true; put(); }
function zoomTo(z, x, y) { const b = view.getBoundingClientRect(); x ??= b.width / 2; y ??= b.height / 2; z = Math.max(.03, Math.min(16, z)); px = x - (x - px) * z / zoom; py = y - (y - py) * z / zoom; zoom = z; fitted = false; put(); }
new ResizeObserver(() => (fitted ? fit() : redraw())).observe(view);
view.addEventListener('wheel', (e) => { e.preventDefault(); const b = view.getBoundingClientRect(); if (e.ctrlKey || e.altKey || e.metaKey) zoomTo(zoom * Math.exp(-e.deltaY * .0022), e.clientX - b.left, e.clientY - b.top); else { px -= e.shiftKey ? e.deltaY : e.deltaX; py -= e.shiftKey ? 0 : e.deltaY; fitted = false; put(); } }, { passive: false });

// the moving outline round a Magic Wand selection
const edge = el('canvas', { className: 'edge' }); let edged = '', edgeOf = null, rim = null, step = 0;
function ants() {
  if (!area?.img) { edgeOf = null; return; } over.append(edge); const k = zoom * dpr(), w = Math.round(W * k), h = Math.round(H * k); if (w > 5000) return; if (edgeOf === area && edged === w) return; edgeOf = area; edged = w;
  rim = canvas(w, h); const g = rim.getContext('2d'), img = area.soft ? halfway(area.img) : area.img; for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.drawImage(img, x, y, w, h); g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 3; i++) g.drawImage(img, 0, 0, w, h); edge.width = w; edge.height = h; march();
}
const halfway = (img) => { const c = canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); const im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let i = 3; i < d.length; i += 4) d[i] = d[i] < 128 ? 0 : 255; g.putImageData(im, 0, 0); return c; };
const stripes = (() => { const c = canvas(8, 8), g = c.getContext('2d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 8 < 4 ? '#000' : '#fff'; g.fillRect(x, y, 1, 1); } return c; })();
function march() { if (!edgeOf || !rim) return; const g = edge.getContext('2d'); g.globalCompositeOperation = 'copy'; g.fillStyle = g.createPattern(stripes, 'repeat'); g.setTransform(1, 0, 0, 1, step, 0); g.fillRect(-8, 0, edge.width + 16, edge.height); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(rim, 0, 0); g.globalCompositeOperation = 'source-over'; step = (step + 1) % 8; }
setInterval(march, 110);
let snaps = [], tip = null;
const sides = { text: ['nw', 'ne', 'e', 'se', 'sw', 'w'], image: ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] }, spots = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
function marks() { // outline and handles, kept as page elements so they stay sharp
  over.replaceChildren();
  if (guides) { for (const [l, t, w, h] of [[33.33, 0, 0, 100], [66.66, 0, 0, 100], [0, 33.33, 100, 0], [0, 66.66, 100, 0]]) { const g = el('div', { className: 'guide' }); g.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`; over.append(g); } if (Math.abs(W / H - 16 / 9) < .02) over.append(el('div', { className: 'time', textContent: '12:34' })); }
  lines.forEach(([axis, v], i) => { const g = el('div', { className: 'line ' + axis }); g.style[axis === 'x' ? 'left' : 'top'] = v * zoom + 'px'; g.dataset.line = i; over.append(g); });
  const painting = PAINT.has(tool), bare = !['move', 'text', 'shape', 'arrow'].includes(tool) || (tool === 'move' && !handles && !moving1), solo = !!one();
  for (const l of tool === 'crop' ? [] : chosen()) {
    if (l.type === 'adjust' || !shown(l) || (l.type === 'fill' && l.lock)) continue; const b = el('div', { className: 'box' + (l.lock || bare || !solo ? ' dim' : '') });
    b.style.cssText = `left:${(l.x - l.w / 2) * zoom}px;top:${(l.y - l.h / 2) * zoom}px;width:${l.w * zoom}px;height:${l.h * zoom}px;transform:rotate(${l.rot || 0}deg)`;
    if (solo && !l.lock && !bare && (typing1 !== l.id || l.wrap)) {
      const cur = ['ns', 'nesw', 'ew', 'nwse'];
      for (const k of (l.type === 'text' && !l.wrap && sides.text) || sides.image) { const h = el('div', { className: 'h ' + k }); h.dataset.h = k; h.style.left = spots[k][0] * 100 + '%'; h.style.top = spots[k][1] * 100 + '%'; const a = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 }[k] + (l.rot || 0); h.style.cursor = cur[((Math.round(a / 45) % 4) + 4) % 4] + '-resize'; b.append(h); }
      if (!typing1) { const r = el('div', { className: 'h r', title: 'Rotate' }); r.dataset.h = 'r'; r.style.cssText = 'left:50%;top:-26px'; b.append(r); }
    }
    if (typing1 === l.id) { const [i, j] = range(), p = (q) => q.map(([x, y]) => `${x * zoom},${y * zoom}`).join(' '); b.insertAdjacentHTML('beforeend', `<svg class="type">${i < j ? highlight(l, i, j).map((q) => `<polygon points="${p(q)}"/>`).join('') : (() => { const { a, b: e } = caretAt(l, i); return `<polyline points="${p([a, e])}"/>`; })()}</svg>`); }
    over.append(b);
  }
  const many = group1(); if (many && !bare) { const [x, y, u, v] = many, b = el('div', { className: 'box' }); b.style.cssText = `left:${x * zoom}px;top:${y * zoom}px;width:${(u - x) * zoom}px;height:${(v - y) * zoom}px`; for (const k of ['nw', 'ne', 'se', 'sw']) { const h = el('div', { className: 'h ' + k }); h.dataset.h = k; h.style.cssText = `left:${spots[k][0] * 100}%;top:${spots[k][1] * 100}%;cursor:${k === 'nw' || k === 'se' ? 'nwse' : 'nesw'}-resize`; b.append(h); } if (!typing1) { const r = el('div', { className: 'h r', title: 'Rotate' }); r.dataset.h = 'r'; r.style.cssText = 'left:50%;top:-26px'; b.append(r); } over.append(b); }
  if (box1) { const b = el('div', { className: 'band' }); b.style.cssText = `left:${box1[0] * zoom}px;top:${box1[1] * zoom}px;width:${box1[2] * zoom}px;height:${box1[3] * zoom}px`; over.append(b); }
  for (const [axis, v] of snaps) { const g = el('div', { className: 'g' }); g.style.cssText = axis === 'x' ? `left:${v * zoom}px;top:0;width:1px;height:100%` : `top:${v * zoom}px;left:0;height:1px;width:100%`; over.append(g); }
  if (tip && painting) { const b = tipOf(), t = el('div', { className: 'tip' + (b.t === 'square' ? ' sq' : '') }), n = b.s * zoom * (b.t === 'square' ? .875 : 1); t.style.cssText = `left:${tip[0] * zoom}px;top:${tip[1] * zoom}px;width:${n}px;height:${n * b.r / 100}px;transform:translate(-50%,-50%) rotate(${b.a}deg)`; over.append(t); }
  cropMarks(); drawRulers(); ants(); if (area && !area.img) { const p = area.map(([x, y]) => `${x * zoom},${y * zoom}`).join(' '); over.insertAdjacentHTML('beforeend', `<svg class="ants"><polygon points="${p}"/><polygon points="${p}"/></svg>`); }
}

/* ---------- pointer ---------- */
const at = (e) => { const b = view.getBoundingClientRect(); return [(e.clientX - b.left - px) / zoom, (e.clientY - b.top - py) / zoom]; };
const turn = (x, y, deg) => { const a = deg * Math.PI / 180, k = Math.cos(a), s = Math.sin(a); return [x * k - y * s, x * s + y * k]; };
const inside = (l, x, y) => { let [u, v] = turn(x - l.x, y - l.y, -(l.rot || 0)); if (l.fx) u = -u; if (l.fy) v = -v; return [u + l.w / 2, v + l.h / 2]; };
function hit(x, y) { // topmost layer with something drawn near the pointer
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i]; if (!shown(l) || l.lock || l.type === 'adjust' || l.type === 'group') continue; const [u, v] = inside(l, x, y), m = 10 / zoom; if (u < -m || v < -m || u > l.w + m || v > l.h + m) continue;
    if (l.type === 'text' || (l.type === 'image' && !l.mask)) return l;
    const s = sprite(l, scale, cache), r = Math.max(2, Math.round(m * scale)), d = s.c.getContext('2d').getImageData(Math.round((u + s.pad) * scale) - r, Math.round((v + s.pad) * scale) - r, r * 2, r * 2).data;
    for (let k = 3; k < d.length; k += 16) if (d[k] > 40) return l;
  }
}
// a photo that fills the canvas counts as backdrop: click selects it, dragging over it draws a selection box
const covers = (l) => { if (l.type !== 'image') return false; const b = bounds(l); return b[0] <= 4 && b[1] <= 4 && b[2] >= W - 4 && b[3] >= H - 4; };
function within(l, x, y, u, v) { // does the box pass over anything drawn on this layer
  const b = bounds(l); if (b[2] < x || b[0] > u || b[3] < y || b[1] > v) return false; if (l.type !== 'draw') return true;
  const k = .1, c = canvas(W * k, H * k), g = c.getContext('2d', { willReadFrequently: true }); compose(c, [{ ...l, hide: false }], k, { cache: new Map() }); const X = Math.max(0, Math.floor(x * k)), Y = Math.max(0, Math.floor(y * k)), w = Math.min(c.width, Math.ceil(u * k)) - X, h = Math.min(c.height, Math.ceil(v * k)) - Y; if (w < 1 || h < 1) return false; const d = g.getImageData(X, Y, w, h).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 30) return true; return false;
}
function band(x, y, l, e) {
  const had = e.shiftKey ? [...sel] : [], can = layers.filter((q) => !q.lock && shown(q) && q.type !== 'adjust' && q.type !== 'group' && !covers(q)); let was = '';
  return { move(p, q) { if (!box1 && Math.hypot(p - x, q - y) * zoom < 4) return; box1 = [Math.min(x, p), Math.min(y, q), Math.abs(p - x), Math.abs(q - y)]; const ids = new Set([...had, ...can.filter((o) => within(o, box1[0], box1[1], box1[0] + box1[2], box1[1] + box1[3])).map((o) => o.id)]), key = [...ids].join(); if (key !== was) { was = key; sel = ids; list(); } },
    up() { const moved = box1; box1 = null; if (moved) return refresh(); if (l) select(l.id, e.shiftKey); else if (!e.shiftKey) select([]); } };
}
const group1 = () => { const all = chosen().filter((l) => !l.lock && !l.hide && l.type !== 'adjust'); if (one() || !all.length) return null; const b = all.map(bounds); return [0, 1, 2, 3].map((i) => Math[i < 2 ? 'min' : 'max'](...b.map((q) => q[i]))); };
// what the dragged things can snap to: canvas edges and middle, ruler guides and the other layers. Ctrl turns it off
function snapper(e) {
  if (e.ctrlKey || e.metaKey || !snapping) return null;
  const others = layers.filter((l) => !sel.has(l.id) && !l.hide && l.type !== 'fill' && l.type !== 'adjust' && l.type !== 'group').map(bounds), goals = {};
  for (const [axis, i, j, full] of [['x', 0, 2, W], ['y', 1, 3, H]]) goals[axis] = [0, full / 2, full, ...lines.filter((q) => q[0] === axis).map((q) => q[1]), ...others.flatMap((q) => [q[i], (q[i] + q[j]) / 2, q[j]])];
  return (axis, at, near = 7 / zoom) => { let best = near, line; for (const g of goals[axis]) if (Math.abs(g - at) < best) { best = Math.abs(g - at); line = g; } return line === undefined ? null : { axis, line, off: best }; };
}
const nearest = (hits) => hits.filter(Boolean).sort((a, b) => a.off - b.off)[0];
const SCALED = ['size', 'sw', 'rad', 'ol', 'ls', 'wrap', 'tall', 'gl', 'shb', 'shd', 'isb', 'isd', 'igb', 'bl', 'bx', 'mb', 'pix', 'eng', 'ht', 'ln', 'num', 'dit', 'brk', 'brks'];
function scaleLayer(l, o, k) { l.w = o.w * k; l.h = o.h * k; for (const q of SCALED) if (o[q]) l[q] = o[q] * k; }
// turn layers about one point, from how they were ([layer, copy] pairs)
function rotate(all, deg, [cx, cy]) { for (const [l, o] of all) { const [x, y] = turn(o.x - cx, o.y - cy, deg); Object.assign(l, { x: cx + x, y: cy + y, rot: (((o.rot || 0) + deg) % 360 + 540) % 360 - 180 }); } }
const turnable = () => chosen().filter((l) => !l.lock && l.type !== 'adjust').map((l) => [l, structuredClone(l)]);
const middle = (all) => { const b = all.map(([l]) => bounds(l)); return [0, 1].map((i) => (Math.min(...b.map((q) => q[i])) + Math.max(...b.map((q) => q[i + 2]))) / 2); };
function spinAll(x, y) { // rotate everything selected together, about its middle
  const all = turnable(), c = middle(all), from = Math.atan2(y - c[1], x - c[0]);
  return { move(x, y, e) { const a = (Math.atan2(y - c[1], x - c[0]) - from) * 180 / Math.PI, s = e.shiftKey ? 15 : 90, n = Math.round(a / s) * s; rotate(all, Math.round(e.shiftKey || Math.abs(a - n) < 3 ? n : a), c); }, done() { commit(); } };
}
function scaleAll(h) { // resize everything selected together, from the opposite corner
  const g = group1(), all = chosen().filter((l) => !l.lock && l.type !== 'adjust').map((l) => [l, structuredClone(l)]), fx = h.includes('w') ? g[2] : g[0], fy = h.includes('n') ? g[3] : g[1], w = g[2] - g[0], t = g[3] - g[1];
  const sides1 = [['x', fx, h.includes('w') ? g[0] : g[2]], ['y', fy, h.includes('n') ? g[1] : g[3]]];
  return { move(x, y, e) { let k = Math.max(.03, (Math.abs(x - fx) * w + Math.abs(y - fy) * t) / (w * w + t * t)); snaps = []; const find = snapper(e);
    if (find) { const hit = nearest(sides1.map(([axis, from, edge]) => { const q = find(axis, from + (edge - from) * k); return q && (q.line - from) / (edge - from) >= .03 && { ...q, k: (q.line - from) / (edge - from) }; })); if (hit) { k = hit.k; for (const [axis, from, edge] of sides1) { const q = find(axis, from + (edge - from) * k, .5 / zoom); if (q) snaps.push([axis, q.line]); } } }
    for (const [l, o] of all) { scaleLayer(l, o, k); l.x = fx + (o.x - fx) * k; l.y = fy + (o.y - fy) * k; } }, done() { commit(); } };
}
let space = false, drag = null, typing1 = null; const touches = new Map(); // typing1: the text layer being typed in
view.addEventListener('pointerdown', (e) => {
  if (e.target.closest('.ruler')) return;
  touches.set(e.pointerId, e); view.setPointerCapture(e.pointerId); if (dye && !space && e.button === 0 && touches.size === 1) { drag = dropper(e, (v) => dye.put(v)); return; } if (typing1 && !space && e.button === 0 && touches.size === 1) { const h = e.target.dataset.h, l = one(), [x, y] = at(e); drag = h ? { kind: 'size', h, l, o: structuredClone(l), x, y } : typeDown(x, y, e); return; } if (document.activeElement !== document.body && document.activeElement !== view) document.activeElement.blur(); view.focus({ preventScroll: true });
  if (touches.size === 2) { if (drag?.undo) drag.undo(); const [a, b] = [...touches.values()]; drag = { kind: 'pinch', d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; return; }
  const [x, y] = at(e); if (e.button === 2 && PAINT.has(tool)) return brushBox(e.clientX, e.clientY); if (e.button === 2 && tool === 'move') { const l = hit(x, y); if (l && !sel.has(l.id)) select(l.id); return layerMenu(e, l); }
  if (e.target.dataset.line !== undefined && tool === 'move') { drag = pullLine(+e.target.dataset.line); return; }
  if (space || tool === 'hand' || e.button === 1 || e.button === 2) { drag = { kind: 'pan', x: e.clientX - px, y: e.clientY - py }; view.style.cursor = 'grabbing'; return; }
  if (TOOLS[tool].down) { const go = TOOLS[tool].down(x, y, e); if (go) drag = go; if (go !== undefined) return; }
  const h = e.target.dataset.h;
  if (h && !one()) { drag = h === 'r' ? spinAll(x, y) : scaleAll(h); return; }
  if (h) { const l = one(); drag = { kind: h === 'r' ? 'rotate' : 'size', h, l, o: structuredClone(l), x, y }; return; }
  // with a layer selected, a drag moves it wherever it starts. Ctrl swaps Auto-Select; an empty spot off the picture lets go
  let l = hit(x, y); if (tool === 'move' && auto === (e.ctrlKey || e.metaKey) && (l || (x >= 0 && y >= 0 && x <= W && y <= H)) && chosen().some((q) => !q.lock)) { drag = { kind: 'move', x, y, o: chosen().filter((q) => !q.lock).map((q) => [q, q.x, q.y]), still: true }; if (e.altKey) { duplicate(chosen(), 0); drag.o = chosen().map((q) => [q, q.x, q.y]); } return; }
  if (tool === 'move' && (!l || (covers(l) && !sel.has(l.id)))) { drag = band(x, y, l, e); return; } if (l && e.shiftKey) return select(l.id, true);
  if (!l) return select([]);
  if (!sel.has(l.id) && !sel.has(l.in)) select(l.id); if (e.altKey) duplicate(chosen(), 0);
  drag = { kind: 'move', x, y, o: chosen().filter((q) => !q.lock).map((q) => [q, q.x, q.y]), tap: l, still: true };
});
view.addEventListener('contextmenu', (e) => e.preventDefault());
view.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e); const [x, y] = at(e); if (PAINT.has(tool)) { tip = [x, y]; if (!drag) marks(); }
  if (!drag) { if (bends) { area = [...bends.p, [x, y]]; marks(); } else if (typing1 && !dye) { const l = find(typing1), [u, v] = inside(l, x, y), m = 14 / zoom; view.style.cursor = u > -m && v > -m && u < l.w + m && v < l.h + m ? 'text' : 'default'; } return; } const d = drag;
  if (d.kind === 'pinch') { if (touches.size < 2) return; const [a, b] = [...touches.values()], r = view.getBoundingClientRect(); zoomTo(d.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d.d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top); return; }
  if (d.kind === 'pan') { px = e.clientX - d.x; py = e.clientY - d.y; fitted = false; put(); return; }
  if (d.move) { d.move(x, y, e); hurry = true; redraw(); return; }
  if (d.kind === 'stroke') { for (const m of e.getCoalescedEvents?.() || [e]) d.add(...at(m)); return; }
  if (d.kind === 'move') {
    let dx = x - d.x, dy = y - d.y; if (d.still && Math.hypot(dx, dy) * zoom < 4) return; d.still = false; if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
    for (const [l, ox, oy] of d.o) { l.x = ox + dx; l.y = oy + dy; } snaps = [];
    const find = d.o.length && snapper(e); if (find) {
      const bs = d.o.map(([l]) => bounds(l)), b = [Math.min(...bs.map((q) => q[0])), Math.min(...bs.map((q) => q[1])), Math.max(...bs.map((q) => q[2])), Math.max(...bs.map((q) => q[3]))];
      for (const [axis, i, j] of [['x', 0, 2], ['y', 1, 3]]) {
        const hit = nearest([b[i], (b[i] + b[j]) / 2, b[j]].map((m) => { const q = find(axis, m); return q && { ...q, by: q.line - m }; }));
        if (hit) { for (const [l] of d.o) l[axis] += hit.by; snaps.push([axis, hit.line]); }
      }
    }
  } else if (d.kind === 'rotate') { let a = Math.atan2(y - d.l.y, x - d.l.x) * 180 / Math.PI + 90; if (a > 180) a -= 360; const s = e.shiftKey ? 15 : 90, n = Math.round(a / s) * s; d.l.rot = Math.round(e.shiftKey || Math.abs(a - n) < 3 ? n : a); }
  else if (d.kind === 'size') resize(d, x, y, e);
  hurry = true; redraw(); sync();
});
function resize(d, x, y, e) {
  const { l, o, h } = d, [sx, sy] = spots[h].map((v) => v * 2 - 1); let [u, v] = turn(x - d.x, y - d.y, -(o.rot || 0)); const mid = e.altKey ? 2 : 1;
  let w = Math.max(12, o.w + u * sx * mid), t = Math.max(12, o.h + v * sy * mid);
  const boxy = l.type === 'text' && (typing1 === l.id || !(sx && sy)); // boxy: change the text box, not the letters
  // the sides being dragged, in page terms. A layer turned at an odd angle has no straight side to snap
  snaps = []; const find = !((o.rot || 0) % 90) && snapper(e), moving = !find ? [] : [[sx, 0, o.w], [0, sy, o.h]].flatMap(([a, b, size], n) => { if (!a && !b) return []; const [p, q] = turn(a, b, o.rot || 0), axis = Math.abs(p) > .5 ? 'x' : 'y', sign = Math.sign(axis === 'x' ? p : q); return [{ n, size, axis, sign, from: (axis === 'x' ? o.x : o.y) - (mid === 1 ? sign * size / 2 : 0) }]; });
  const pull = (m, now) => { const q = find(m.axis, m.from + m.sign * now / mid); if (!q) return null; const to = (q.line - m.from) * m.sign * mid; return to >= 12 && { ...q, to, size: m.size }; };
  const even = e.shiftKey && typing1 !== l.id;
  if (even || (sx && sy && !boxy)) { // corners always keep the proportions, and Shift makes the sides keep them too
    let k = Math.max(.02, 12 / Math.min(o.w, o.h), sx && sy ? 1 + ((u * sx * o.w + v * sy * o.h) * mid) / (o.w * o.w + o.h * o.h) : sx ? w / o.w : t / o.h); const hit = nearest(moving.map((m) => pull(m, m.size * k))); if (hit) k = hit.to / hit.size; w = o.w * k; t = o.h * k;
      if (l.type === 'text') { l.size = Math.max(8, o.size * k); l.ol = o.ol * k; l.ls = (o.ls || 0) * k; } else if (l.sw) l.sw = Math.max(1, o.sw * k); if (l.rad) l.rad = o.rad * k;
  } else { if (!sx) w = o.w; if (!sy) t = o.h; for (const m of moving) { const q = pull(m, m.n ? t : w); if (q) m.n ? (t = q.to) : (w = q.to); } }
  l.w = w; l.h = t; if (l.type === 'text') { const a = l.align; l.align = 'center'; if (boxy && !even) { l.wrap = !sx ? o.wrap || o.w : l.warp ? Math.max(60, o.wrap || layout(o).w) + (w - o.w) : Math.max(40, w); if (sy) l.tall = t; } else if (o.wrap) { l.wrap = o.wrap * w / o.w; if (o.tall) l.tall = o.tall * w / o.w; } l.w = 0; fitText(l); l.align = a; }
  const [mx, my] = e.altKey ? [0, 0] : turn((l.w - o.w) / 2 * sx, (l.h - o.h) / 2 * (l.type === 'text' && !sy && !even ? 1 : sy), o.rot || 0); l.x = o.x + mx; l.y = o.y + my;
  if (moving.length) { const box = bounds(l); for (const m of moving) { const q = find(m.axis, box[(m.axis === 'x' ? 0 : 1) + (m.sign > 0 ? 2 : 0)], .6); if (q) snaps.push([m.axis, q.line]); } }
}
function drop1(e) {
  touches.delete(e.pointerId); const d = drag; if (!d) return; if (d.kind === 'pinch' && touches.size) return; drag = null; snaps = []; hurry = false; cursors();
  if (d.kind === 'stroke') return d.done(); if (d.up || d.kind === 'type') { d.up?.(); return redraw(); } if (d.done) { d.done(); return refresh(); }
  if (d.kind !== 'pan' && d.kind !== 'pinch') { commit(); sync(); } redraw();
}
view.addEventListener('pointerup', drop1); view.addEventListener('pointercancel', drop1); view.addEventListener('pointerleave', () => { tip = null; redraw(); });
view.addEventListener('mousedown', (e) => { if (typing1) e.preventDefault(); });
view.addEventListener('dblclick', (e) => { if (typing1 || dye || tool !== 'move') return; const l = hit(...at(e)); if (l?.type === 'text' && (auto || !chosen().some((q) => !q.lock) || sel.has(l.id))) { select(l.id); editText(); } });

/* ---------- drawing and erasing ---------- */
// a copy of the layer's mask to paint on in page coordinates, whatever the layer's turn, flip or crop
function openMask(l) {
  const a = l.type === 'image' ? assets.get(l.asset) : { w: l.w, h: l.h }, old = l.mask, had = old && assets.get(old), up = l.type === 'image' ? Math.max(1, l.w / l.src[2], l.h / l.src[3]) : 1; // a small picture stretched large needs a finer mask than its own pixels, or cut edges blur and step
  const k = Math.min(up, 2400 / Math.max(a.w, a.h)), m = had && had.w >= Math.floor(a.w * k) ? canvas(had.w, had.h) : canvas(a.w * k, a.h * k), g = m.getContext('2d');
  if (had) g.drawImage(had.img, 0, 0, m.width, m.height); else g.fillRect(0, 0, m.width, m.height);
  const src = l.type === 'image' ? l.src : [0, 0, l.w, l.h], fx = m.width / a.w * src[2] / l.w, fy = m.height / a.h * src[3] / l.h, map = (x, y) => { const [u, v] = inside(l, x, y); return [src[0] * m.width / a.w + u * fx, src[1] * m.height / a.h + v * fy]; };
  const o = map(0, 0), p = map(1, 0), q = map(0, 1); g.setTransform(p[0] - o[0], p[1] - o[1], q[0] - o[0], q[1] - o[1], ...o); return { m, g, old, k: Math.max(fx, fy) };
}
const setMask = (l, m) => { const id = 'm' + newId(); assets.set(id, { img: m, w: m.width, h: m.height }); l.mask = id; };

/* ---------- selections: a list of points, or a page-sized picture in `img` ---------- */
const trace = (g, a) => { g.fillStyle = '#000'; if (a.img) return g.drawImage(a.img, 0, 0, W, H); g.beginPath(); a.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); g.fill(); };
const picture = (a) => { const c = canvas(W, H); if (a) trace(c.getContext('2d'), a); return c; };
const JOIN = { add: 'source-over', cut: 'destination-out', both: 'destination-in' };
function join(old, made, how) { if (!how || !old) return how === 'cut' || how === 'both' ? old : made; if (!made) return old; const c = picture(old), g = c.getContext('2d'); g.globalCompositeOperation = JOIN[how]; trace(g, made); return { img: c, soft: old.soft || made.soft }; }
function feathered(a, r) { // a selection with softened edges. Its edge pixels carry on past the canvas, so the canvas border stays fully selected
  if (!a || !r) return a; const src = picture(a), p = Math.ceil(r * 1.5), big = canvas(W + p * 2, H + p * 2), g = big.getContext('2d'), across = [[0, 1, 0, p], [0, W, p, W], [W - 1, 1, W + p, p]], down = [[0, 1, 0, p], [0, H, p, H], [H - 1, 1, H + p, p]];
  for (const [sx, sw, x, w] of across) for (const [sy, sh, y, h] of down) g.drawImage(src, sx, sy, sw, sh, x, y, w, h);
  const out = canvas(W, H); out.getContext('2d').drawImage(blurred(big, r / 2), -p, -p); return { img: out, soft: true };
}
let selMode = ''; const joining = (e) => (e.shiftKey && e.altKey ? 'both' : e.shiftKey ? 'add' : e.altKey ? 'cut' : selMode);
function invert() { const c = canvas(W, H), g = c.getContext('2d'); g.fillRect(0, 0, W, H); if (area) { g.globalCompositeOperation = 'destination-out'; trace(g, area); } area = { img: c, soft: area?.soft }; redraw(); }
function maskArea(keep) { // delete the selection's inside, or keep only the inside
  const l = one(); if (!area || !l) return say('Select a layer first'); if (l.lock) return say('The layer is locked');
  const { m, g } = openMask(l); g.globalCompositeOperation = keep ? 'destination-in' : 'destination-out'; trace(g, area); setMask(l, m); if (keep) area = null; commit(); refresh();
}

/* ---------- Magic Wand and Magic Eraser ---------- */
const wand = { tol: 32, near: true, all: false, feather: 0 }; let wandAt = null;
function similar(x, y, l) { // the pixels close in colour to the one at x, y
  x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return null;
  const page = canvas(W, H); compose(page, l ? [{ ...l, op: 1, blend: '', hide: false, ol: l.type === 'text' ? l.ol : 0, gl: 0, sh: 0, ov: 0 }] : layers, 1);
  const g = page.getContext('2d', { willReadFrequently: true }), im = g.getImageData(0, 0, W, H), d = im.data, n = W * H, s = (y * W + x) * 4, [r, v, b, a] = d.subarray(s, s + 4), tol = wand.tol, on = new Uint8Array(n);
  const far = (i) => { i *= 4; const q = d[i + 3]; return !q && !a ? 0 : Math.max(Math.abs(d[i] - r), Math.abs(d[i + 1] - v), Math.abs(d[i + 2] - b), Math.abs(q - a)); };
  if (!wand.near) { for (let i = 0; i < n; i++) if (far(i) <= tol) on[i] = 255; }
  else { const todo = [y * W + x]; while (todo.length) { let i = todo.pop(); if (on[i]) continue; const row = i - i % W; while (i > row && !on[i - 1] && far(i - 1) <= tol) i--; let up = false, low = false;
    for (; i < row + W && !on[i] && far(i) <= tol; i++) { on[i] = 255; if (i >= W) { const q = !on[i - W] && far(i - W) <= tol; if (q && !up) todo.push(i - W); up = q; } if (i < n - W) { const q = !on[i + W] && far(i + W) <= tol; if (q && !low) todo.push(i + W); low = q; } } } }
  const out = new Uint8Array(on); for (let i = 0; i < n; i++) if (!on[i] && ((i % W && on[i - 1]) || ((i + 1) % W && on[i + 1]) || (i >= W && on[i - W]) || (i < n - W && on[i + W]))) out[i] = Math.max(0, 255 * (1 - (far(i) - tol) / (tol + 40))); // soft edge
  for (let i = 0; i < n; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 0; d[i * 4 + 3] = out[i]; } g.putImageData(im, 0, 0); return { img: page };
}
function wandLayer(x, y) { // the selected layer, or the one under the pointer if that layer has nothing there
  let l = one(); const b = l && l.type !== 'adjust' && inside(l, x, y); if (!b || b[0] < 0 || b[1] < 0 || b[0] > l.w || b[1] > l.h) { l = hit(x, y); if (l) select(l.id); } return l;
}
function useWand(x, y, e) { const l = wandLayer(x, y); if (!l && !wand.all) return say('No layer selected'); const how = joining(e), old = area; area = join(old, feathered(similar(x, y, wand.all ? null : l), wand.feather), how); wandAt = { x, y, how, old, area }; options(); redraw(); }
function againWand() { if (!wandAt || !area || wandAt.area !== area) return; const l = one(); if (!l && !wand.all) return; area = wandAt.area = join(wandAt.old, feathered(similar(wandAt.x, wandAt.y, wand.all ? null : l), wand.feather), wandAt.how); redraw(); }
function magicErase(x, y) { const l = wandLayer(x, y); if (!l) return say('No layer selected'); if (l.lock) return say('The layer is locked'); const a = region(l, x, y); if (!a) return; const { m, g } = openMask(l); g.globalCompositeOperation = 'destination-out'; trace(g, a); setMask(l, m); commit(); refresh(); }

/* ---------- Paint Bucket ---------- */
function region(l, x, y) { let a = x === undefined ? { img: picture(area || [[0, 0], [W, 0], [W, H], [0, H]]) } : similar(x, y, wand.all ? null : l); if (a && area && x !== undefined) { const g = a.img.getContext('2d'); g.globalCompositeOperation = 'destination-in'; trace(g, area); g.globalCompositeOperation = 'source-over'; } if (a && area?.soft) a.soft = true; return a; }
function pour(l, a, colour) { // colour the region a on layer l
  const grown = canvas(W, H), gg = grown.getContext('2d'); for (const [x, y] of a.soft ? [[0, 0]] : [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [1, 1], [-1, -1], [1, -1], [-1, 1]]) gg.drawImage(a.img, x, y); // tuck the fill under soft edges, so no seam shows
  const flat = silhouette(grown, colour);
  if (l?.type === 'image') {
    const old = assets.get(l.asset), n = canvas(old.w, old.h), g = n.getContext('2d'), m = l.mask && openMask(l), src = l.src, o = (x, y) => { const [u, v] = inside(l, x, y); return [src[0] + u * src[2] / l.w, src[1] + v * src[3] / l.h]; }, z = o(0, 0), p = o(1, 0), q = o(0, 1);
    g.drawImage(old.img, 0, 0); g.setTransform(p[0] - z[0], p[1] - z[1], q[0] - z[0], q[1] - z[1], ...z); g.drawImage(flat, 0, 0); const id = 'a' + newId(); assets.set(id, { img: n, w: n.width, h: n.height, blob: null }); l.asset = id; if (m) { trace(m.g, a); setMask(l, m.m); }
  } else {
    if (l?.type !== 'draw' || l.lock) { l = ready(drawing('Fill')); const top = one(), at1 = top && !top.lock ? layers.indexOf(top) + 1 : layers.length; layers.splice(at1, 0, l); sel = new Set([l.id]); }
    const [lw, lh] = own(l), n = canvas(lw, lh), g = n.getContext('2d'), o = (x, y) => { const [u, v] = inside(l, x, y); return [u * lw / l.w, v * lh / l.h]; }, z = o(0, 0), p = o(1, 0), q = o(0, 1); g.setTransform(p[0] - z[0], p[1] - z[1], q[0] - z[0], q[1] - z[1], ...z); g.drawImage(flat, 0, 0);
    const id = 'a' + newId(); assets.set(id, { img: n, w: lw, h: lh, blob: null }); l.strokes.push({ fill: id });
  }
}
function fillAt(x, y, colour = ink.fg) { // x left out: the whole layer or the whole selection
  let l = x === undefined ? one() : wandLayer(x, y); l ||= layers.findLast((q) => q.type === 'fill' && ['solid', 'linear', 'radial'].includes(q.kind) && !q.hide); if (l?.type === 'adjust') return say('This layer has no pixels to fill'); if (l?.lock && l.type !== 'fill') return say('The layer is locked');
  if (l && !area && ['text', 'shape', 'fill'].includes(l.type)) { l.c = colour; if (l.type === 'text') delete l.runs; if (l.kind === 'linear' || l.kind === 'radial') l.kind = 'solid'; }
  else { const a = region(l, x, y); if (!a) return; pour(l, a, colour); }
  commit(); refresh();
}

const tipOf = () => (tool === 'eraser' ? rubber : tool === 'brush' ? brush : mend), putPic = (img, blob = null) => { const id = 'a' + newId(); assets.set(id, { img, w: img.width, h: img.height, blob }); return id; };
function startStroke(x, y) {
  let l = one(); const { s, h, t, a, r, sp, sc, js, ja, o } = tipOf(), onMask = l?.mask && maskOn === l.id, made = { p: [], s, c: tool === 'brush' && !onMask ? ink.fg : '#000000', h, t, a, r, sp, sc, js, ja, q: 1 + Math.floor(Math.random() * 9999) };
  if (tool === 'brush' && !onMask) {
    if (l?.type !== 'draw' || l.lock) l = add(drawing(`Layer ${layers.length}`));
    const [lw, lh] = own(l); made.s *= lw / l.w; made.a -= l.rot || 0; if (o < 100) made.o = o; if (area) { const n = canvas(lw, lh), g = n.getContext('2d'), f = (x, y) => { const [u, v] = inside(l, x, y); return [u * lw / l.w, v * lh / l.h]; }, z = f(0, 0), p = f(1, 0), q = f(0, 1); g.setTransform(p[0] - z[0], p[1] - z[1], q[0] - z[0], q[1] - z[1], ...z); g.drawImage(picture(area), 0, 0); made.clip = putPic(n); } l.strokes.push(made);
    const put1 = (u, v) => { [u, v] = inside(l, u, v); made.p.push(Math.round(u * lw / l.w * 10) / 10, Math.round(v * lh / l.h * 10) / 10); hurry = true; redraw(); };
    put1(x, y); drag = { kind: 'stroke', add: put1, done: () => { hurry = false; commit(); redraw(); } }; return;
  }
  if (!l || (l.type === 'adjust' && !onMask)) { l = hit(x, y); if (!l) return say('No layer selected'); select(l.id); } if (l.lock && !onMask) return say('The layer is locked');
  // a mask covers the whole photo (or the layer's box); see-through means erased. On a mask, light colours show and dark ones hide
  const light1 = rgb(ink.fg).reduce((p, q) => p + q, 0) > 382, back = onMask ? (tool === 'brush' ? light1 : !light1) : rubber.back, { m, g, k, old } = openMask(l), id = newId(), was = {}, whole = o < 100 || area; let n = 0;
  const start1 = whole && canvas(m.width, m.height), t2 = whole && canvas(m.width, m.height), tg = whole && t2.getContext('2d'); if (whole) { start1.getContext('2d').drawImage(m, 0, 0); tg.setTransform(g.getTransform()); }
  const lim = area && canvas(m.width, m.height), both = area && canvas(m.width, m.height); if (area) { const q = lim.getContext('2d'); q.setTransform(g.getTransform()); q.drawImage(picture(area), 0, 0); }
  const rub = (u, v) => {
    made.p.push(u, v);
    if (whole) { dabs(tg, made, k, was); let s1 = t2; if (lim) { s1 = both; const q = both.getContext('2d'); q.globalCompositeOperation = 'copy'; q.drawImage(lim, 0, 0); q.globalCompositeOperation = 'source-in'; q.drawImage(t2, 0, 0); } g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.drawImage(start1, 0, 0); g.globalCompositeOperation = back ? 'source-over' : 'destination-out'; g.globalAlpha = o / 100; g.drawImage(s1, 0, 0); g.restore(); }
    else { g.globalCompositeOperation = back ? 'source-over' : 'destination-out'; dabs(g, made, k, was); }
    const name = id + n++; assets.delete(l.mask === old ? '' : l.mask); assets.set(name, { img: m, w: m.width, h: m.height }); l.mask = name; hurry = true; redraw();
  };
  rub(x, y); drag = { kind: 'stroke', add: rub, done: () => { hurry = false; commit(); redraw(); } };
}

/* ---------- photos ---------- */
async function addAsset(blob) {
  const url = URL.createObjectURL(blob), img = new Image(); img.src = url; try { await img.decode(); } catch (_) { URL.revokeObjectURL(url); throw new Error('Could not open that file'); }
  let w = img.naturalWidth || 1200, h = img.naturalHeight || 1200; const vector = blob.type.includes('svg'), k = vector ? 2048 / Math.max(w, h) : Math.min(1, Math.sqrt(24e6 / (w * h)));
  const cv = canvas(w * k, h * k), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
  const id = 'a' + newId(); assets.set(id, { img: cv, w: cv.width, h: cv.height, blob: k < 1 || vector ? null : blob }); return id;
}
function cover(l) { const a = assets.get(l.asset), r = l.w / l.h, w = Math.min(a.w, a.h * r), h = w / r; l.src = [(a.w - w) / 2, (a.h - h) / 2, w, h]; }
let target = null; const choose = (slot) => { target = slot || null; $('pick').multiple = !slot; $('pick').click(); };
$('pick').onchange = async (e) => { const files = [...e.target.files]; e.target.value = ''; for (const f of files) await addPhoto(f, target); target = null; };
async function addPhoto(blob, slot, name) {
  try {
    const id = await addAsset(blob), a = assets.get(id); name ||= (blob.name || 'Photo').replace(/\.\w+$/, '').slice(0, 28); slot = slot && find(slot.id);
    if (slot) { slot.asset = id; slot.name = name; delete slot.mask; cover(slot); commit(); select(slot.id); return; }
    const k = Math.min(W * .8 / a.w, H * .8 / a.h, 1.5); add({ type: 'image', name, asset: id, src: [0, 0, a.w, a.h], x: W / 2, y: H / 2, w: a.w * k, h: a.h * k, rad: 0, ol: 0, olc: '#ffffff' }); setTool('move');
  } catch (e) { say(e.message); }
}
async function cutOut(l) {
  say('Removing background…', true);
  try { const m = await findSubject(assets.get(l.asset)), id = 'm' + newId(); assets.set(id, { img: m, w: m.width, h: m.height }); const live = find(l.id); if (live) { live.mask = id; commit(); refresh(); } say('Background removed'); } catch (e) { console.warn(e); say('Could not remove the background'); }
}
let clip = [], clipPic = null;
addEventListener('paste', (e) => {
  if (e.target.matches('input,textarea') || sheet.open) return; const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/')), t = e.clipboardData.getData('text/plain');
  if (atHome()) { if (files.length) { e.preventDefault(); openAny(files[0]); } return; } if (files.length) files.forEach((f) => addPhoto(f)); else if (t === 'thumbnail-pixels' && clipPic) add(structuredClone(clipPic)); else if (t === 'thumbnail-layers' && clip.length) duplicate(clip); else if (t.trim()) addText({ text: t.trim().slice(0, 200) }); e.preventDefault();
});
for (const kind of ['copy', 'cut']) addEventListener(kind, (e) => {
  if (e.target.matches?.('input,textarea') || String(getSelection())) return; if (area) { copyArea(kind === 'cut', false); e.clipboardData.setData('text/plain', 'thumbnail-pixels'); return e.preventDefault(); }
  if (!chosen().length) return; clip = structuredClone(chosen()); e.clipboardData.setData('text/plain', 'thumbnail-layers'); e.preventDefault(); if (kind === 'cut') remove();
});
addEventListener('dragover', (e) => e.dataTransfer.types.includes('Files') && e.preventDefault());
addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); for (const f of e.dataTransfer.files) if (atHome() || /\.(thumb|json|psd|psb)$/i.test(f.name)) openAny(f); else addPhoto(f); });

/* ---------- saving ---------- */
const toBlob = (cv, type, q) => new Promise((ok) => cv.toBlob(ok, type, q));
function give(blob, name) { if (window.saveFile) return window.saveFile(blob, name); const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
const title = () => (docs[di]?.name || 'thumbnail').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'thumbnail';
async function render(width) { await needFonts(); const cv = canvas(width, width * H / W); compose(cv, layers, width / W); return cv; }
const sheet = $('sheet'); sheet.onclick = (e) => { if (e.target === sheet) sheet.close(); };
function open1(name, ...kids) { const x = el('button', { innerHTML: icon('close'), onclick: () => sheet.close() }); x.setAttribute('aria-label', 'Close'); sheet.replaceChildren(el('div', { className: 'top' }, el('h2', { textContent: name }), x), ...kids); if (!sheet.open) sheet.showModal(); }
let out = { k: 1, t: 'image/jpeg' };
function saveSheet() {
  const pick = (n, k, list) => { const s = el('select', { onchange: () => { out[k] = isNaN(s.value) ? s.value : +s.value; } }); for (const [t, v] of list) s.append(el('option', { textContent: t, value: v, selected: out[k] === v })); return el('label', { className: 'f w' }, el('span', { textContent: n }), s); };
  const z = Math.min(520 / W, 420 / H), cv = canvas(W * z * 2, H * z * 2), sizes = [...new Set([W * 2, W * 1.5, W, W / 2, ...(Math.abs(W / H - 16 / 9) < .01 ? [3840, 1920, 1280] : [])].map(Math.round))].filter((w) => w * w * H / W < 6e7).sort((p, q) => q - p); cv.style.aspectRatio = W + '/' + H; if (!sizes.includes(out.w)) out.w = W; compose(cv, layers, z * 2); const go = el('button', { className: 'main', textContent: 'Export', onclick: async () => { go.disabled = true; await new Promise((r) => setTimeout(r, 30)); const b = await toBlob(await render(out.w), out.t, .93); if (b) { give(b, `${title()}.${out.t === 'image/png' ? 'png' : 'jpg'}`); say(`Exported ${b.size > 1e6 ? (b.size / 1e6).toFixed(1) + ' MB' : Math.round(b.size / 1e3) + ' KB'}`); } else say('Not enough memory. Choose a smaller size'); sheet.close(); } });
  open1('Export As', el('div', { className: 'export' }, cv, el('div', {}, pick('Format', 't', [['JPG', 'image/jpeg'], ['PNG', 'image/png']]), pick('Size', 'w', sizes.map((w) => [`${w} x ${Math.round(w * H / W)}${w === W ? ' (100%)' : ''}`, w])), el('div', { className: 'foot' }, el('button', { textContent: 'Cancel', onclick: () => sheet.close() }), go)))); go.focus();
}
async function preview() {
  const flat = await render(Math.min(1280, 720 * W / H)), big = canvas(1280, 720), bg = big.getContext('2d'); bg.fillRect(0, 0, 1280, 720); bg.drawImage(flat, (1280 - flat.width) / 2, (720 - flat.height) / 2); const copy = (w) => { const k = canvas(w * 2, w * 9 / 8), g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, k.width, k.height); return k; }, pic = (w, t = '12:34') => el('div', { className: 'pic' }, copy(w), el('b', { textContent: t }));
  const name = el('input', { type: 'text', value: '', placeholder: 'Video title' }), box = el('div', { className: 'yt' }), t = () => name.value || 'Video title', side = el('div'); let heads = [];
  const row = () => { const h = el('h3'); heads.push(h); return el('div', { className: 'row' }, pic(168), el('div', {}, h, el('small', { textContent: 'Channel' }))); }, h1 = el('h3'); heads.push(h1); side.append(el('p', { textContent: 'Suggested' }), row(), el('p', { textContent: 'Smallest' }), (() => { const s = pic(120); s.style.width = '96px'; return s; })());
  box.append(el('div', {}, el('p', { textContent: 'Home' }), pic(480), h1, el('small', { textContent: 'Channel · 1 day ago' })), side); const set = () => heads.forEach((h) => (h.textContent = t())); name.oninput = set; set();
  const blur = field(S('v', 'Squint test', 100), { v: 0 }, () => {}), slide = blur.querySelector('input[type=range]'), squint = () => box.querySelectorAll('canvas').forEach((k) => (k.style.filter = +slide.value ? `blur(${(slide.value / 100 * k.clientWidth * .035).toFixed(2)}px)` : '')); blur.classList.add('squint'); blur.title = 'Blurs the thumbnail. If you can still tell what it is, it reads well at a glance.'; blur.addEventListener('input', () => setTimeout(squint));
  const day = el('button', { textContent: 'Light / Dark', onclick: () => box.classList.toggle('day') }); open1('YouTube Preview', name, box, el('div', { className: 'btns' }, blur, day)); sheet.querySelector('.btns').style.marginTop = '12px';
}
async function pack() { const used = new Set(layers.flatMap((l) => [l.asset, l.mask, ...(l.strokes || []).flatMap((s) => [s.fill, s.clip]), ...(l.type === 'text' ? fontsOf(l).filter((f) => f.startsWith('own:')) : [])])), files = {}; for (const id of used) { const a = assets.get(id); if (!a) continue; const b = a.blob || (a.blob = await toBlob(a.img, 'image/png')); files[id] = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); } return JSON.stringify({ app: 'thumbnail-maker', v: 2, name: docs[di].name, W, H, lines, layers, files }); }
async function keepProject() { give(new Blob([await pack()], { type: 'application/json' }), title() + '.thumb'); docs[di].safe = now; tabs(); say('Saved'); }
// earlier drafts marked second-colour words with *stars*
function upgrade(l) { if (l.type === 'text' && l.hic) { let hi = false, t = ''; const st = [], two = { c: l.hic }; for (const q of l.text) if (q === '*') hi = !hi; else { t += q; for (let i = 0; i < q.length; i++) st.push(hi ? two : PLAIN); } l.text = t; keepRuns(l, st); delete l.hic; } return true; }
const KINDS = new Set(['text', 'image', 'shape', 'fill', 'draw', 'adjust', 'group']), known = (l) => l && upgrade(l) && KINDS.has(l.type) && (l.type === 'group' || [l.x, l.y, l.w, l.h].every(Number.isFinite)) && (l.type !== 'shape' || Object.hasOwn(SHAPES, l.kind)) && (l.type !== 'fill' || Object.hasOwn(FILLS, l.kind));
async function restore(id, blob) { if (id.startsWith('own:')) return useFont(id.slice(4), blob); const img = await createImageBitmap(blob); assets.set(id, { img, w: img.width, h: img.height, blob }); }
async function openProject(f) {
  try { const d = JSON.parse(await f.text()); if (d.app !== 'thumbnail-maker' || !d.layers.every(known)) throw 0; for (const [id, u] of Object.entries(d.files)) { if (!/^data:/.test(u)) throw 0; const [head, body] = u.split(','), raw = atob(body); await restore(id, new Blob([Uint8Array.from(raw, (x) => x.charCodeAt(0))], { type: head.slice(5).split(';')[0] })); } newDoc({ name: String(d.name || f.name.replace(/\.\w+$/, '')).slice(0, 60), W: +d.W || 1920, H: +d.H || 1080, layers: d.layers, lines: Array.isArray(d.lines) ? d.lines.filter((q) => (q[0] === 'x' || q[0] === 'y') && isFinite(q[1])) : [] }); needFonts(); } catch (e) { console.warn(e); say('Not a .thumb project file'); }
}
$('pickp').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openAny(f); };
async function openAny(f) { await begun; return (/\.ps[db]$/i.test(f.name || '') ? openPSD : /\.(thumb|json)$/i.test(f.name || '') ? openProject : openPicture)(f); }

/* ---------- the draft is kept in this browser, so a refresh loses nothing ---------- */
const db = new Promise((ok) => { try { const r = indexedDB.open('thumbnail-maker', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (_) { ok(null); } });
const store = async (what, ...a) => { const d = await db; if (!d) return; return new Promise((ok) => { try { const s = d.transaction('kv', what.startsWith('get') ? 'readonly' : 'readwrite').objectStore('kv'), r = what === 'put' ? s.put(a[1], a[0]) : s[what](...a); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); } catch (_) { ok(); } }); };
/* ---------- open projects: one tab each ---------- */
const docs = []; let di = -1, cropBox = null, moving1 = null, snapping = true;
const hold = () => { if (docs[di]) Object.assign(docs[di], { layers, sel, past, next, now, names, W, H, zoom, px, py, fitted, area, lines }); };
function showDoc(i) {
  if (dye) dye.end(true); if (typing1) endText(); hold(); di = i; const d = docs[i]; ({ layers, sel, past, next, now, names, zoom, px, py, fitted, area, lines } = d); setSize(d.W, d.H); cropBox = null; maskOn = null; if (fitted) fit(); else put(); if (tool === 'crop') startCrop(); $('style').hidden = true; tabs(); needFonts(); refresh(); keepDraft();
}
function newDoc({ fresh = false, name = 'New Project', W: w, H: h, layers: list1, lines: ln = [] }) {
  if (typing1) endText(); hold(); if (docs.length === 1 && docs[0].fresh && !past.length && now === docs[0].safe) { docs.length = 0; di = -1; } const now1 = JSON.stringify({ W: w, H: h, layers: list1 }); docs.push({ name, fresh, t: Date.now(), layers: list1, sel: new Set(), past: [], next: [], now: now1, safe: now1, names: ['New'], W: w, H: h, zoom: .5, px: 0, py: 0, fitted: true, area: null, lines: ln }); showDoc(docs.length - 1); if (!fresh) leaveHome();
}
function closeDoc(i) {
  const d = docs[i], state = i === di ? now : d.now, go = () => { if (sheet.open) sheet.close(); if (docs.length === 1) { hold(); if (!d.fresh) toRecent(d); docs.length = 0; di = -1; newDoc({ fresh: true, W: 1920, H: 1080, layers: blank(1920, 1080) }); return goHome(); } hold(); if (!d.fresh) toRecent(d); docs.splice(i, 1); const to = i < di ? di - 1 : Math.min(di, docs.length - 1); di = -1; showDoc(to); };
  if (state === d.safe) return go(); open1('Close Project', el('p', { textContent: `Save changes to “${d.name}” before closing?` }), el('div', { className: 'foot' }, el('button', { textContent: 'Don’t Save', onclick: go }), el('button', { textContent: 'Cancel', onclick: () => sheet.close() }), el('button', { className: 'main', textContent: 'Save', onclick: async () => { if (i !== di) showDoc(i); await keepProject(); go(); } })));
}
function tabs() { // the row of open projects
  $('tab').replaceChildren(...docs.map((d, i) => { const live = i === di, b = el('span', { className: live ? 'on' : '' }, el('button', { type: 'button', textContent: d.name + ((live ? now : d.now) !== d.safe ? ' *' : ''), title: `${d.name}  ${live ? W : d.W} x ${live ? H : d.H}`, onclick: () => i !== di && showDoc(i), ondblclick: () => rename(i) }), ib('close', `Close ${d.name}`, () => closeDoc(i))); return b; }), ib('plus', 'New project (Ctrl+Alt+N)', newSheet)); $('tab').prepend(Object.assign(ib('house', 'Home', goHome), { id: 'house' }));
}
function rename(i) { const n = el('input', { type: 'text', value: docs[i].name, maxLength: 60 }), ok = () => { docs[i].name = n.value.trim() || docs[i].name; tabs(); keepDraft(); sheet.close(); }; n.setAttribute('aria-label', 'Name'); n.onkeydown = (e) => e.key === 'Enter' && ok(); open1('Rename Project', n, el('div', { className: 'foot' }, el('button', { textContent: 'Cancel', onclick: () => sheet.close() }), el('button', { className: 'main', textContent: 'OK', onclick: ok }))); n.select(); }
async function openPicture(f) { try { const id = await addAsset(f), a = assets.get(id), k = Math.min(1, 8000 / Math.max(a.w, a.h)), w = Math.round(a.w * k), h = Math.round(a.h * k), name = (f.name || 'Photo').replace(/\.\w+$/, '').slice(0, 60); newDoc({ name, W: w, H: h, layers: [{ type: 'image', id: newId(), name: 'Background', asset: id, src: [0, 0, a.w, a.h], x: w / 2, y: h / 2, w, h, rad: 0, ol: 0, olc: '#ffffff' }] }); } catch (e) { say(e.message); } }

/* ---------- drafts are kept in this browser, so a refresh loses nothing ---------- */
const picsOf = (list1) => list1.flatMap((l) => [l.asset, l.mask, ...(l.strokes || []).flatMap((s) => [s.fill, s.clip])]).filter(Boolean);
let draftTimer; const saved = new Set(); const keepDraft = () => { tabs(); clearTimeout(draftTimer); draftTimer = setTimeout(async () => {
  hold(); const used = new Set([...docs, ...shut].flatMap((d) => picsOf(JSON.parse(d.now).layers))); for (const id of used) if (!saved.has(id)) { const a = assets.get(id); if (!a) continue; a.blob ||= await toBlob(a.img, 'image/png'); if (a.blob) { await store('put', id, a.blob); saved.add(id); } }
  await store('put', 'draft', JSON.stringify({ di, docs: docs.filter((d) => !d.fresh || d.past.length || d.now !== d.safe).map(({ name, now: n, safe, lines: ln, t }) => ({ name, now: n, same: n === safe, lines: ln, t })), shut })); for (const k of (await store('getAllKeys')) || []) if (k !== 'draft' && !k.startsWith('own:') && !used.has(k)) { await store('delete', k); saved.delete(k); }
}, 700); };
async function start() {
  let d = null; const back = []; try {
    d = JSON.parse((await store('get', 'draft')) || 'null'); if (Array.isArray(d)) d = { di: 0, docs: [{ name: 'New Project', now: JSON.stringify({ W: 1920, H: 1080, layers: d }) }] }; // one-project drafts from before
    if (d) { for (const k of (await store('getAllKeys')) || []) if (k !== 'draft') { await restore(k, await store('get', k)).catch(() => {}); saved.add(k); } for (const q of d.docs) { const s = JSON.parse(q.now); s.layers = s.layers.filter(known); if (s.layers.length && picsOf(s.layers).every((id) => assets.has(id)) && s.W > 0 && s.H > 0) back.push({ ...q, ...s }); } for (const q of d.shut || []) { const s = JSON.parse(q.now); if (s.layers.every(known) && picsOf(s.layers).every((id) => assets.has(id))) shut.push(q); } }
  } catch (_) {}
  tool = 'move'; if (back.length) { for (const q of back) { const now1 = JSON.stringify({ W: q.W, H: q.H, layers: q.layers }); docs.push({ name: q.name, t: q.t, layers: q.layers, sel: new Set(), past: [], next: [], now: now1, safe: q.same ? now1 : '', names: ['Open'], W: q.W, H: q.H, zoom: .5, px: 0, py: 0, fitted: true, area: null, lines: q.lines || [] }); } dirty = false; showDoc(Math.max(0, Math.min(docs.length - 1, d.di | 0))); }
  else { dirty = false; newDoc({ fresh: true, W: 1920, H: 1080, layers: blank(1920, 1080) }); }
  setTool('move'); panel(); recents(); needFonts().then(recents);
}
const blank = (w, h, c1 = '#ffffff') => (c1 ? [{ ...fill('solid', { name: 'Background', c: c1 }), id: newId(), x: w / 2, y: h / 2, w, h }] : [{ ...drawing('Layer 1'), id: newId(), x: w / 2, y: h / 2, w, h, W: w, H: h }]);
