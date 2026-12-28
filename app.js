// The editor: selection, dragging, panels, history and saving. Drawing itself lives in engine.js.
const $ = (i) => document.getElementById(i), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const ICONS = { undo: 'M8 5 4 9l4 4M4 9h9a5 5 0 0 1 0 10h-3', redo: 'm16 5 4 4-4 4M20 9h-9a5 5 0 0 0 0 10h3', minus: 'M6 12h12', plus: 'M6 12h12M12 6v12', guides: 'M4 5h16v14H4zM9.300 5v14M14.700 5v14M4 9.700h16M4 14.300h16', layout: 'M4 5h16v14H4zM4 10h16M11 10v9', image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.500 9.500h.01', text: 'M5 7V5h14v2M12 5v14M9 19h6', arrow: 'M4 17C8 8 13 7 20 9M15 5l5 4-4 5', light: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M5 19l1.400-1.400M17.600 6.400 19 5', brush: 'M20 4 9.500 13.500M9 13c-3 0-4 2-4 4 0 1-1 2-2 2 5 2 9 0 9-3 0-2-1-3-3-3', eraser: 'm8 19-4-4 10-10 6 6-8 8zM8 19h12M9.500 9.500l6 6', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', bin: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6', shut: 'M3 3l18 18M10 5.200A9 9 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-3 3.700M6.500 6.500A17 17 0 0 0 2 12s4 7 10 7a9 9 0 0 0 5-1.500', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', free: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 6.800-1', close: 'M6 6l12 12M18 6 6 18' };
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
document.querySelectorAll('[data-i]').forEach((b) => { b.insertAdjacentHTML('afterbegin', icon(b.dataset.i)); if (b.title) b.setAttribute('aria-label', b.title); });
const COLOURS = ['#ffffff', '#111111', '#ffd92e', '#ff3b3b', '#22c55e', '#2f7bff', '#a64dff'];

/* ---------- the document ---------- */
let layers = [], sel = new Set(), tool = 'move', zoom = .5, px = 0, py = 0, fitted = true, guides = false, dirty = true, serial = 0, brush = { s: 24, e: 90, c: '#ff3b3b', soft: 20, back: false };
const cache = new Map(), view = $('view'), page = $('page'), c = $('c'), over = $('over');
const newId = () => 'l' + Date.now().toString(36) + (serial++).toString(36);
const find = (id) => layers.find((l) => l.id === id), chosen = () => layers.filter((l) => sel.has(l.id)), one = () => (sel.size === 1 ? find([...sel][0]) : null);
const ready = (l) => { l.id = newId(); if (l.type === 'text') fitText(l); return l; };
const redraw = () => { if (!dirty) { dirty = true; requestAnimationFrame(draw); } };
let noteTimer; const say = (t, stay) => { $('note').textContent = t; $('note').classList.add('on'); clearTimeout(noteTimer); if (!stay) noteTimer = setTimeout(() => $('note').classList.remove('on'), 3200); };

/* ---------- history: the layers as text; pictures sit in `assets` and are never copied ---------- */
let past = [], next = [], now = '';
function commit() {
  const s = JSON.stringify(layers); if (s === now) return; past.push(now); if (past.length > 120) past.shift(); next = []; now = s; buttons(); keepDraft(); list();
}
function travel(from, to) { if (!from.length) return; to.push(now); now = from.pop(); layers = JSON.parse(now); sel = new Set([...sel].filter(find)); buttons(); keepDraft(); refresh(); }
const buttons = () => { $('undo').disabled = !past.length; $('redo').disabled = !next.length; };
const undo = () => travel(past, next), redo = () => travel(next, past);
function refresh() { redraw(); list(); props(); }
function select(ids, add) { if (!add) sel = new Set(); for (const i of [].concat(ids)) if (add && sel.has(i)) sel.delete(i); else sel.add(i); list(); props(); redraw(); document.body.classList.toggle('set', sel.size > 0); }
function add(l, quiet) { ready(l); const top = one(); const at = top && !top.lock ? layers.indexOf(top) + 1 : layers.length; layers.splice(at, 0, l); commit(); select(l.id); if (!quiet && tool !== 'move') setTool('move'); return l; }
function remove() { const gone = chosen(); if (!gone.length) return; layers = layers.filter((l) => !sel.has(l.id)); sel = new Set(); commit(); refresh(); }
function duplicate(from = chosen(), by = 40) { const made = from.map((l) => { const n = structuredClone(l); n.id = newId(); if (n.type !== 'fill') { n.x += by; n.y += by; } n.lock = false; return n; }); if (!made.length) return; layers.push(...made); commit(); select(made.map((l) => l.id)); }
function shift(d) { const s = chosen(); for (const l of d > 0 ? s.reverse() : s) { const i = layers.indexOf(l), j = i + d; if (j < 0 || j >= layers.length || sel.has(layers[j].id)) continue; layers.splice(i, 1); layers.splice(j, 0, l); } commit(); refresh(); }

/* ---------- fonts ---------- */
const loaded = new Set();
async function needFonts() {
  const want = new Set(layers.filter((l) => l.type === 'text').map((l) => l.font)); if (layers.some((l) => l.kind === 'question' || l.kind === 'exclaim')) want.add('luckiest');
  const fresh = [...want].filter((f) => FONTS[f] && !loaded.has(f)); if (!fresh.length) return;
  await Promise.all(fresh.map((f) => document.fonts.load(`${FONTS[f][1]} 40px "${FONTS[f][0]}"`).then(() => loaded.add(f)).catch(() => {})));
  layers.forEach((l) => l.type === 'text' && fitText(l)); if (now) now = JSON.stringify(layers); cache.clear(); redraw();
}

/* ---------- drawing the page ---------- */
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
let scale = 0, hurry = false;
function draw() {
  dirty = false; const want = Math.min(2, Math.max(.2, zoom * dpr())); if (!hurry || !scale) scale = Math.round(want * 50) / 50;
  const w = Math.round(W * scale), h = Math.round(H * scale); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  for (const id of cache.keys()) if (!find(id)) cache.delete(id);
  compose(c, layers, scale, { cache }); marks();
}
function put() { page.style.width = W * zoom + 'px'; page.style.height = H * zoom + 'px'; page.style.transform = `translate(${px}px,${py}px)`; $('zfit').textContent = Math.round(zoom * 100) + '%'; redraw(); }
function fit() { const b = view.getBoundingClientRect(); if (!b.width) return; zoom = Math.max(.05, Math.min((b.width - 56) / W, (b.height - 56) / H)); px = (b.width - W * zoom) / 2; py = (b.height - H * zoom) / 2; fitted = true; put(); }
function zoomTo(z, x, y) { const b = view.getBoundingClientRect(); x ??= b.width / 2; y ??= b.height / 2; z = Math.max(.08, Math.min(5, z)); px = x - (x - px) * z / zoom; py = y - (y - py) * z / zoom; zoom = z; fitted = false; put(); }
new ResizeObserver(() => (fitted ? fit() : redraw())).observe(view);
view.addEventListener('wheel', (e) => { e.preventDefault(); const b = view.getBoundingClientRect(); if (e.ctrlKey || e.altKey || e.metaKey) zoomTo(zoom * Math.exp(-e.deltaY * .0022), e.clientX - b.left, e.clientY - b.top); else { px -= e.shiftKey ? e.deltaY : e.deltaX; py -= e.shiftKey ? 0 : e.deltaY; fitted = false; put(); } }, { passive: false });

let snaps = [], tip = null;
const sides = { text: ['nw', 'ne', 'se', 'sw'], image: ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'] }, spots = { nw: [0, 0], n: [.5, 0], ne: [1, 0], e: [1, .5], se: [1, 1], s: [.5, 1], sw: [0, 1], w: [0, .5] };
function marks() { // outline and handles, kept as page elements so they stay sharp
  over.replaceChildren();
  if (guides) { for (const [l, t, w, h] of [[33.33, 0, 0, 100], [66.66, 0, 0, 100], [0, 33.33, 100, 0], [0, 66.66, 100, 0]]) { const g = el('div', { className: 'guide' }); g.style.cssText = `left:${l}%;top:${t}%;width:${w}%;height:${h}%`; over.append(g); } over.append(el('div', { className: 'time', textContent: '12:34' })); }
  const painting = tool === 'draw' || tool === 'erase';
  for (const l of chosen()) {
    if (l.type === 'adjust' || l.hide) continue; const b = el('div', { className: 'box' + (l.lock || painting ? ' dim' : '') });
    b.style.cssText = `left:${(l.x - l.w / 2) * zoom}px;top:${(l.y - l.h / 2) * zoom}px;width:${l.w * zoom}px;height:${l.h * zoom}px;transform:rotate(${l.rot || 0}deg)`;
    if (sel.size === 1 && !l.lock && !painting) {
      const cur = ['ns', 'nesw', 'ew', 'nwse'];
      for (const k of sides[l.type] || sides.image) { const h = el('div', { className: 'h ' + k }); h.dataset.h = k; h.style.left = spots[k][0] * 100 + '%'; h.style.top = spots[k][1] * 100 + '%'; const a = { n: 0, ne: 45, e: 90, se: 135, s: 180, sw: 225, w: 270, nw: 315 }[k] + (l.rot || 0); h.style.cursor = cur[((Math.round(a / 45) % 4) + 4) % 4] + '-resize'; b.append(h); }
      const r = el('div', { className: 'h r', title: 'Rotate' }); r.dataset.h = 'r'; r.style.cssText = 'left:50%;top:-26px'; b.append(r);
      if (l.type === 'text' && document.activeElement?.id === 'words') { const i = $('words').selectionEnd, k = caretAt(l, i), t = el('div', { className: 'caret' }); t.style.cssText = `left:${k.x * zoom}px;top:${k.y * zoom}px;height:${k.h * zoom}px`; b.append(t); }
    }
    over.append(b);
  }
  for (const [axis, v] of snaps) { const g = el('div', { className: 'g' }); g.style.cssText = axis === 'x' ? `left:${v * zoom}px;top:0;width:1px;height:100%` : `top:${v * zoom}px;left:0;height:1px;width:100%`; over.append(g); }
  if (tip && painting) { const size = tool === 'erase' ? brush.e : brush.s, t = el('div', { className: 'tip' }); t.style.cssText = `left:${tip[0] * zoom}px;top:${tip[1] * zoom}px;width:${size * zoom}px;height:${size * zoom}px`; over.append(t); }
}

/* ---------- pointer ---------- */
const at = (e) => { const b = view.getBoundingClientRect(); return [(e.clientX - b.left - px) / zoom, (e.clientY - b.top - py) / zoom]; };
const turn = (x, y, deg) => { const a = deg * Math.PI / 180, k = Math.cos(a), s = Math.sin(a); return [x * k - y * s, x * s + y * k]; };
const inside = (l, x, y) => { let [u, v] = turn(x - l.x, y - l.y, -(l.rot || 0)); if (l.fx) u = -u; if (l.fy) v = -v; return [u + l.w / 2, v + l.h / 2]; };
function hit(x, y) { // topmost layer with something drawn near the pointer
  for (let i = layers.length - 1; i >= 0; i--) {
    const l = layers[i]; if (l.hide || l.lock || l.type === 'adjust') continue; const [u, v] = inside(l, x, y), m = 10 / zoom; if (u < -m || v < -m || u > l.w + m || v > l.h + m) continue;
    if (l.type === 'text' || (l.type === 'image' && !l.mask)) return l;
    const s = sprite(l, scale, cache), r = Math.max(2, Math.round(m * scale)), d = s.c.getContext('2d').getImageData(Math.round((u + s.pad) * scale) - r, Math.round((v + s.pad) * scale) - r, r * 2, r * 2).data;
    for (let k = 3; k < d.length; k += 16) if (d[k] > 40) return l;
  }
}
const bounds = (l) => { const a = (l.rot || 0) * Math.PI / 180, w = Math.abs(l.w * Math.cos(a)) + Math.abs(l.h * Math.sin(a)), h = Math.abs(l.w * Math.sin(a)) + Math.abs(l.h * Math.cos(a)); return [l.x - w / 2, l.y - h / 2, l.x + w / 2, l.y + h / 2]; };
let space = false, drag = null; const touches = new Map();
view.addEventListener('pointerdown', (e) => {
  touches.set(e.pointerId, e); view.setPointerCapture(e.pointerId); if (document.activeElement !== document.body && document.activeElement !== view) document.activeElement.blur(); view.focus({ preventScroll: true });
  if (touches.size === 2) { if (drag?.undo) drag.undo(); const [a, b] = [...touches.values()]; drag = { kind: 'pinch', d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: zoom }; return; }
  const [x, y] = at(e);
  if (space || e.button === 1 || e.button === 2) { drag = { kind: 'pan', x: e.clientX - px, y: e.clientY - py }; view.style.cursor = 'grabbing'; return; }
  if (tool === 'draw' || tool === 'erase') return startStroke(x, y);
  const h = e.target.dataset.h;
  if (h) { const l = one(); drag = { kind: h === 'r' ? 'rotate' : 'size', h, l, o: structuredClone(l), x, y }; return; }
  let l = hit(x, y); if (l && e.shiftKey) return select(l.id, true);
  if (!l) return select([]);
  if (!sel.has(l.id)) select(l.id); if (e.altKey) duplicate(chosen(), 0);
  drag = { kind: 'move', x, y, o: chosen().filter((q) => !q.lock).map((q) => [q, q.x, q.y]), tap: l, still: true };
});
view.addEventListener('contextmenu', (e) => e.preventDefault());
view.addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e); const [x, y] = at(e); if (tool === 'draw' || tool === 'erase') { tip = [x, y]; if (!drag) marks(); }
  if (!drag) return; const d = drag;
  if (d.kind === 'pinch') { if (touches.size < 2) return; const [a, b] = [...touches.values()], r = view.getBoundingClientRect(); zoomTo(d.z * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / d.d, (a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top); return; }
  if (d.kind === 'pan') { px = e.clientX - d.x; py = e.clientY - d.y; fitted = false; put(); return; }
  if (d.kind === 'stroke') { for (const m of e.getCoalescedEvents?.() || [e]) d.add(...at(m)); return; }
  if (d.kind === 'move') {
    let dx = x - d.x, dy = y - d.y; if (d.still && Math.hypot(dx, dy) * zoom < 4) return; d.still = false; if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? (dy = 0) : (dx = 0);
    for (const [l, ox, oy] of d.o) { l.x = ox + dx; l.y = oy + dy; } snaps = [];
    if (!e.ctrlKey && d.o.length) {
      const bs = d.o.map(([l]) => bounds(l)), b = [Math.min(...bs.map((q) => q[0])), Math.min(...bs.map((q) => q[1])), Math.max(...bs.map((q) => q[2])), Math.max(...bs.map((q) => q[3]))];
      const others = layers.filter((l) => !sel.has(l.id) && !l.hide && l.type !== 'fill' && l.type !== 'adjust').map(bounds), near = 7 / zoom;
      [['x', 0, 2, W], ['y', 1, 3, H]].forEach(([axis, i, j, full]) => {
        const goals = [0, full / 2, full, ...others.flatMap((q) => [q[i], (q[i] + q[j]) / 2, q[j]])]; let best = near, by = 0, line;
        for (const m of [b[i], (b[i] + b[j]) / 2, b[j]]) for (const g of goals) if (Math.abs(g - m) < best) { best = Math.abs(g - m); by = g - m; line = g; }
        if (line !== undefined) { for (const [l] of d.o) l[axis] += by; snaps.push([axis, line]); }
      });
    }
  } else if (d.kind === 'rotate') { let a = Math.atan2(y - d.l.y, x - d.l.x) * 180 / Math.PI + 90; if (a > 180) a -= 360; const s = e.shiftKey ? 15 : 90, n = Math.round(a / s) * s; d.l.rot = Math.round(e.shiftKey || Math.abs(a - n) < 3 ? n : a); }
  else if (d.kind === 'size') resize(d, x, y, e);
  hurry = true; redraw(); sync();
});
function resize(d, x, y, e) {
  const { l, o, h } = d, [sx, sy] = spots[h].map((v) => v * 2 - 1); let [u, v] = turn(x - d.x, y - d.y, -(o.rot || 0)); const mid = e.altKey ? 2 : 1;
  let w = Math.max(12, o.w + u * sx * mid), t = Math.max(12, o.h + v * sy * mid);
  if (sx && sy) { // corners keep the proportions, except shapes with Shift
    const free = l.type !== 'text' && l.type !== 'image' ? e.shiftKey : false;
    if (!free) { const k = Math.max(.02, 1 + ((u * sx * o.w + v * sy * o.h) * mid) / (o.w * o.w + o.h * o.h)); w = o.w * k; t = o.h * k;
      if (l.type === 'text') { l.size = Math.max(8, o.size * k); l.ol = o.ol * k; l.ls = (o.ls || 0) * k; } else if (l.sw) l.sw = Math.max(1, o.sw * k); if (l.rad) l.rad = o.rad * k; }
  } else if (l.type === 'image' && assets.get(l.asset)) { // sides crop the photo instead of squashing it
    const a = assets.get(l.asset), k = o.src[2] / o.w, q = o.src[3] / o.h, [ox, oy, ow, oh] = o.src, f = o.fx ? -1 : 1, g = o.fy ? -1 : 1;
    if (sx) { const right = sx * f > 0; const max = right ? (a.w - ox) / k : (ox + ow) / k; w = Math.min(max, Math.max(12, o.w + u * sx)); l.src = [right ? ox : ox + ow - w * k, oy, w * k, oh]; t = o.h; }
    else { const low = sy * g > 0; const max = low ? (a.h - oy) / q : (oy + oh) / q; t = Math.min(max, Math.max(12, o.h + v * sy)); l.src = [ox, low ? oy : oy + oh - t * q, ow, t * q]; w = o.w; }
  } else { if (!sx) w = o.w; if (!sy) t = o.h; }
  l.w = w; l.h = t; if (l.type === 'text') { const a = l.align; l.align = 'center'; fitText(l); l.align = a; }
  const crop = l.type === 'image' && assets.get(l.asset) && !(sx && sy), [mx, my] = e.altKey && !crop ? [0, 0] : turn((l.w - o.w) / 2 * sx, (l.h - o.h) / 2 * sy, o.rot || 0); l.x = o.x + mx; l.y = o.y + my;
}
function drop1(e) {
  touches.delete(e.pointerId); const d = drag; if (!d) return; if (d.kind === 'pinch' && touches.size) return; drag = null; snaps = []; hurry = false; view.style.cursor = '';
  if (d.kind === 'stroke') return d.done(); if (d.kind === 'move' && d.still && d.tap?.type === 'image' && !d.tap.asset && e.type === 'pointerup') return choose(d.tap);
  if (d.kind !== 'pan' && d.kind !== 'pinch') { commit(); sync(); } redraw();
}
view.addEventListener('pointerup', drop1); view.addEventListener('pointercancel', drop1); view.addEventListener('pointerleave', () => { tip = null; redraw(); });
view.addEventListener('dblclick', (e) => { const l = hit(...at(e)); if (l?.type === 'text') { select(l.id); $('words').focus(); $('words').select(); redraw(); } });

/* ---------- drawing and erasing ---------- */
function startStroke(x, y) {
  let l = one();
  if (tool === 'draw') {
    if (l?.type !== 'draw' || l.lock) l = add({ type: 'draw', name: 'Drawing', x: W / 2, y: H / 2, w: W, h: H, strokes: [], ol: 0, olc: '#000000' }, true);
    const s = { p: [], s: brush.s, c: brush.c }, k = () => W / l.w; s.s *= k(); l.strokes.push(s);
    const put1 = (a, b) => { const [u, v] = inside(l, a, b); s.p.push(Math.round(u * W / l.w * 10) / 10, Math.round(v * H / l.h * 10) / 10); hurry = true; redraw(); };
    put1(x, y); drag = { kind: 'stroke', add: put1, done: () => { hurry = false; commit(); redraw(); } }; return;
  }
  if (!l || l.type === 'adjust') { l = hit(x, y); if (!l) return say('Pick a layer to erase from first.'); select(l.id); }
  if (l.type === 'image' && !l.asset) return say('Add a photo to this slot first.');
  // a mask covers the whole photo (or the layer's box); see-through means erased
  const a = l.type === 'image' ? assets.get(l.asset) : { w: l.w, h: l.h }, had = l.mask && assets.get(l.mask), old = l.mask, k = Math.min(1, 1600 / Math.max(a.w, a.h));
  const m = had ? canvas(had.w, had.h) : canvas(a.w * k, a.h * k), g = m.getContext('2d'); if (had) g.drawImage(had.img, 0, 0); else g.fillRect(0, 0, m.width, m.height);
  const src = l.type === 'image' ? l.src : [0, 0, l.w, l.h], fx = m.width / a.w * src[2] / l.w, fy = m.height / a.h * src[3] / l.h; let from = null, n = 0;
  const id = newId(), rub = (p, q) => {
    const [u, v] = inside(l, p, q), X = src[0] * m.width / a.w + u * fx, Y = src[1] * m.height / a.h + v * fy, r = brush.e / 2 * fx, hard = 1 - brush.soft / 100; g.globalCompositeOperation = brush.back ? 'source-over' : 'destination-out';
    const steps = from ? Math.max(1, Math.ceil(Math.hypot(X - from[0], Y - from[1]) / Math.max(1, r * .25))) : 1;
    for (let i = 1; i <= steps; i++) { const cx = from ? from[0] + (X - from[0]) * i / steps : X, cy = from ? from[1] + (Y - from[1]) * i / steps : Y, f = g.createRadialGradient(cx, cy, r * hard * .98, cx, cy, r); f.addColorStop(0, '#000'); f.addColorStop(1, '#0000'); g.fillStyle = f; g.fillRect(cx - r, cy - r, r * 2, r * 2); }
    from = [X, Y]; const name = id + n++; assets.delete(l.mask === old ? '' : l.mask); assets.set(name, { img: m, w: m.width, h: m.height }); l.mask = name; hurry = true; redraw();
  };
  rub(x, y); drag = { kind: 'stroke', add: rub, done: () => { hurry = false; commit(); redraw(); } };
}

/* ---------- photos ---------- */
async function addAsset(blob) {
  const url = URL.createObjectURL(blob), img = new Image(); img.src = url; try { await img.decode(); } catch (_) { URL.revokeObjectURL(url); throw new Error('That file isn’t a picture this browser can open.'); }
  let w = img.naturalWidth || 1200, h = img.naturalHeight || 1200; const vector = blob.type.includes('svg'), k = vector ? 1600 / Math.max(w, h) : Math.min(1, 3840 / Math.max(w, h));
  const cv = canvas(w * k, h * k), g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url);
  const id = 'a' + newId(); assets.set(id, { img: cv, w: cv.width, h: cv.height, blob: k < 1 || vector ? null : blob }); return id;
}
function cover(l) { const a = assets.get(l.asset), r = l.w / l.h, w = Math.min(a.w, a.h * r), h = w / r; l.src = [(a.w - w) / 2, (a.h - h) / 2, w, h]; }
let target = null; const choose = (slot) => { target = slot || null; $('pick').multiple = !slot; $('pick').click(); };
$('pick').onchange = async (e) => { const files = [...e.target.files]; e.target.value = ''; for (const f of files) await addPhoto(f, target); target = null; };
async function addPhoto(blob, slot, name) {
  try {
    const id = await addAsset(blob), a = assets.get(id); name ||= (blob.name || 'Photo').replace(/\.\w+$/, '').slice(0, 28); slot = slot && find(slot.id);
    if (slot) {
      slot.asset = id; slot.name = name; delete slot.mask;
      if (slot.slot === 'person') { const k = Math.min(slot.w / a.w, slot.h / a.h), foot = slot.y + slot.h / 2; slot.w = a.w * k; slot.h = a.h * k; slot.y = foot - slot.h / 2; slot.src = [0, 0, a.w, a.h]; } else cover(slot);
      commit(); select(slot.id); if (slot.slot === 'person') cutOut(slot);
    } else { const k = Math.min(W * .7 / a.w, H * .8 / a.h, a.w > 700 ? 9 : 1.5); add({ type: 'image', name, asset: id, src: [0, 0, a.w, a.h], x: W / 2, y: H / 2, w: a.w * k, h: a.h * k, rad: 0, ol: 0, olc: '#ffffff' }); }
  } catch (e) { say(e.message); }
}
async function cutOut(l) {
  say('Cutting out the background…', true);
  try { const m = await findSubject(assets.get(l.asset)), id = 'm' + newId(); assets.set(id, { img: m, w: m.width, h: m.height }); const live = find(l.id); if (live) { live.mask = id; commit(); refresh(); } say('Background removed. Use Erase to tidy the edges.'); } catch (e) { console.warn(e); say('The background could not be removed.'); }
}
let clip = [];
addEventListener('paste', (e) => {
  if (e.target.matches('input,textarea')) return; const files = [...e.clipboardData.files].filter((f) => f.type.startsWith('image/')), t = e.clipboardData.getData('text/plain');
  if (files.length) { const s = one(); files.forEach((f) => addPhoto(f, s?.type === 'image' && !s.asset ? s : null)); } else if (t === 'thumbnail-layers' && clip.length) duplicate(clip); else if (t.trim()) addText({ text: t.trim().slice(0, 200) }); e.preventDefault();
});
addEventListener('copy', (e) => { if (e.target.matches?.('input,textarea') || !sel.size || String(getSelection())) return; clip = structuredClone(chosen()); e.clipboardData.setData('text/plain', 'thumbnail-layers'); e.preventDefault(); });
addEventListener('cut', (e) => { if (e.target.matches?.('input,textarea') || !sel.size) return; clip = structuredClone(chosen()); e.clipboardData.setData('text/plain', 'thumbnail-layers'); e.preventDefault(); remove(); });
addEventListener('dragover', (e) => e.dataTransfer.types.includes('Files') && e.preventDefault());
addEventListener('drop', (e) => { if (!e.dataTransfer.files.length) return; e.preventDefault(); const l = view.contains(e.target) ? hit(...at(e)) : null; for (const f of e.dataTransfer.files) if (/\.(thumb|json)$/.test(f.name)) openProject(f); else addPhoto(f, l?.type === 'image' && !l.asset ? l : null); });

/* ---------- left side ---------- */
let tab = 'starters';
const tile = (name, paintIt, click, ratio = 16 / 9, w = 208) => { const cv = canvas(w * dpr(), w * dpr() / ratio), b = el('button', { className: 'tile', title: name, onclick: click }, cv, el('span', { textContent: name })); cv.again = () => paintIt(cv); cv.again(); return b; };
const sample = (l, cv, back, room = .72) => { const g = cv.getContext('2d'); if (back) { g.fillStyle = back; g.fillRect(0, 0, cv.width, cv.height); } const k = Math.min(cv.width * room / l.w, cv.height * room / l.h), s = sprite({ ...l, id: 'x' }, k); g.drawImage(s.c, (cv.width - s.c.width) / 2, (cv.height - s.c.height) / 2); };
async function addText(o) { const l = add(text(o.text || 'Your text', W / 2, H / 2, 200, o)); await needFonts(); setTool('move'); $('words')?.focus(); $('words')?.select(); redraw(); return l; }
const STYLES = [['Clean', { ol: 0, sh: 0, gl: 0, box: false, fade: false }], ['Outline', { ol: 14, olc: '#000000', sh: 0, gl: 0, box: false, fade: false }], ['Shadow', { ol: 0, sh: 75, shb: 22, shd: 12, shc: '#000000', gl: 0, box: false, fade: false }], ['Glow', { ol: 0, sh: 0, gl: 45, glc: '#a64dff', gls: 90, box: false, fade: false }], ['Label', { box: true, boxc: '#ff3b3b', ol: 0, sh: 0, gl: 0, fade: false }], ['Two-tone', { fade: true, c2: '#ff8a00', c: '#ffe75a', ol: 12, olc: '#000000', sh: 0, gl: 0, box: false }]];
const PANES = {
  starters(d) {
    d.append(el('h2', { textContent: 'Start from a layout' })); const box = el('div', { className: 'tiles' }); d.append(box);
    STARTERS.forEach(([name, make]) => box.append(tile(name, (cv) => { const ls = make().map(ready); compose(cv, ls, cv.width / W); }, () => { layers = make().map(ready); sel = new Set(); commit(); refresh(); needFonts(); fit(); say(layers.length > 1 ? 'Click a grey shape to add your photo.' : 'A blank page.'); })));
  },
  photos(d) {
    d.append(el('button', { className: 'wide', textContent: 'Add your photo', onclick: () => choose() }), el('p', { textContent: 'You can also paste a picture or drop one in. It stays on your device.' }));
    if (window.STOCK?.length) for (const g of [...new Set(STOCK.map((s) => s.group))]) { d.append(el('h2', { textContent: g })); const box = el('div', { className: 'tiles two' }); d.append(box);
      for (const s of STOCK.filter((q) => q.group === g)) { const im = el('img', { src: `stock/${s.file}-s.webp`, alt: '', loading: 'lazy', width: 160, height: 90 }); box.append(el('button', { className: 'tile', title: s.by ? `${s.name}, by ${s.by}` : s.name, onclick: async () => { say('Adding the photo…', true); const r = await fetch(`stock/${s.file}.webp`); await addStock(await r.blob(), s); $('note').classList.remove('on'); } }, im, el('span', { textContent: s.name }))); } }
  },
  text(d) {
    d.append(el('button', { className: 'wide', textContent: 'Add text', onclick: () => addText({}) }), el('h2', { textContent: 'Styles' })); const box = el('div', { className: 'tiles two' }); d.append(box);
    STYLES.forEach(([name, o]) => box.append(tile(name, (cv) => document.fonts.load('800 40px Montserrat').then(() => { const l = ready(text('Wow', 0, 0, 200, o)); sample(l, cv, '#3a3744'); }), () => addText(structuredClone(o)), 16 / 9, 100)));
    d.append(el('h2', { textContent: 'Fonts' })); for (const [k, [n, w]] of Object.entries(FONTS)) { const b = el('button', { className: 'type', textContent: n === 'Geist Bold' ? 'Geist' : n, onclick: () => { const l = one(); if (l?.type === 'text') { l.font = k; needFonts().then(() => { fitText(l); commit(); refresh(); }); fitText(l); commit(); refresh(); } else addText({ font: k }); } }); b.style.font = `${w} 20px "${n}"`; d.append(b); }
    d.append(el('button', { className: 'wide', textContent: 'Use a font from your PC', onclick: () => $('pickf').click() }));
  },
  shapes(d) {
    const keys = Object.keys(SHAPES), part = (t, ks) => { d.append(el('h2', { textContent: t })); const box = el('div', { className: 'tiles three' }); d.append(box); ks.forEach((k) => { const b = tile(SHAPES[k][0], (cv) => { const go = () => sample(shape(k, 0, 0), cv, '#3a3744'); k === 'question' || k === 'exclaim' ? document.fonts.load('40px "Luckiest Guy"').then(go) : go(); }, () => { add(shape(k, W / 2, H / 2)); needFonts(); }, 1.25, 66); box.append(b); }); };
    part('Arrows', keys.slice(0, 6)); part('Marks', keys.slice(6, 14)); part('Shapes', keys.slice(14));
  },
  fills(d) {
    const part = (t, ks, back) => { d.append(el('h2', { textContent: t })); const box = el('div', { className: 'tiles two' }); d.append(box); ks.forEach((k) => box.append(tile(FILLS[k][0], (cv) => { compose(cv, [fill(back ? 'solid' : k, back ? { c: back } : {}), ...(back ? [fill(k, FILLS[k][2].amt < 40 ? { amt: 45 } : {})] : [])].map((l) => ({ ...l, id: 'x' })), cv.width / W); }, () => { const l = fill(k, { lock: ['glow'].includes(k) ? false : true }); if (k === 'glow') l.w = l.h = 1200; if (!back) { ready(l); const n = layers.findIndex((q) => q.type !== 'fill' || !['solid', 'linear', 'radial'].includes(q.kind)); layers.splice(n < 0 ? layers.length : n, 0, l); commit(); select(l.id); } else add(l); }, 16 / 9, 100))); };
    part('Finish', ['vignette', 'fade', 'glow', 'grain'], '#8d86a0'); part('Backgrounds', ['solid', 'linear', 'radial']); part('Effects', ['rays', 'speed', 'smoke', 'bokeh', 'space', 'floor', 'grid', 'dots', 'stripes'], '#2a2140');
    d.append(el('h2', { textContent: 'Whole picture' }), el('button', { className: 'wide', textContent: 'Colour adjustment layer', title: 'Changes everything underneath it', onclick: () => add({ type: 'adjust', name: 'Colour adjustment', x: W / 2, y: H / 2, w: W, h: H, br: 0, co: 15, sa: 15, te: 0, cl: 0, bl: 0 }) }));
  },
  draw(d) { d.append(el('h2', { textContent: 'Draw freehand' }), field({ k: 's', n: 'Size', max: 200, min: 2 }, brush, marks), field({ k: 'c', n: 'Colour', t: 'colour' }, brush, () => {}), el('p', { textContent: 'Drag on the picture. Strokes go on a drawing layer, so you can add an outline or glow after.' }), el('button', { className: 'wide', textContent: 'Done', onclick: () => setTool('move') })); },
  erase(d) {
    const two = el('div', { className: 'btns' }); for (const [n, v] of [['Erase', false], ['Bring back', true]]) { const b = el('button', { textContent: n, onclick: () => { brush.back = v; pane(); } }); b.setAttribute('aria-pressed', brush.back === v); two.append(b); }
    d.append(el('h2', { textContent: 'Erase' }), two, field({ k: 'e', n: 'Size', max: 400, min: 2 }, brush, marks), field({ k: 'soft', n: 'Softness', max: 95 }, brush, () => {}), el('p', { textContent: 'Works on the selected layer. Nothing is lost: “Bring back” paints it in again.' }), el('button', { className: 'wide', textContent: 'Done', onclick: () => setTool('move') }));
  },
};
async function addStock(blob, s) { const e = one(); if (e?.type === 'image' && !e.asset && e.slot !== 'person') return addPhoto(blob, e, s.name); const id = await addAsset(blob), l = { type: 'image', name: s.name, asset: id, x: W / 2, y: H / 2, w: W, h: H, rad: 0, ol: 0, olc: '#ffffff' }; cover(l); ready(l); const n = layers.findIndex((q) => q.type !== 'fill' || !['solid', 'linear', 'radial'].includes(q.kind)); layers.splice(n < 0 ? layers.length : n, 0, l); commit(); select(l.id); }
function pane() { const d = $('drawer'); d.replaceChildren(); d.scrollTop = 0; PANES[tab](d); document.querySelectorAll('.rail button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.tab === tab)); }
let before = 'starters';
function setTool(t) { if (t === 'move') { if (tool !== 'move') { tool = 'move'; if (tab === 'draw' || tab === 'erase') { tab = before; pane(); } } } else { if (tool === 'move') before = tab; tool = tab = t; pane(); } view.style.cursor = tool === 'move' ? '' : 'crosshair'; redraw(); }
document.querySelectorAll('.rail button').forEach((b) => (b.onclick = () => { const t = b.dataset.tab; if (t === 'draw' || t === 'erase') setTool(t); else { tool = 'move'; view.style.cursor = ''; tab = t; pane(); redraw(); } document.body.classList.remove('set'); }));
$('pickf').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = f.name.replace(/\.\w+$/, '').replace(/["\\]/g, ''); await useFont(n, f); pane(); say(`${n} added.`); } catch (_) { say('That font could not be read.'); } };
async function useFont(n, blob) { const face = new FontFace(n, await blob.arrayBuffer()); await face.load(); document.fonts.add(face); FONTS['own:' + n] = [n, 400]; loaded.add('own:' + n); assets.set('own:' + n, { blob, font: n }); store('put', 'own:' + n, blob); }

/* ---------- right side: settings, built from short descriptions ---------- */
const S = (k, n, max = 100, min = 0) => ({ k, n, max, min }), C = (k, n) => ({ k, n, t: 'colour' }), T = (k, n) => ({ k, n, t: 'check' });
const OUTLINE = ['Outline', [S('ol', 'Width', 60), C('olc', 'Colour')], 'ol'], SHADOW = ['Shadow', [S('sh', 'Strength'), S('shb', 'Softness', 150), S('shd', 'Distance', 150), S('sha', 'Angle', 360), C('shc', 'Colour')], 'sh'], GLOW = ['Glow', [S('gl', 'Size', 150), S('gls', 'Strength'), C('glc', 'Colour')], 'gl'];
const COLOUR = ['Colour and light', [S('br', 'Brightness', 100, -100), S('co', 'Contrast', 100, -100), S('hu', 'Hue', 180, -180), S('sa', 'Saturation', 100, -100), S('te', 'Warmth', 100, -100), S('cl', 'Punch'), S('bl', 'Blur', 60), T('inv', 'Invert')], 'br co hu sa te cl bl inv'];
const PLACE = ['Position', [S('x', 'Across', W), S('y', 'Down', H), S('rot', 'Rotate', 180, -180)]];
const FILLOPTS = { solid: [C('c', 'Colour')], linear: [C('c', 'From'), C('c2', 'To'), S('ang', 'Angle', 360)], radial: [C('c', 'Middle'), C('c2', 'Edge'), S('sz', 'Size')], fade: [C('c', 'Colour'), S('amt', 'Strength'), S('sz', 'Reach'), S('ang', 'Angle', 360)], glow: [C('c', 'Colour'), S('amt', 'Strength')], grain: [S('amt', 'Strength'), S('sz', 'Size')], bokeh: [C('c', 'Colour'), C('c2', 'Second'), S('amt', 'Strength'), S('sz', 'Size')], dots: [C('c', 'Colour'), S('amt', 'Strength'), S('sz', 'Size'), S('ang', 'Angle', 360)] };
FILLOPTS.stripes = FILLOPTS.rays = FILLOPTS.dots;
const AUTO = { shb: 30, shd: 12, sha: 90, shc: '#000000', gls: 80, glc: '#c57bff', olc: '#000000', gradc: '#ff8a00' };
const opened = new Set(['Text', 'Look', 'Colour and light', 'Outline']);
function sections(l) {
  if (l.type === 'text') return [['Look', [S('size', 'Size', 700, 10), C('c', 'Colour'), C('hic', '*Starred*'), T('fade', 'Two-tone'), ...(l.fade ? [C('c2', 'Fades to')] : []), T('box', 'Label'), ...(l.box ? [C('boxc', 'Label colour')] : []), T('caps', 'Capitals'), S('ls', 'Letter gap', 60, -20), { ...S('lh', 'Line gap', 2, .6), step: .01 }]], OUTLINE, SHADOW, GLOW, PLACE];
  if (l.type === 'image') return [OUTLINE, ...(l.asset ? [COLOUR] : []), SHADOW, GLOW, ['Corners', [S('rad', 'Rounding', 300)], 'rad'], PLACE];
  if (l.type === 'shape') { const kind = SHAPES[l.kind][4]; return [['Look', [C('c', 'Colour'), ...(kind === 'fill2' ? [C('c2', 'Second')] : []), ...(kind === 'line' ? [S('sw', 'Thickness', 90, 2)] : []), ...(l.kind in { straight: 1, curve: 1, swoop: 1, loop: 1, wiggle: 1 } ? [T('solid', 'Solid head')] : []), ...(kind === 'fill' || kind === 'box' ? [T('grad', 'Two-tone'), ...(l.grad ? [C('gradc', 'Fades to')] : [])] : []), ...(kind === 'box' ? [S('rad', 'Rounding', 300)] : [])]], OUTLINE, SHADOW, GLOW, PLACE]; }
  if (l.type === 'fill') return [['Look', FILLOPTS[l.kind] || [C('c', 'Colour'), S('amt', 'Strength'), S('sz', 'Size')]]]; if (l.type === 'adjust') return [COLOUR]; return [OUTLINE, SHADOW, GLOW, PLACE];
}
function field(f, o, live, done = () => {}) {
  const row = el('label', { className: 'f' }), name = el('span', { textContent: f.n }), v = () => o[f.k] ?? AUTO[f.k] ?? 0; row.dataset.k = f.k;
  if (f.t === 'colour') {
    const box = el('div', { className: 'f w' }), pick = el('input', { type: 'color', value: v() || '#ffffff' }); pick.setAttribute('aria-label', f.n); box.dataset.k = f.k; const set = (x) => { pick.value = o[f.k] = x; live(); }; pick.oninput = () => set(pick.value); pick.onchange = done;
    const sw = el('div', { className: 'sw' }, pick); for (const q of COLOURS) { const b = el('button', { type: 'button', title: q, onclick: () => { set(q); done(); } }); b.style.background = q; b.setAttribute('aria-label', `${f.n} ${q}`); sw.append(b); }
    if (window.EyeDropper) pick.title = 'The picker can also take a colour from anywhere on screen'; box.append(name, sw); box.sync = () => (pick.value = v() || '#ffffff'); return box;
  }
  if (f.t === 'check') { row.classList.add('w'); const i = el('input', { type: 'checkbox', checked: !!v() }); i.onchange = () => { o[f.k] = i.checked; live(); done(true); }; row.append(name, i); row.sync = () => (i.checked = !!v()); return row; }
  const step = f.step || 1, r = el('input', { type: 'range', min: f.min || 0, max: f.max, step }), n = el('input', { type: 'number', step }), tidy = (x) => Math.round(x / step) * step, bar = () => r.style.setProperty('--p', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  n.setAttribute('aria-label', f.n); r.setAttribute('aria-label', f.n); const show = () => { r.value = v(); n.value = +tidy(v()).toFixed(2); bar(); }; const set = (x) => { if (!Number.isFinite(x)) return; o[f.k] = x; live(); }; show();
  r.oninput = () => { set(+r.value); n.value = r.value; bar(); }; n.oninput = () => { if (n.value !== '') { set(+n.value); r.value = n.value; bar(); } }; r.onchange = n.onchange = () => done(); if (!('min' in f) || f.min >= 0) n.min = f.min || 0;
  r.ondblclick = () => { if (f.min < 0) { set(0); show(); done(); } }; row.append(name, r, n); row.sync = show; return row;
}
const sync = () => document.querySelectorAll('#props [data-k]').forEach((r) => document.activeElement?.closest?.('[data-k]') !== r && r.sync?.());
function props() {
  const p = $('props'), l = one(); if (p.contains(document.activeElement) && document.activeElement.id === 'words' && l?.id === p.dataset.for) return; const top = p.dataset.for === l?.id ? p.scrollTop : 0; p.dataset.for = l?.id || ''; p.replaceChildren();
  if (!l) { p.append(el('h2', { textContent: sel.size ? `${sel.size} layers selected` : 'Nothing selected' }), el('p', { textContent: sel.size ? 'Drag to move them together.' : 'Click something in the picture to change it, or add something from the left.' })); if (sel.size) p.append(aligns()); return; }
  const live = () => { if (l.type === 'text') fitText(l); redraw(); }, done = (again) => { commit(); if (again) props(); else dots(); }, btn = (t, f, on) => { const b = el('button', { textContent: t, onclick: f }); if (on !== undefined) b.setAttribute('aria-pressed', on); return b; };
  if (l.type === 'text') {
    const t = el('textarea', { id: 'words', value: l.text, rows: 2, spellcheck: false }); t.setAttribute('aria-label', 'Text'); t.oninput = () => { l.text = t.value; l.name = t.value.replace(/[*\n]/g, ' ').trim().slice(0, 24) || 'Text'; live(); }; t.onchange = () => done(); t.onblur = redraw; t.onkeyup = t.onclick = redraw; t.onkeydown = (e) => { if (e.key === 'Escape') { t.blur(); view.focus(); } };
    const star2 = btn('Colour the selected words', () => { const [a, b] = [t.selectionStart, t.selectionEnd], s = t.value.slice(a, b); if (!s.trim()) return say('Select some words in the box first.'); l.text = t.value.slice(0, a) + (s.includes('*') ? s.replaceAll('*', '') : `*${s}*`) + t.value.slice(b); t.value = l.text; live(); done(); }); star2.onpointerdown = (e) => e.preventDefault();
    const fonts = el('select', { onchange: () => { l.font = fonts.value; needFonts().then(() => { live(); done(); }); } }); fonts.setAttribute('aria-label', 'Font'); for (const [k, [n]] of Object.entries(FONTS)) fonts.append(el('option', { value: k, textContent: n === 'Geist Bold' ? 'Geist' : n, selected: k === l.font }));
    const al = el('div', { className: 'btns' }); for (const a of ['left', 'center', 'right']) al.append(btn({ left: 'Left', center: 'Centre', right: 'Right' }[a], () => { l.align = a; live(); done(true); }, l.align === a)); p.append(t, el('div', { className: 'btns' }, star2), fonts, al);
  }
  if (l.type === 'image') {
    const b = el('div', { className: 'btns' }); if (!l.asset) b.append(btn('Choose a photo', () => choose(l))); else b.append(btn(l.mask ? 'Bring background back' : 'Remove background', () => { if (l.mask) { delete l.mask; commit(); refresh(); } else cutOut(l); }), btn('Replace', () => choose({ ...l, slot: 0 })), btn('Fill the frame', () => { Object.assign(l, { x: W / 2, y: H / 2, w: W, h: H, rot: 0 }); cover(l); commit(); refresh(); }), btn('Cut-out look', () => { Object.assign(l, { ol: 14, olc: '#ffffff', sh: 55, shb: 40, shd: 14 }); commit(); refresh(); })); p.append(b);
  }
  const blend = el('select', { onchange: () => { l.blend = blend.value; redraw(); commit(); } }); blend.setAttribute('aria-label', 'Blend mode'); for (const [k, n] of BLENDS) blend.append(el('option', { value: k, textContent: n, selected: (l.blend || 'source-over') === k }));
  if (l.type !== 'adjust') { l.op ??= 1; const o = { get p() { return Math.round((l.op ?? 1) * 100); }, set p(x) { l.op = Math.max(0, Math.min(1, x / 100)); } }; p.append(el('label', { className: 'f w' }, el('span', { textContent: 'Blend' }), blend), field(S('p', 'Opacity'), o, live, done)); }
  for (const [n, fs, watch] of sections(l)) { const d = el('details', { open: opened.has(n) }), s = el('summary', { textContent: n }); s.dataset.w = watch || ''; d.ontoggle = () => opened[d.open ? 'add' : 'delete'](n); const box = el('div', {}, ...fs.map((f) => { const r = field(f, l, () => { for (const k in AUTO) if (watch && k.startsWith(watch) && l[k] === undefined) l[k] = AUTO[k]; live(); }, done); return r; })); if (n === 'Position') box.append(aligns(), el('div', { className: 'btns' }, btn('Flip across', () => { l.fx = !l.fx; commit(); redraw(); }), btn('Flip down', () => { l.fy = !l.fy; commit(); redraw(); }))); d.append(s, box); p.append(d); }
  dots(); p.scrollTop = top;
}
const dots = () => { const l = one(); if (l) document.querySelectorAll('#props summary').forEach((s) => s.classList.toggle('on', !!s.dataset.w && s.dataset.w.split(' ').some((k) => l[k]))); };
function aligns() { const b = el('div', { className: 'btns' }); for (const [n, f] of [['Left', (l, q) => (l.x -= q[0])], ['Middle', (l) => (l.x = W / 2)], ['Right', (l, q) => (l.x += W - q[2])], ['Top', (l, q) => (l.y -= q[1])], ['Centre', (l) => (l.y = H / 2)], ['Bottom', (l, q) => (l.y += H - q[3])]]) { const x = el('button', { textContent: n, title: `Line up: ${n.toLowerCase()}`, onclick: () => { chosen().forEach((l) => f(l, bounds(l))); commit(); sync(); redraw(); } }); x.style.flexBasis = '30%'; b.append(x); } return b; }

/* ---------- layer list ---------- */
let listTimer; const list = () => { clearTimeout(listTimer); listTimer = setTimeout(drawList, 30); };
function drawList() {
  const box = $('list'), top = box.scrollTop; box.replaceChildren(...layers.map((l) => {
    const cv = canvas(92, 52), li = el('li', { className: (sel.has(l.id) ? 'on ' : '') + (l.hide ? 'off' : ''), draggable: true }); li.dataset.id = l.id; if (l.type === 'fill' || l.type === 'draw') compose(cv, [{ ...l, hide: false, op: 1, blend: 'source-over' }], 92 / W); else if (l.type !== 'adjust') sample(l, cv, '', .9);
    const mini = (i, t, set, f) => { const b = el('button', { innerHTML: icon(i), title: t, className: set ? 'set' : '', onclick: (e) => { e.stopPropagation(); f(); commit(); refresh(); } }); b.setAttribute('aria-label', `${t}: ${l.name}`); return b; }, name = el('span', { textContent: l.name });
    name.ondblclick = () => { const i = el('input', { value: l.name }); i.style.cssText = 'flex:1;height:26px;background:var(--bg);border:1px solid var(--a);border-radius:6px;padding:0 6px'; name.replaceWith(i); li.draggable = false; i.focus(); i.select(); i.onblur = () => { l.name = i.value.trim() || l.name; commit(); list(); }; i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') i.blur(); }; };
    li.append(cv, name, mini(l.lock ? 'lock' : 'free', l.lock ? 'Unlock' : 'Lock', l.lock, () => (l.lock = !l.lock)), mini(l.hide ? 'shut' : 'eye', l.hide ? 'Show' : 'Hide', l.hide, () => (l.hide = !l.hide)));
    li.onclick = (e) => { if (e.detail > 1) return; select(l.id, e.shiftKey || e.ctrlKey || e.metaKey); }; li.ondragstart = (e) => { e.dataTransfer.setData('text/x-layer', l.id); e.dataTransfer.effectAllowed = 'move'; moving = l.id; };
    const low = (e) => { const b = li.getBoundingClientRect(); return e.clientY > b.top + b.height / 2; }; li.ondragover = (e) => { if (!moving) return; e.preventDefault(); li.classList.toggle('under', low(e)); li.classList.toggle('to', !low(e)); }; li.ondragleave = () => li.classList.remove('to', 'under');
    li.ondrop = (e) => { if (!moving) return; e.preventDefault(); e.stopPropagation(); const m = find(moving); moving = null; if (!m || m === l) return list(); layers.splice(layers.indexOf(m), 1); layers.splice(layers.indexOf(l) + (low(e) ? 0 : 1), 0, m); commit(); refresh(); }; li.ondragend = () => { moving = null; list(); }; return li;
  }).reverse()); box.scrollTop = top; $('lact').querySelectorAll('button').forEach((b) => (b.disabled = !sel.size));
}
let moving = null; { const [u, d, k, b] = $('lact').children; u.onclick = () => shift(1); d.onclick = () => shift(-1); k.onclick = () => duplicate(); b.onclick = remove; }

/* ---------- saving ---------- */
const toBlob = (cv, type, q) => new Promise((ok) => cv.toBlob(ok, type, q));
function give(blob, name) { if (window.saveFile) return window.saveFile(blob, name); const a = el('a', { href: URL.createObjectURL(blob), download: name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
const title = () => (layers.filter((l) => l.type === 'text').sort((a, b) => b.size - a.size)[0]?.text || 'thumbnail').replace(/\*/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'thumbnail';
async function render(width) { await needFonts(); const cv = canvas(width, width * 9 / 16); compose(cv, layers, width / W, { slots: false }); return cv; }
const sheet = $('sheet'); sheet.onclick = (e) => e.target === sheet && sheet.close();
function open1(name, ...kids) { const x = el('button', { innerHTML: icon('close'), onclick: () => sheet.close() }); x.setAttribute('aria-label', 'Close'); sheet.replaceChildren(el('div', { className: 'top' }, el('h2', { textContent: name }), x), ...kids); if (!sheet.open) sheet.showModal(); }
let out = { w: 3840, t: 'image/jpeg' };
function saveSheet() {
  const opt = (n, k, list) => { const b = el('div', { className: 'btns' }); for (const [t, v] of list) { const q = el('button', { textContent: t, onclick: () => { out[k] = v; saveSheet(); } }); q.setAttribute('aria-pressed', out[k] === v); b.append(q); } return el('div', {}, el('h3', { textContent: n }), b); };
  const empty = layers.filter((l) => l.type === 'image' && !l.asset && !l.hide).length, go = el('button', { className: 'main', textContent: 'Download', onclick: async () => { go.disabled = true; go.textContent = 'Saving…'; await new Promise((r) => setTimeout(r, 30)); const b = await toBlob(await render(out.w), out.t, .93); if (b) { give(b, `${title()}.${out.t === 'image/png' ? 'png' : 'jpg'}`); say(`Saved, ${b.size > 1e6 ? (b.size / 1e6).toFixed(1) + ' MB' : Math.round(b.size / 1e3) + ' KB'}.`); } else say('This device ran out of room. Try a smaller size.'); sheet.close(); } }); go.style.margin = '8px 0 0';
  open1('Download', opt('Size', 'w', [['4K, best for YouTube', 3840], ['1920 x 1080', 1920], ['1280 x 720', 1280]]), opt('Format', 't', [['JPG, smaller', 'image/jpeg'], ['PNG, sharpest', 'image/png']])); if (empty) sheet.append(el('p', { textContent: `${empty} empty photo ${empty > 1 ? 'slots' : 'slot'} will be left out.` })); sheet.append(go);
}
async function preview() {
  const big = await render(1280), copy = (w) => { const k = canvas(w * 2, w * 9 / 8), g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(big, 0, 0, k.width, k.height); return k; }, pic = (w, t = '12:34') => el('div', { className: 'pic' }, copy(w), el('b', { textContent: t }));
  const name = el('input', { type: 'text', value: localStorage.getItem?.('thumb-title') || '', placeholder: 'Type your video title' }), box = el('div', { className: 'yt' }), t = () => name.value || 'Your video title goes here', side = el('div'); let heads = [];
  const row = () => { const h = el('h3'); heads.push(h); return el('div', { className: 'row' }, pic(168), el('div', {}, h, el('small', { textContent: 'Your channel' }))); }, h1 = el('h3'); heads.push(h1); side.append(el('p', { textContent: 'Next to a video' }), row(), el('p', { textContent: 'Smallest, on a phone' }), (() => { const s = pic(120); s.style.width = '96px'; return s; })());
  box.append(el('div', {}, el('p', { textContent: 'On the home page' }), pic(480), h1, el('small', { textContent: 'Your channel · 1 day ago' })), side); const set = () => heads.forEach((h) => (h.textContent = t())); name.oninput = () => { set(); try { localStorage.setItem('thumb-title', name.value); } catch (_) {} }; set();
  const day = el('button', { textContent: 'Light or dark YouTube', onclick: () => box.classList.toggle('day') }); open1('How it looks on YouTube', name, box, el('div', { className: 'btns' }, day)); sheet.querySelector('.btns').style.marginTop = '12px';
}
async function pack() { const used = new Set(layers.flatMap((l) => [l.asset, l.mask, l.type === 'text' && l.font.startsWith('own:') && l.font])), files = {}; for (const id of used) { const a = assets.get(id); if (!a) continue; const b = a.blob || (a.blob = await toBlob(a.img, 'image/png')); files[id] = await new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); }); } return JSON.stringify({ app: 'thumbnail-maker', v: 1, layers, files }); }
async function keepProject() { say('Saving the project…', true); give(new Blob([await pack()], { type: 'application/json' }), title() + '.thumb'); say('Project saved. Open it here any time to carry on.'); }
const KINDS = new Set(['text', 'image', 'shape', 'fill', 'draw', 'adjust']), known = (l) => l && KINDS.has(l.type) && [l.x, l.y, l.w, l.h].every(Number.isFinite) && (l.type !== 'shape' || Object.hasOwn(SHAPES, l.kind)) && (l.type !== 'fill' || Object.hasOwn(FILLS, l.kind));
async function restore(id, blob) { if (id.startsWith('own:')) return useFont(id.slice(4), blob); const img = await createImageBitmap(blob); assets.set(id, { img, w: img.width, h: img.height, blob }); }
async function openProject(f) {
  try { const d = JSON.parse(await f.text()); if (d.app !== 'thumbnail-maker' || !d.layers.every(known)) throw 0; for (const [id, u] of Object.entries(d.files)) { if (!/^data:/.test(u)) throw 0; const [head, body] = u.split(','), raw = atob(body); await restore(id, new Blob([Uint8Array.from(raw, (x) => x.charCodeAt(0))], { type: head.slice(5).split(';')[0] })); } layers = d.layers; sel = new Set(); commit(); refresh(); needFonts(); fit(); say('Project opened.'); } catch (e) { console.warn(e); say('That isn’t a project file from this page.'); }
}
$('pickp').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) openProject(f); };

/* ---------- the draft is kept in this browser, so a refresh loses nothing ---------- */
const db = new Promise((ok) => { try { const r = indexedDB.open('thumbnail-maker', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); } catch (_) { ok(null); } });
const store = async (what, ...a) => { const d = await db; if (!d) return; return new Promise((ok) => { try { const s = d.transaction('kv', what.startsWith('get') ? 'readonly' : 'readwrite').objectStore('kv'), r = what === 'put' ? s.put(a[1], a[0]) : s[what](...a); r.onsuccess = () => ok(r.result); r.onerror = () => ok(); } catch (_) { ok(); } }); };
let draftTimer; const saved = new Set(); const keepDraft = () => { clearTimeout(draftTimer); draftTimer = setTimeout(async () => {
  const used = new Set(layers.flatMap((l) => [l.asset, l.mask]).filter(Boolean)); for (const id of used) if (!saved.has(id)) { const a = assets.get(id); if (!a) continue; a.blob ||= await toBlob(a.img, 'image/png'); if (a.blob) { await store('put', id, a.blob); saved.add(id); } }
  await store('put', 'draft', now); for (const k of (await store('getAllKeys')) || []) if (k !== 'draft' && !k.startsWith('own:') && !used.has(k)) { await store('delete', k); saved.delete(k); }
}, 700); };
async function start() {
  let d; try { d = JSON.parse((await store('get', 'draft')) || 'null'); if (d) { for (const k of (await store('getAllKeys')) || []) if (k !== 'draft') { await restore(k, await store('get', k)).catch(() => {}); saved.add(k); } if (!d.length || !d.every(known)) d = null; } } catch (_) { d = null; }
  layers = d || STARTERS[0][1]().map(ready); now = JSON.stringify(layers); buttons(); fit(); pane(); refresh(); dirty = false; redraw(); await needFonts();
  await Promise.all(Object.values(FONTS).map(([n, w]) => document.fonts.load(`${w} 40px "${n}"`).catch(() => {}))); if (tab === 'starters') document.querySelectorAll('#drawer canvas').forEach((q) => q.again()); // now in the right fonts
}

/* ---------- buttons and keys ---------- */
$('undo').onclick = undo; $('redo').onclick = redo; $('zin').onclick = () => zoomTo(zoom * 1.25); $('zout').onclick = () => zoomTo(zoom / 1.25); $('zfit').onclick = fit; $('save').onclick = saveSheet; $('look').onclick = preview; $('keep').onclick = keepProject; $('open').onclick = () => $('pickp').click();
const flipGuides = () => { guides = !guides; $('guides').setAttribute('aria-pressed', guides); redraw(); }; $('guides').onclick = flipGuides;
addEventListener('keydown', (e) => {
  if (sheet.open) return; const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey, typing = e.target.matches('textarea,select,input:not([type=range],[type=checkbox],[type=color])');
  if (cmd && k === 's') { e.preventDefault(); return keepProject(); } if (cmd && k === 'e') { e.preventDefault(); return saveSheet(); } if (typing) return;
  if (k === ' ' && !e.target.matches('button,summary,input')) { space = true; view.style.cursor = 'grab'; return e.preventDefault(); }
  if (cmd) { const f = { z: e.shiftKey ? redo : undo, y: redo, d: duplicate, a: () => select(layers.filter((l) => !l.lock).map((l) => l.id)), 0: fit }[k]; if (f) { e.preventDefault(); f(); } return; }
  const go = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k];
  if (go && !e.target.matches('input') && sel.size) { e.preventDefault(); const n = e.shiftKey ? 20 : 2; chosen().filter((l) => !l.lock).forEach((l) => { l.x += go[0] * n; l.y += go[1] * n; }); redraw(); sync(); clearTimeout(nudge); nudge = setTimeout(commit, 350); return; }
  const f = { delete: remove, backspace: remove, escape: () => (tool === 'move' ? select([]) : setTool('move')), v: () => setTool('move'), t: () => addText({}), b: () => setTool('draw'), e: () => setTool('erase'), g: flipGuides, ']': () => shift(1), '[': () => shift(-1), '+': () => zoomTo(zoom * 1.25), '=': () => zoomTo(zoom * 1.25), '-': () => zoomTo(zoom / 1.25), 0: fit }[k];
  if (f) { e.preventDefault(); f(); }
});
let nudge; addEventListener('keyup', (e) => { if (e.key === ' ') { space = false; view.style.cursor = tool === 'move' ? '' : 'crosshair'; } });
start();
