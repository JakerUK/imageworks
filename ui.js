// The interface: menu bar, toolbar, options bar and panels.
const ICONS = {
  move: 'M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500', marquee: 'M4 8V4h4M11 4h2M16 4h4v4M20 11v2M20 16v4h-4M13 20h-2M8 20H4v-4M4 13v-2', lasso: 'M7 15.500C4.500 14.500 3 12.800 3 10.500 3 7 7 4.500 12 4.500s9 2.500 9 6-4 6-9 6c-1 0-2-.1-3-.3M7 15.500a2 2 0 1 0 1.500 2.500c.3 1.500-.5 2.500-1.500 3',
  wand: 'M4 20 14 10M12.500 8.500l3 3M17 3v4M15 5h4M20 11v3M18.500 12.500h3M9 4v3M7.500 5.500h3', magic: 'm8.500 20-4.500-4.500L13 6.500l5 5L10 20zM8.500 20H20M9 10.500l5 5M19 2.500v4M17 4.500h4', crop: 'M7 2v15h15M2 7h15v15', picker: 'm13 7 4 4M11.500 8.500 4.500 15.500 4 20l4.500-.5 7-7M14 6l1.800-1.800a2.500 2.500 0 0 1 4 0 2.500 2.500 0 0 1 0 4L18 10z', brush: 'M20.500 3.500 10.500 13M9 13.500c-2.500 0-3.500 1.700-3.500 3.500 0 1.200-.8 2.200-2 2.500 4 1.500 8.500.5 8.500-3.500 0-1.500-1.300-2.500-3-2.500', eraser: 'm9 19.500-5-5L14.500 4l6 6L11 19.500zM9 19.500h11M9.500 9l6 6',
  gradient: 'M4 5h16v14H4zM8 5v14M11.500 5v14M14 8v.01M14 12v.01M14 16v.01M17 10v.01M17 14v.01', bucket: 'm10.500 3.500 8 8-6.500 6.500a2 2 0 0 1-2.800 0L4 12.800a2 2 0 0 1 0-2.800zM4 11.500h14.500M20.500 15c1 1.500 1.500 2.300 1.500 3.200a1.500 1.500 0 0 1-3 0c0-.9.500-1.700 1.500-3.200', bold: 'M7 4.500h6a3.500 3.500 0 0 1 0 7H7zM7 11.500h7a4 4 0 0 1 0 8H7z', italic: 'M10 4.500h8M6 19.500h8M14 4.500l-4 15', underline: 'M7 4v7a5 5 0 0 0 10 0V4M6 20h12', caps: 'M2.500 18 7 6l4.500 12M4 14.500h6M13 18l4.500-12L22 18M14.500 14.500h6', warp: 'M4 9c5-5 11-5 16 0M4 19c5-5 11-5 16 0M4 9v10M20 9v10', tick: 'm5 12.500 4.500 4.500L19 7', text: 'M5 7V4.500h14V7M12 4.500v15M9 19.500h6', arrow: 'M4 20 20 4M10 4h10v10', shape: 'M4 4h11v11H4zM15 9.500a5.500 5.500 0 1 1-5.500 5.500', hand: 'M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500v-6a1.500 1.500 0 0 1 3 0V11M13 11V5.500a1.500 1.500 0 0 1 3 0V12M16 12V8a1.500 1.500 0 0 1 3 0v6.500c0 4-2.500 6.500-6 6.500-3 0-4.500-1-6-3.500L4.200 14a1.500 1.500 0 0 1 2.500-1.600L8 14', zoom: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.300 15.300 21 21M10.500 7.500v6M7.500 10.500h6',
  ellipse: 'M12 5C7 5 3 8 3 12s4 7 9 7 9-3 9-7-4-7-9-7', oval: 'M12 5C7 5 3 8 3 12s4 7 9 7 9-3 9-7-4-7-9-7', square: 'M4 6h16v12H4z', tri: 'M12 5l8.500 14h-17z', poly: 'M4 14 7 4.500l7 4 6-3-2 11-8-1.500zM10 15l-3 5',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12M12 9.300a2.700 2.700 0 1 0 0 5.400 2.700 2.700 0 0 0 0-5.400', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', close: 'M6 6l12 12M18 6 6 18', bin: 'M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7', plus: 'M12 5v14M5 12h14', half: 'M12 4a8 8 0 1 0 0 16zM12 4a8 8 0 0 1 0 16', copy: 'M9 9h11v11H9zM15 9V4H4v11h5', swap: 'M6 9a9 9 0 0 1 9 9M3 11l3-3 3 3M12 15l3 3 3-3',
  al: 'M4 3v18M8 7h11v3.500H8zM8 14h6v3.500H8z', ac: 'M12 3v18M6 7h12v3.500H6zM8.500 14h7v3.500h-7z', ar: 'M20 3v18M5 7h11v3.500H5zM10 14h6v3.500h-6z', at: 'M3 4h18M7 8h3.500v11H7zM14 8h3.500v6H14z', am: 'M3 12h18M7 6h3.500v12H7zM14 8.500h3.500v7H14z', ab: 'M3 20h18M7 5h3.500v11H7zM14 10h3.500v6H14z', left: 'M4 6h16M4 10h10M4 14h16M4 18h10', center: 'M4 6h16M7 10h10M4 14h16M7 18h10', right: 'M4 6h16M10 10h10M4 14h16M10 18h10', fliph: 'M12 3v18M9 7v10H3zM15 7v10h6z', flipv: 'M3 12h18M7 9h10V3zM7 15h10v6z',
};
const icon = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
const ib = (i, title, onclick, on) => { const b = el('button', { className: 'ib', innerHTML: icon(i), title, onclick }); b.setAttribute('aria-label', title); if (on !== undefined) b.setAttribute('aria-pressed', !!on); return b; };
const tb = (t, onclick, on) => { const b = el('button', { textContent: t, onclick }); if (on !== undefined) b.setAttribute('aria-pressed', !!on); return b; };
const COLOURS = ['#ffffff', '#111111', '#ffd92e', '#ff3b3b', '#22c55e', '#2f7bff'];
const cap = (l) => l && assets.get(l.asset);

/* ---------- tools ---------- */
let arrowKind = 'straight', shapeKind = 'rect';
const ENDS = { straight: [0, .5, 1, .5], curve: [0, .1, 1, 1], swoop: [0, .75, 1, 0], loop: [0, .75, 1, .15], block: [0, .5, 1, .5] };
function dragOut(kind, x, y, e) { // draw a shape or arrow by dragging; a click drops one at its usual size
  if (e.target.dataset.h) return; const [, , w0, h0] = SHAPES[kind], own = SHAPES[kind][5], l = ready(shape(kind, x, y, own ? {} : { c: ink.fg })); let live = false;
  return {
    move(u, v, m) {
      let dx = u - x, dy = v - y; if (!live) { if (Math.hypot(dx, dy) * zoom < 4) return; live = true; layers.push(l); sel = new Set([l.id]); }
      if (ENDS[kind]) { const [a, b, p, q] = ENDS[kind], ex = (p - a) * w0, ey = (q - b) * h0; if (m.shiftKey) { const n = Math.PI / 4, t = Math.round(Math.atan2(dy, dx) / n) * n, r = Math.hypot(dx, dy); dx = Math.cos(t) * r; dy = Math.sin(t) * r; }
        const k = Math.max(.1, Math.hypot(dx, dy) / Math.hypot(ex, ey)); l.w = w0 * k; l.h = h0 * k; l.rot = (Math.atan2(dy, dx) - Math.atan2(ey, ex)) * 180 / Math.PI; const [ox, oy] = turn(((a + p) / 2 - .5) * l.w, ((b + q) / 2 - .5) * l.h, l.rot); l.x = x + dx / 2 - ox; l.y = y + dy / 2 - oy;
      } else { let w = Math.abs(dx), h = Math.abs(dy); if (m.shiftKey || ['tick', 'cross'].includes(kind)) w = h = Math.max(w, h); l.w = Math.max(6, w); l.h = Math.max(6, h); l.x = x + Math.sign(dx || 1) * l.w / 2; l.y = y + Math.sign(dy || 1) * l.h / 2; }
    },
    done() { if (!live) { const old = hit(x, y); if (old?.type === 'shape') return select(old.id); layers.push(l); sel = new Set([l.id]); } commit(); },
  };
}
const choosing = (e, shape) => { const old = area, how = joining(e); let made = null; if (!how) area = null; return { move: (u, v) => { made = shape(u, v); area = made || (how ? old : null); }, done() { area = join(old, made, how); } }; };
let bends = null; const closePoly = (ok) => { if (!bends) return; const q = bends; bends = null; area = ok && q.p.length > 2 ? join(q.how ? q.old : null, q.p, q.how) : q.old; redraw(); };
const sampleAt = (u, v) => { const d = c.getContext('2d').getImageData(Math.floor(u * scale), Math.floor(v * scale), 1, 1).data; return d[3] ? hexOf([...d].slice(0, 3)) : null; };
function dropper(e, put) { // press or drag over the picture to take a colour; the ring shows new over old
  const ring = $('ring'), go = (x, y, m) => { const v = sampleAt(x, y); if (v) put(v); ring.hidden = false; ring.style.left = m.clientX + 'px'; ring.style.top = m.clientY + 'px'; if (v) ring.style.setProperty('--c', v); }; go(...at(e), e); return { move: go, done() { ring.hidden = true; } };
}
const TOOLS = {
  move: { n: 'Move Tool', k: 'V', d: 'Click to select, drag to move. Drag across empty space to select several.' },
  marquee: { n: 'Rectangular Marquee Tool', k: 'M', d: 'Drag a box to select an area. Shift adds, Alt takes away.', down: (x, y, e) => choosing(e, (u, v) => [[x, y], [u, y], [u, v], [x, v]]) },
  ellipse: { n: 'Elliptical Marquee Tool', k: 'M', d: 'Drag to select a circle or oval.', down: (x, y, e) => choosing(e, (u, v) => { let w = (u - x) / 2, h = (v - y) / 2; if (Math.hypot(w, h) * zoom < 2) return null; return Array.from({ length: 72 }, (_, i) => [x + w + Math.cos(i / 72 * TAU) * w, y + h + Math.sin(i / 72 * TAU) * h]); }) },
  lasso: { n: 'Lasso Tool', k: 'L', d: 'Draw round an area to select it. Shift adds, Alt takes away.', down: (x, y, e) => { const p = [[x, y]]; return choosing(e, (u, v) => { p.push([u, v]); return p.length > 3 ? p : null; }); } },
  poly: { n: 'Polygonal Lasso Tool', k: 'L', d: 'Click corner to corner. Double-click, Enter or the first point closes it.', down: (x, y, e) => { if (!bends) bends = { p: [], old: area, how: joining(e) }; const p = bends.p, f = p[0]; if (p.length > 2 && (Math.hypot(x - f[0], y - f[1]) * zoom < 9 || Math.hypot(x - p.at(-1)[0], y - p.at(-1)[1]) * zoom < 4)) closePoly(true); else { p.push([x, y]); area = [...p, [x, y]]; marks(); } return null; } },
  wand: { n: 'Magic Wand Tool', k: 'W', d: 'Click a colour to select everything like it, then press Delete.', down: (x, y, e) => { useWand(x, y, e); return null; } },
  crop: { n: 'Crop Tool', k: 'C', d: 'Drag the edges to trim a photo. Nothing is lost.' },
  picker: { n: 'Eyedropper Tool', k: 'I', d: 'Click any colour to use it.', down: (x, y, e) => dropper(e, (v) => { ink.fg = v; inks(); options(); }) },
  brush: { n: 'Brush Tool', k: 'B', d: 'Paint. Right-click for tips and softness. [ and ] change the size.', gap: 1, down: (x, y, e) => { if (e.altKey) return TOOLS.picker.down(x, y, e); startStroke(x, y); return null; } },
  eraser: { n: 'Eraser Tool', k: 'E', d: 'Rub parts out. Switch to Restore to bring them back.', down: (x, y) => { startStroke(x, y); return null; } },
  magic: { n: 'Magic Eraser Tool', k: 'E', d: 'Click a colour to remove it in one go.', down: (x, y) => { magicErase(x, y); return null; } },
  gradient: { n: 'Gradient Tool', k: 'G', d: 'Drag to blend from one colour to another.', down: (x, y) => { let l = one(); if (l?.kind !== 'linear') l = null; return { move(u, v) { if (Math.hypot(u - x, v - y) * zoom < 4) return; if (!l) { l = ready(fill('linear', { c: ink.fg, c2: ink.bg, name: 'Gradient Fill' })); under(l); sel = new Set([l.id]); } l.ang = Math.round((Math.atan2(v - y, u - x) * 180 / Math.PI + 360) % 360); }, done() { commit(); } }; } },
  bucket: { n: 'Paint Bucket Tool', k: 'G', d: 'Click to fill an area with your colour.', down: (x, y) => { fillAt(x, y); return null; } },
  text: { n: 'Horizontal Type Tool', k: 'T', d: 'Click to type, or drag a box to fit words into. Click any text to fix it.', gap: 1, down: (x, y, e) => { if (e.target.dataset.h) return; const l = hit(x, y); if (l?.type === 'text') { select(l.id); return { move() {}, up() { editText(false, gapAt(l, ...inside(l, x, y))); clicks = [performance.now(), 1]; } }; } let w = 0, u = x, v = y; return { move(p, q) { w = Math.abs(p - x); u = Math.min(p, x); v = Math.min(q, y); box1 = w * zoom > 8 ? [u, v, w, Math.abs(q - y)] : null; }, up() { const big = box1; box1 = null; addText(big ? { x: u, y: v, wrap: Math.max(80, w), tall: big[3] } : { x, y }); } }; } },
  arrow: { n: 'Arrow Tool', k: 'A', d: 'Drag from the tail to the point.', down: (x, y, e) => dragOut(arrowKind, x, y, e) },
  shape: { n: 'Shape Tool', k: 'U', d: 'Drag to draw. Shift keeps it even.', down: (x, y, e) => dragOut(shapeKind, x, y, e) },
  hand: { n: 'Hand Tool', k: 'H', d: 'Drag to move around. Or hold Space with any tool.', gap: 1 },
  zoom: { n: 'Zoom Tool', k: 'Z', d: 'Click to zoom in, Alt-click to zoom out. Or Ctrl and scroll.', down: (x, y, e) => { const b = view.getBoundingClientRect(); zoomTo(zoom * (e.altKey ? .75 : 1.35), e.clientX - b.left, e.clientY - b.top); return null; } },
};
const under = (l) => { const n = layers.findIndex((q) => !(q.type === 'fill' && BACK.includes(q.kind)) && !covers(q)); layers.splice(n < 0 ? layers.length : n, 0, l); }; // on top of the backdrops, behind everything else
const DROP = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' stroke-linejoin='round' stroke-linecap='round'><g id='p'><path d='${ICONS.picker}' fill='none' stroke='#fff' stroke-width='4'/><path d='${ICONS.picker}' fill='#fff' stroke='#000' stroke-width='1.5'/></g></svg>`)}") 4 20, crosshair`;
const cursors = () => (view.style.cursor = dye ? DROP : { move: '', hand: 'grab', zoom: 'zoom-in', text: 'text', brush: 'none', eraser: 'none', picker: DROP }[tool] ?? 'crosshair');
const GROUPS = [['move'], ['marquee', 'ellipse'], ['lasso', 'poly'], ['wand'], ['crop'], ['picker'], ['brush'], ['eraser', 'magic'], ['gradient', 'bucket'], ['text'], ['shape', 'arrow'], ['hand'], ['zoom']], groupOf = (t) => GROUPS.find((g) => g.includes(t));
function lightTool() { for (const g of GROUPS) { const b = g.btn; if (g.includes(tool)) g.now = tool; if (b.dataset.t !== g.now) { b.dataset.t = g.now; b.innerHTML = icon(g.now); } b.setAttribute('aria-label', `${TOOLS[g.now].n} (${TOOLS[g.now].k})`); b.setAttribute('aria-pressed', g.now === tool); } $('hint').textContent = typing1 ? 'Click to move the cursor, drag to highlight, double-click for a word. Esc when done.' : TOOLS[tool].d; }
function setTool(t) { if (dye) dye.end(true); closePoly(false); if (typing1) { back1 = null; endText(); } tool = t; closeBrushes(); lightTool(); cursors(); options(); redraw(); }
function flyout(g) { // the tools that share a button
  tipFor(); const row = (n, i, on, f, k = '') => { const b = el('button', { onclick: () => { closeMenu(); f(); } }, el('span', { innerHTML: icon(i) }), el('span', { textContent: n }), el('kbd', { textContent: k })); b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', on); return b; }, box = popup(g.btn, []); if (!box) return; box.classList.add('fly');
  for (const t of g) if (t === 'shape') for (const k of ['rect', 'ellipse', 'triangle']) box.append(row(SHAPES[k][0], { rect: 'square', ellipse: 'oval', triangle: 'tri' }[k], tool === t && shapeKind === k, () => { shapeKind = k; setTool(t); }, 'U')); else box.append(row(TOOLS[t].n.replace(' Tool', ''), t, g.now === t, () => setTool(t), TOOLS[t].k));
  if (g.includes('shape')) box.append(row('More shapes…', 'plus', false, () => { dock = 'library'; panel(); }));
  const r = g.btn.getBoundingClientRect(); if (innerWidth > 760) { box.style.left = r.right + 5 + 'px'; box.style.top = Math.min(r.top, innerHeight - box.offsetHeight - 8) + 'px'; }
}
let tipTimer; function tipFor(b, o) { clearTimeout(tipTimer); $('tooltip').hidden = true; if (b) tipTimer = setTimeout(() => { const t = $('tooltip'); t.replaceChildren(el('b', {}, o.n.replace(' Tool', ''), el('kbd', { textContent: o.k })), el('span', { textContent: o.d })); t.hidden = false; const r = b.getBoundingClientRect(), side = innerWidth > 760; t.style.left = Math.min(side ? r.right + 8 : r.left, innerWidth - t.offsetWidth - 8) + 'px'; t.style.top = Math.min(side ? r.top : r.top - t.offsetHeight - 8, innerHeight - t.offsetHeight - 8) + 'px'; }, 350); }
for (const g of GROUPS) {
  g.now = g[0]; const more = g.length > 1; let hold, held = 0; const tip1 = () => tipFor(b, more ? { ...TOOLS[g.now], d: TOOLS[g.now].d + ' Hold or right-click for more.' } : TOOLS[g.now]);
  const b = g.btn = ib(g.now, '', (e) => { if (held) { held = 0; return; } const r = b.getBoundingClientRect(); if (more && (tool === g.now || (e.clientX > r.right - 11 && e.clientY > r.bottom - 11))) return flyout(g); setTool(g.now); }, false); b.title = ''; b.dataset.t = g.now;
  if (more) { b.classList.add('more'); b.setAttribute('aria-haspopup', 'menu'); b.oncontextmenu = (e) => { e.preventDefault(); if (menu?.from !== b) flyout(g); }; b.addEventListener('pointerdown', (e) => { held = 0; if (e.button) return; clearTimeout(hold); hold = setTimeout(() => { held = 1; if (menu?.from !== b) flyout(g); }, 320); }); b.addEventListener('pointerup', () => clearTimeout(hold)); }
  b.onpointerenter = (e) => { if (e.pointerType !== 'touch' && !menu) tip1(); }; b.onfocus = () => { if (b.matches(':focus-visible')) tip1(); }; b.onpointerleave = b.onblur = () => { clearTimeout(hold); tipFor(); }; if (TOOLS[g[0]].gap) b.classList.add('gap'); $('tools').append(b);
}
/* ---------- colour picker window ---------- */
// While it is open, the canvas is an eyedropper. Changes show live; Cancel or Esc puts the old colour back.
const hexOf = (a) => '#' + a.map((q) => Math.max(0, Math.min(255, Math.round(q))).toString(16).padStart(2, '0')).join('');
const rgbOf = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hsbOf = ([r, g, b]) => { const m = Math.max(r, g, b), d = m - Math.min(r, g, b), h = !d ? 0 : m === r ? ((g - b) / d + 6) % 6 : m === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, m ? d / m * 100 : 0, m / 2.55]; };
const rgbFrom = ([h, s, b]) => [5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return b * 2.55 * (1 - s / 100 * Math.max(0, Math.min(k, 4 - k, 1))); });
const chip = (n, now1, set, done = () => {}) => { let v; const b = el('button', { type: 'button', className: 'well', title: n, onclick: (e) => { e.preventDefault(); openDye(b, n, (x) => { b.value = x; set(x); }, done); } }); b.setAttribute('aria-label', n); b.setAttribute('aria-haspopup', 'dialog'); Object.defineProperty(b, 'value', { get: () => v, set: (x) => { v = x; b.style.setProperty('--c', x); } }); b.value = now1 || '#ffffff'; return b; };
let dye = null, dyeAt = null, used = []; try { used = JSON.parse(localStorage.getItem('inks')) || []; } catch (_) {}
function openDye(from, name, set, done) {
  if (dye) dye.end(true); const r = from.getBoundingClientRect(), old = /^#[0-9a-f]{6}$/i.test(from.value) ? from.value : '#ffffff', box = $('dye'); let hsb = hsbOf(rgbOf(old)), hex1 = old;
  const sq = el('div', { className: 'sq' }, el('i')), hue = el('div', { className: 'hue' }, el('i')), was = el('button', { type: 'button', title: 'Back to the old colour', onclick: () => put(old) }), is = el('div'), code = el('input', { type: 'text', maxLength: 7, spellcheck: false }), nums = {};
  const put = (v) => { const q = hsbOf(rgbOf(v)); if (!q[1] || !q[2]) q[0] = hsb[0]; if (!q[2]) q[1] = hsb[1]; hsb = q; show(v); set(v); }, mix1 = () => { const v = hexOf(rgbFrom(hsb)); show(v); set(v); };
  const show = (v) => { hex1 = v; sq.style.setProperty('--h', hsb[0]); sq.firstChild.style.cssText = `left:${hsb[1]}%;top:${100 - hsb[2]}%;background:${v}`; hue.firstChild.style.top = 100 - hsb[0] / 3.6 + '%'; is.style.background = v; const all = [...hsb, ...rgbOf(v)]; 'HSBrgb'.split('').forEach((k, i) => { if (document.activeElement !== nums[k]) nums[k].value = Math.round(all[i]); }); if (document.activeElement !== code) code.value = v.slice(1); };
  const N = (k, n, max, f) => { const i = nums[k] = el('input', { type: 'number', min: 0, max }); i.setAttribute('aria-label', { H: 'Hue', S: 'Saturation', B: 'Brightness', r: 'Red', g: 'Green', b: 'Blue' }[k]); i.oninput = () => { if (i.value !== '') f(Math.max(0, Math.min(max, +i.value))); }; return el('label', { className: 'num' }, n, i); };
  const slide = (pad, f) => { pad.onpointerdown = (e) => { e.preventDefault(); box.focus(); pad.setPointerCapture(e.pointerId); const go = (m) => { const q = pad.getBoundingClientRect(); f(Math.max(0, Math.min(1, (m.clientX - q.left) / q.width)), Math.max(0, Math.min(1, (m.clientY - q.top) / q.height))); mix1(); }; go(e); pad.onpointermove = go; pad.onpointerup = pad.onpointercancel = () => (pad.onpointermove = null); }; };
  slide(sq, (x, y) => { hsb[1] = x * 100; hsb[2] = 100 - y * 100; }); slide(hue, (_, y) => { hsb[0] = Math.min(359.9, 360 - y * 360); });
  code.setAttribute('aria-label', 'Hex colour'); code.oninput = () => { let t = code.value.replace(/[^0-9a-f]/gi, '').toLowerCase(); if (t.length === 3) t = [...t].map((q) => q + q).join(''); if (t.length === 6) put('#' + t); };
  const hd = el('div', { className: 'bar' }, el('h2', { textContent: name === 'Colour' ? 'Colour Picker' : `Colour Picker (${name})` }), ib('close', 'Cancel (Esc)', () => dye.end(false)));
  hd.onpointerdown = (e) => { if (e.target.closest('button')) return; const q = box.getBoundingClientRect(), x = e.clientX - q.left, y = e.clientY - q.top; hd.setPointerCapture(e.pointerId); hd.onpointermove = (m) => put2(m.clientX - x, m.clientY - y, true); hd.onpointerup = () => (hd.onpointermove = null); };
  const put2 = (x, y, keep) => { x = Math.max(6, Math.min(innerWidth - box.offsetWidth - 6, x)); y = Math.max(6, Math.min(innerHeight - box.offsetHeight - 6, y)); if (keep) dyeAt = [x, y]; box.style.left = x + 'px'; box.style.top = y + 'px'; };
  const HS = (i) => (v) => { hsb[i] = Math.min(v, i ? 100 : 359.9); mix1(); }, RG = (i) => (v) => { const a = rgbOf(hex1); a[i] = v; put(hexOf(a)); }, dots = [...new Set([...used, ...COLOURS, '#ff8a00', '#00d5ff', '#a64dff', '#ff2d92', '#808080'])].slice(0, 14).map((q) => { const b = el('button', { type: 'button', title: q, onclick: () => put(q) }); b.style.background = q; b.setAttribute('aria-label', q); return b; });
  const far = window.EyeDropper ? [ib('picker', 'Pick from anywhere on your screen', async () => { try { put((await new EyeDropper().open()).sRGBHex.toLowerCase()); } catch (_) {} })] : [];
  box.replaceChildren(hd, el('div', { className: 'mixer' }, sq, hue, el('div', { className: 'side' }, el('div', { className: 'pair2' }, is, was), el('div', { className: 'nums' }, N('H', 'H', 360, HS(0)), N('r', 'R', 255, RG(0)), N('S', 'S', 100, HS(1)), N('g', 'G', 255, RG(1)), N('B', 'B', 100, HS(2)), N('b', 'B', 255, RG(2))), el('label', { className: 'num hex' }, '#', code, ...far))), el('div', { className: 'dots' }, ...dots), el('div', { className: 'foot' }, el('p', { textContent: 'Click the picture to take a colour' }), tb('Cancel', () => dye.end(false)), Object.assign(tb('OK', () => dye.end(true)), { className: 'main' })));
  was.style.background = old; box.hidden = false; document.body.classList.add('dyeing'); const w = box.offsetWidth; const vr = view.getBoundingClientRect(), l0 = one(), tb1 = r.left < 60 && innerWidth > 760; dyeAt ? put2(...dyeAt) : put2(tb1 || (l0 && l0.type !== 'fill' && l0.x > W / 2) ? vr.left + 12 : vr.right - w - 12, tb1 ? r.bottom - box.offsetHeight + 40 : vr.top + 12); // beside what is being coloured, not over it
  dye = { put, end(ok) { dye = null; box.hidden = true; $('ring').hidden = true; document.body.classList.remove('dyeing'); if (!ok && hex1 !== old) set(old); if (ok && hex1 !== old) { used = [hex1, ...used.filter((q) => q !== hex1)].slice(0, 6); try { localStorage.setItem('inks', JSON.stringify(used)); } catch (_) {} } done(); cursors(); options(); (typing1 ? words : view).focus({ preventScroll: true }); redraw(); } };
  show(old); box.focus({ preventScroll: true }); cursors(); redraw();
}
addEventListener('keydown', (e) => { if (!dye || menu || !['Enter', 'Escape'].includes(e.key) || (e.key === 'Enter' && (document.activeElement === words || e.target.matches('button')))) return; e.preventDefault(); e.stopImmediatePropagation(); dye.end(e.key === 'Enter'); }, true);
addEventListener('pointerdown', (e) => { if (dye && e.target.closest?.('#list,#layfoot,#menus,#panel .tabs')) dye.end(true); }, true);
const inkBox = el('div', { id: 'ink' }), wells = ['bg', 'fg'].map((k) => { const b = chip(k === 'fg' ? 'Foreground colour' : 'Background colour', ink[k], (v) => { ink[k] = v; options(); }); b.classList.add(k); return b; });
inkBox.append(...wells, ib('swap', 'Switch colours (X)', () => { [ink.fg, ink.bg] = [ink.bg, ink.fg]; inks(); options(); }), el('button', { className: 'reset', title: 'Default colours (D)', onclick: () => { Object.assign(ink, { fg: '#111111', bg: '#ffffff' }); inks(); options(); } })); $('tools').append(inkBox);
const inks = () => { wells[0].value = ink.bg; wells[1].value = ink.fg; }; inks();

/* ---------- typing ---------- */
// Keys go to a hidden box; the canvas shows the words, the caret and the highlight. Styles go to the highlighted words, or the whole layer.
const words = $('words'), typeNow = { font: 'montserrat', size: 160, align: 'left' }; let fresh = null, before = '', back1 = null; // back1: the tool to return to after a double-click edit
const range = () => [words.selectionStart, words.selectionEnd];
const nameOf = (t) => t.replace(/\n/g, ' ').trim().slice(0, 30) || 'Text';
async function addText(o) { const l = ready(text('', 0, 0, typeNow.size, { ...typeNow, c: ink.fg, ...o })); l.x = o.x + (o.wrap ? l.w / 2 : l.align === 'left' ? l.w / 2 : l.align === 'right' ? -l.w / 2 : 0); l.y = o.wrap ? o.y + l.h / 2 : o.y; layers.push(l); sel = new Set([l.id]); refresh(); editText(true); needFonts(); }
function editText(isNew, at1) { const l = one(); if (l?.type !== 'text' || l.lock) return; if (typing1 === l.id) return words.focus({ preventScroll: true }); back1 = tool === 'text' ? null : tool; tool = 'text'; fresh = isNew ? l.id : null; before = JSON.stringify(l); typing1 = l.id; words.value = l.text; words.focus({ preventScroll: true }); if (at1 !== undefined) words.setSelectionRange(at1, at1); else if (!isNew) words.select(); $('empty').hidden = true; lightTool(); cursors(); options(true); panel(true); redraw(); }
function endText(cancel) {
  if (!typing1) return; const l = find(typing1); typing1 = null; words.blur(); if (l) { if (cancel && fresh !== l.id) layers[layers.indexOf(l)] = JSON.parse(before); else if (!l.text.trim() || cancel) { layers = layers.filter((q) => q !== l); sel = new Set(); if (fresh !== l.id) commit(); } else { l.name = nameOf(l.text); commit(); } } fresh = null; if (dye) dye.end(true); if (back1) { tool = back1; back1 = null; } lightTool(); cursors(); view.focus({ preventScroll: true }); refresh();
}
words.oninput = () => { // keep each letter's style while the words change around it
  const l = find(typing1); if (!l) return; const a = l.text, b = words.value, st = chars(l); let i = 0, j = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; const caret = words.selectionEnd; i = Math.min(i, caret); while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const like = st[i - 1] || st[i] || PLAIN; st.splice(i, a.length - i - j, ...Array(b.length - i - j).fill(like)); l.text = b; keepRuns(l, st); fitDown(l); redraw(); sync();
};
const fitDown = (l) => { l.pin = 1; fitText(l); delete l.pin; }; // grow downwards, so the first line stays put
let seen = ''; document.addEventListener('selectionchange', () => { if (!typing1 || document.activeElement !== words) return; const now1 = range().join(); if (now1 !== seen) { seen = now1; options(); sync(); } redraw(); });
words.onkeydown = (e) => {
  const l = find(typing1); if (!l) return; const cmd = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if (e.key === 'Escape' || (e.key === 'Enter' && cmd)) { e.preventDefault(); e.stopPropagation(); endText(); setTool('move'); }
  else if (cmd && (k === 'b' || k === 'i' || k === 'u')) { e.preventDefault(); e.stopPropagation(); setStyle(l, k, !getStyle(l, k)); live1(l); options(); sync(); }
  else if (cmd && e.shiftKey && (e.key === '>' || e.key === '<')) { e.preventDefault(); setStyle(l, 'size', Math.max(8, getStyle(l, 'size') + (e.key === '>' ? 10 : -10))); live1(l); options(); sync(); }
  else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !cmd && !e.altKey) { const [a, b] = range(), back = words.selectionDirection === 'backward', i = back ? a : b, c1 = caretAt(l, i), n = c1.line + (e.key === 'ArrowUp' ? -1 : 1), all = layout(l).list, line = all[n], to = !line ? (n < 0 ? 0 : l.text.length) : gapAt(l, c1.a[0], (line.y + line.h / 2), n), fix = e.shiftKey ? (back ? b : a) : to; e.preventDefault(); words.setSelectionRange(Math.min(fix, to), Math.max(fix, to), to < fix ? 'backward' : 'forward'); redraw(); }
};
let clicks = [0, 0];
function typeDown(x, y, e) { // press in the words to place the caret or highlight; press outside to finish, or drag to move
  const l = find(typing1), [u, v] = inside(l, x, y), m = 14 / zoom;
  if (u > -m && v > -m && u < l.w + m && v < l.h + m) {
    const i = gapAt(l, u, v), quick = performance.now() - clicks[0] < 350; clicks = [performance.now(), quick ? clicks[1] + 1 : 1]; words.focus({ preventScroll: true }); const from = e.shiftKey ? range()[0] : i; let a = i, b = i;
    if (clicks[1] === 2) { while (a > 0 && /\S/.test(l.text[a - 1])) a--; while (b < l.text.length && /\S/.test(l.text[b])) b++; } if (clicks[1] === 3) { a = l.text.lastIndexOf('\n', i - 1) + 1; b = l.text.indexOf('\n', i); if (b < 0) b = l.text.length; } if (clicks[1] > 3) { a = 0; b = l.text.length; } if (e.shiftKey) { a = Math.min(from, i); b = Math.max(from, i); }
    words.setSelectionRange(a, b); redraw(); return { kind: 'type', move(p, q) { if (clicks[1] > 1) return; const j = gapAt(l, ...inside(l, p, q)); words.setSelectionRange(Math.min(from, j), Math.max(from, j), j < from ? 'backward' : 'forward'); } };
  }
  const o = [l.x, l.y]; let moved = false; return { kind: 'type', move(p, q) { if (!moved && Math.hypot(p - x, q - y) * zoom < 4) return; moved = true; l.x = o[0] + p - x; l.y = o[1] + q - y; }, up() { if (!moved) endText(); } };
}
const EACH = new Set(['c', 'font', 'size', 'b', 'i', 'u']); // what single letters can have
function getStyle(l, k) { if (typing1 === l.id) { const [a, b] = range(), st = chars(l)[a === b ? Math.max(0, a - 1) : a]; if (st) { if (k === 'size') return l.size * (st.z || 1); if (st[k] !== undefined) return st[k]; } } return l[k]; }
function setStyle(l, k, v) {
  if (!EACH.has(k)) { l[k] = v; if (k in typeNow) typeNow[k] = v; return; } const key = k === 'size' ? 'z' : k, val = k === 'size' ? v / l.size : v, put1 = (st) => ({ ...st, [key]: val });
  if (typing1 === l.id && l.text) { const [a, b] = range(), st = chars(l); if (a !== b && b - a < l.text.length) { const memo = new Map(); for (let i = a; i < b; i++) { if (!memo.has(st[i])) memo.set(st[i], put1(st[i])); st[i] = memo.get(st[i]); } return keepRuns(l, st); } }
  if (k === 'c') ink.fg = v, inks(); if (k in typeNow) typeNow[k] = v; l[k] = v; if (k !== 'size' && l.runs) keepRuns(l, chars(l).map((st) => { const { [key]: _, ...rest } = st; return rest; }));
}
const styled = (l) => new Proxy(l, { get: (o, k) => (EACH.has(k) ? getStyle(o, k) : o[k]), set: (o, k, v) => { setStyle(o, k, v); return true; } });
const live1 = (l) => { typing1 ? fitDown(l) : fitText(l); redraw(); }, done1 = () => { if (!typing1) commit(); };

/* ---------- fonts ---------- */
const FACE = (k) => { const [n, w] = FONTS[k]; return `${w} 17px "${n}"`; }, fontName = (k) => (FONTS[k]?.[0] || k.replace(/^(sys|own):/, '')).replace('Geist Bold', 'Geist');
function fontButton(l) { const b = tb(fontName(l ? getStyle(l, 'font') : typeNow.font), () => fontMenu(b, l)); b.className = 'font'; b.setAttribute('aria-label', 'Font'); b.setAttribute('aria-haspopup', 'listbox'); return b; }
function fontMenu(from, l) { // every name in its own letters; pointing at one tries it on the canvas
  const was = l && JSON.stringify(l), put1 = (k) => { if (!l) { typeNow.font = k; return; } setStyle(l, 'font', k); }, back = () => { if (l) { for (const k of Object.keys(l)) delete l[k]; Object.assign(l, JSON.parse(was)); } };
  const box = popup(from, []); if (!box) return; box.classList.add('fonts'); const find1 = el('input', { type: 'text', placeholder: 'Search fonts' }), list1 = el('div', { className: 'flist' }); let kept = false; find1.setAttribute('aria-label', 'Search fonts');
  const fill1 = () => { const q = find1.value.toLowerCase(); list1.replaceChildren(...Object.keys(FONTS).filter((k) => fontName(k).toLowerCase().includes(q)).slice(0, 300).map((k) => { const b = el('button', { textContent: fontName(k), onclick: async () => { back(); kept = true; closeMenu(); put1(k); await needFonts(); if (l) { live1(l); done1(); if (typing1) words.focus({ preventScroll: true }); } options(true); panel(true); } }); b.style.font = FACE(k); b.onpointerenter = async () => { if (!l) return; back(); const keep = typeNow.font; put1(k); typeNow.font = keep; await needFonts(); if (!kept && menu) { live1(l); } }; return b; })); };
  fill1(); find1.oninput = fill1; box.append(find1, list1, el('hr'), el('button', { textContent: 'Use my computer’s fonts', onclick: async () => { try { const all = await queryLocalFonts(), seen1 = new Map(); for (const f of all) { const w = /black|heavy/i.test(f.style) ? 900 : /bold/i.test(f.style) ? 700 : /regular|roman|book/i.test(f.style) ? 400 : 0; if (w) seen1.set(f.family, Math.max(seen1.get(f.family) || 0, w)); } if (!seen1.size) throw 0; for (const [n, w] of seen1) FONTS['sys:' + n] = [n, w]; fill1(); find1.focus(); } catch (_) { say('This browser did not share its fonts. Use Load font file instead.'); } } }), el('button', { textContent: 'Load font file…', onclick: () => { closeMenu(); $('pickf').click(); } }));
  place1(box, from); menu.gone = () => { if (!kept) { back(); if (l) { fitText(l); redraw(); } } }; find1.focus();
}

/* ---------- options bar ---------- */
const thumb = (l, w, h) => { const cv = canvas(w * 2, h * 2), g = cv.getContext('2d'), k = Math.min(cv.width * .8 / l.w, cv.height * .8 / l.h), s = sprite({ ...l, id: 'x' }, k); g.drawImage(s.c, (cv.width - s.c.width) / 2, (cv.height - s.c.height) / 2); return cv; };
const small = (n, o, k, max, min = 1, done = commit) => { const i = el('input', { type: 'number', value: Math.round(o[k] ?? 0), min, max }); i.setAttribute('aria-label', n); i.oninput = () => { if (i.value !== '') { o[k] = Math.max(min, Math.min(max, +i.value)); redraw(); } }; i.onchange = done; return el('label', { className: 'num' }, n, el('span', { className: 'joined' }, i, slideBtn(i))); };
function slideBtn(i) { // the little arrow that opens a slider
  const b = el('button', { type: 'button', className: 'slide', title: i.getAttribute('aria-label') + ' slider', textContent: '▾', onclick: (e) => { e.preventDefault(); if (i.disabled) return; const box = popup(b, []); if (!box) return; box.classList.add('slider'); const r = el('input', { type: 'range', min: i.min, max: i.max, value: i.value }); r.setAttribute('aria-label', b.title); r.oninput = () => { i.value = r.value; i.dispatchEvent(new Event('input')); }; r.onchange = () => i.dispatchEvent(new Event('change')); box.append(r); place1(box, b); menu.gone = () => { if (typing1) words.focus({ preventScroll: true }); }; } }); b.setAttribute('aria-label', b.title); return b;
}
const well = (n, get, set) => chip(n, get(), (v) => { set(v); redraw(); }, () => commit());
const kinds = (list, now1, set) => list.map((k) => { const b = el('button', { className: 'ib', title: SHAPES[k][0], onclick: () => { set(k); options(); } }); b.append(thumb(shape(k, 0, 0, { c: '#e8e8ea', sw: SHAPES[k][4] === 'line' ? 34 : 0 }), 24, 20)); b.setAttribute('aria-label', SHAPES[k][0]); b.setAttribute('aria-pressed', k === now1); return b; });
const rule = () => el('i'), LETTERS = [['b', 'bold', 'Bold (Ctrl+B)'], ['i', 'italic', 'Italic (Ctrl+I)'], ['u', 'underline', 'Underline (Ctrl+U)'], ['caps', 'caps', 'All caps']];

/* ---------- brush picker ---------- */
const PRESETS = [['Soft Round', { h: 0, sp: 12 }], ['Medium Round', { h: 50, sp: 10 }], ['Hard Round', { h: 100, sp: 10 }], ['Flat', { r: 22, a: -35, sp: 6 }], ['Square', { t: 'square', sp: 4 }], ['Chalk', { t: 'chalk', sp: 14, ja: 100 }], ['Dry Brush', { t: 'bristle', sp: 4 }], ['Spatter', { t: 'spatter', sp: 45, sc: 25, js: 35, ja: 100 }], ['Sponge', { t: 'sponge', sp: 35, sc: 12, js: 20, ja: 100 }], ['Dots', { sp: 140 }]].map(([n, o]) => [n, { t: 'round', h: 100, a: 0, r: 100, sc: 0, js: 0, ja: 0, ...o }]);
const light = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
function dabPic(b, n) { const cv = canvas(n * 2, n * 2), g = cv.getContext('2d'), s = n * 1.7; g.translate(n, n); dabs(g, { ...b, s, c: light(), p: [0, 0], sc: 0, js: 0, ja: 0 }, 1); return cv; }
const tipBits = () => { const b = tipOf(), o = el('button', { className: 'tipb', title: 'Brush picker (right-click)', onclick: () => { const r = o.getBoundingClientRect(); $('brushes').hidden ? brushBox(r.left, r.bottom + 4) : closeBrushes(); } }, dabPic(b, 18), el('span', { textContent: '▾' })); o.setAttribute('aria-label', 'Brush picker'); return [o, small('Size', b, 's', 600, 1, () => {}), small('Hardness', b, 'h', 100, 0, () => {})]; };
const closeBrushes = () => { $('brushes').hidden = true; };
function brushBox(x, y) {
  const b = tipOf(), box = $('brushes'), dial = el('canvas', { width: 176, height: 176, title: 'Drag to turn, drag a dot to squeeze' }), show = el('canvas', { width: 584, height: 120 }), tips = el('div', { className: 'tips' });
  const look = () => {
    const g = dial.getContext('2d'), ink1 = light(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 176, 176); g.translate(88, 88); g.rotate(b.a * Math.PI / 180); g.strokeStyle = g.fillStyle = ink1; g.lineWidth = 2; g.globalAlpha = .3; g.beginPath(); g.moveTo(-84, 0); g.lineTo(84, 0); g.moveTo(0, -84); g.lineTo(0, 84); g.stroke(); g.globalAlpha = 1; g.beginPath(); g.ellipse(0, 0, 62, Math.max(2, 62 * b.r / 100), 0, 0, TAU); g.stroke(); g.beginPath(); g.moveTo(86, 0); g.lineTo(72, -8); g.lineTo(72, 8); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(0, s * 62 * b.r / 100, 6, 0, TAU); g.fill(); }
    const q = show.getContext('2d'), p = []; q.clearRect(0, 0, 584, 120); for (let i = 0; i <= 60; i++) p.push(50 + i * 8, 60 - Math.sin(i / 60 * TAU) * 26); stroke(q, { ...b, s: Math.min(46, Math.max(6, b.s)), c: ink1, p, q: 3 }, 1);
    [...tips.children].forEach((t, i) => t.setAttribute('aria-pressed', Object.entries(PRESETS[i][1]).every(([k, v]) => b[k] === v)));
  };
  const live = () => { look(); marks(); options(); }, F = (k, n, max, min = 0) => field(S(k, n, max, min), b, live), rows = [F('s', 'Size', 600, 1), F('h', 'Hardness'), F('a', 'Angle', 180, -180), F('r', 'Roundness', 100, 1), F('sp', 'Spacing', 300, 1), F('sc', 'Scatter', 200), F('js', 'Random Size'), F('ja', 'Random Angle')], all = () => { rows.forEach((r) => r.sync()); live(); };
  for (const [n, o] of PRESETS) { const t = el('button', { title: n, onclick: () => { Object.assign(b, o); all(); } }, dabPic(o, 20)); t.setAttribute('aria-label', n); tips.append(t); }
  dial.onpointerdown = (e) => { dial.setPointerCapture(e.pointerId); const at1 = (m) => { const r = dial.getBoundingClientRect(); return turn(m.clientX - r.left - 44, m.clientY - r.top - 44, -b.a); }, [u, v] = at1(e), squeeze = Math.abs(u) < 10 && Math.abs(Math.abs(v) - 31 * b.r / 100) < 10;
    const go = (m) => { const [p, q] = at1(m); if (squeeze) b.r = Math.max(1, Math.min(100, Math.round(Math.abs(q) / 31 * 100))); else { let a = Math.round(b.a + Math.atan2(q, p) * 180 / Math.PI); if (m.shiftKey) a = Math.round(a / 15) * 15; b.a = ((a + 540) % 360) - 180; } all(); }; if (!squeeze) go(e); dial.onpointermove = go; dial.onpointerup = dial.onpointercancel = () => (dial.onpointermove = null); };
  box.replaceChildren(el('div', { className: 'dial' }, dial, el('div', {}, ...rows.slice(0, 4))), tips, ...rows.slice(4), show); box.hidden = false; look();
  box.style.left = Math.max(8, Math.min(innerWidth - box.offsetWidth - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - box.offsetHeight - 8, y)) + 'px';
}
addEventListener('pointerdown', (e) => { const b = $('brushes'); if (!b.hidden && !b.contains(e.target) && !e.target.closest('.tipb')) closeBrushes(); }, true);
function options(force) {
  const o = $('options'), l = one(); if (!force && o.contains(document.activeElement) && document.activeElement.matches('input')) return; o.replaceChildren(el('span', { className: 'cur', innerHTML: icon(tool) }), rule());
  if (tool === 'brush') return o.append(...tipBits(), well('Colour', () => ink.fg, (v) => { ink.fg = v; inks(); }));
  if (tool === 'eraser') return o.append(...tipBits(), rule(), tb('Erase', () => { rubber.back = false; options(); }, !rubber.back), tb('Restore', () => { rubber.back = true; options(); }, rubber.back));
  if (['wand', 'magic', 'bucket'].includes(tool)) { if (tool === 'bucket') o.append(well('Colour', () => ink.fg, (v) => { ink.fg = v; inks(); })); const tick = (n, k) => { const i = el('input', { type: 'checkbox', checked: wand[k] }); i.onchange = () => { wand[k] = i.checked; if (tool === 'wand') againWand(); }; return el('label', { className: 'num' }, i, n); }, t = small('Tolerance', wand, 'tol', 255, 0, () => {}), q = t.querySelector('input'), set = q.oninput; q.oninput = () => { set(); if (tool === 'wand') againWand(); }; o.append(t, tick('Contiguous', 'near'), tick('Sample All Layers', 'all')); if (tool !== 'wand') return; o.append(rule()); }
  if (['marquee', 'ellipse', 'lasso', 'poly', 'wand'].includes(tool)) return o.append(tb('Delete Inside', () => maskArea(false)), tb('Keep Inside', () => maskArea(true)), tb('Deselect', () => { area = null; redraw(); }));
  if (tool === 'zoom' || tool === 'hand') return o.append(tb('100%', () => zoomTo(1)), tb('Fit Screen', fit));
  if (tool === 'gradient') return o.append(well('From', () => ink.fg, (v) => { ink.fg = v; inks(); }), well('To', () => ink.bg, (v) => { ink.bg = v; inks(); }));
  if (tool === 'picker') return o.append(el('span', { className: 'chip', style: `background:${ink.fg}` }), el('span', { textContent: ink.fg.toUpperCase() }));
  if (tool === 'crop') return o.append(tb('Reset Crop', () => { if (!cap(l)) return; const a = cap(l), k = l.w / l.src[2]; l.src = [0, 0, a.w, a.h]; l.w = a.w * k; l.h = a.h * k; commit(); refresh(); }), tb('Fill Canvas', () => fillCanvas()));
  if (tool === 'arrow') o.append(...kinds(Object.keys(ENDS), arrowKind, (k) => (arrowKind = k)), rule()); if (tool === 'shape') o.append(...kinds(['rect', 'ellipse', 'triangle', 'tick', 'cross', 'ring', 'underline'], shapeKind, (k) => (shapeKind = k)), rule());
  if (l?.type === 'text' || tool === 'text') {
    const t = l?.type === 'text' ? l : null, q = t ? styled(t) : typeNow, go = () => { if (t) live1(t); }, end = () => { if (t) done1(); };
    o.append(fontButton(t), small('Size', { get v() { return q.size; }, set v(x) { q.size = x; go(); } }, 'v', 900, 8, end), well('Colour', () => (t ? q.c : ink.fg), (v) => { if (t) { q.c = v; go(); } else { ink.fg = v; inks(); } }), rule());
    if (t) o.append(...LETTERS.map(([k, i, n]) => ib(i, n, () => { q[k] = !q[k]; go(); end(); options(true); panel(true); }, q[k])), rule());
    o.append(...['left', 'center', 'right'].map((a) => ib(a, { left: 'Align left', center: 'Align centre', right: 'Align right' }[a], () => { typeNow.align = a; if (t) { t.align = a; go(); end(); } options(true); }, q.align === a)));
    if (t) o.append(rule(), ib('warp', 'Warp text', () => { t.warp = t.warp ? '' : 'arc'; t.bend ||= 40; if (!t.warp) delete t.bend; go(); end(); dock = 'props'; options(true); panel(true); }, !!t.warp)); if (typing1) o.append(rule(), ib('close', 'Cancel', () => endText(true)), ib('tick', 'Finish (Ctrl+Enter or click away)', () => { endText(); setTool('move'); }));
    if (typing1) o.querySelectorAll('button').forEach((b) => (b.onmousedown = (e) => e.preventDefault())); return;
  }
  if (l?.type === 'shape') return o.append(well('Fill', () => l.c, (v) => (l.c = v)), ...(SHAPES[l.kind][4] === 'line' ? [small('Thickness', l, 'sw', 120)] : [])); if (tool === 'arrow' || tool === 'shape') return o.append(well('Fill', () => ink.fg, (v) => { ink.fg = v; inks(); }));
  o.append(...aligns()); o.querySelectorAll('.ib').forEach((b) => (b.disabled = !sel.size));
}
const aligns = () => [['al', 'Align left edges', (l, q) => (l.x -= q[0])], ['ac', 'Align horizontal centres', (l) => (l.x = W / 2)], ['ar', 'Align right edges', (l, q) => (l.x += W - q[2])], ['at', 'Align top edges', (l, q) => (l.y -= q[1])], ['am', 'Align vertical centres', (l) => (l.y = H / 2)], ['ab', 'Align bottom edges', (l, q) => (l.y += H - q[3])]].map(([i, n, f]) => ib(i, n, () => { chosen().filter((l) => !l.lock).forEach((l) => f(l, bounds(l))); commit(); refresh(); })).concat(rule(), ib('fliph', 'Flip horizontal', () => flip('fx')), ib('flipv', 'Flip vertical', () => flip('fy')));
const flip = (k) => { chosen().forEach((l) => (l[k] = !l[k])); commit(); redraw(); };
$('pickf').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = f.name.replace(/\.\w+$/, '').replace(/["\\]/g, ''); await useFont(n, f); const l = one(); typeNow.font = 'own:' + n; if (l?.type === 'text') { setStyle(l, 'font', 'own:' + n); live1(l); done1(); } options(true); panel(true); } catch (_) { say('Could not read that font'); } };
async function useFont(n, blob) { const face = new FontFace(n, await blob.arrayBuffer()); await face.load(); document.fonts.add(face); FONTS['own:' + n] = [n, 400]; loaded.add('own:' + n); fontTick++; assets.set('own:' + n, { blob, font: n }); store('put', 'own:' + n, blob); }
function fillCanvas() { const l = one(); if (!cap(l)) return; Object.assign(l, { x: W / 2, y: H / 2, w: W, h: H, rot: 0 }); cover(l); commit(); refresh(); }

/* ---------- the small bar under a selection ---------- */
function bar() {
  const b = $('bar'), l = one(); b.hidden = !l || !!drag || tool !== 'move' || l.lock || l.hide || l.type === 'adjust' || l.type === 'fill' || typing1; if (b.hidden) return; const key = l.id + l.mask + l.type;
  if (b.dataset.k !== key) { b.dataset.k = key; b.replaceChildren(...(l.type === 'image' ? [tb('Remove Background', () => cutOut(l)), tb('Replace', () => choose(l))] : l.type === 'text' ? [tb('Edit Text', () => editText())] : []), ...(l.mask ? [tb('Clear Mask', () => { delete l.mask; commit(); refresh(); })] : []), tb('Layer Style', () => styles(l)), ib('copy', 'Duplicate (Ctrl+J)', () => duplicate()), ib('bin', 'Delete (Del)', remove)); }
  const q = bounds(l), r = view.getBoundingClientRect(), w = b.offsetWidth; b.style.left = Math.max(8, Math.min(r.width - w - 8, px + (q[0] + q[2]) / 2 * zoom - w / 2)) + 'px'; b.style.top = Math.max(8, Math.min(r.height - 48, py + q[3] * zoom + 14)) + 'px';
}

/* ---------- settings built from short descriptions ---------- */
const S = (k, n, max = 100, min = 0) => ({ k, n, max, min }), C = (k, n) => ({ k, n, t: 'colour' }), T = (k, n) => ({ k, n, t: 'check' });
const ADJ = [S('br', 'Brightness', 100, -100), S('co', 'Contrast', 100, -100), S('hu', 'Hue', 180, -180), S('sa', 'Saturation', 100, -100), S('te', 'Temperature', 100, -100), S('cl', 'Clarity'), S('bl', 'Blur', 60), T('inv', 'Invert')];
const FX = { ol: ['Stroke', { ol: 12, olc: '#ffffff' }, [S('ol', 'Size', 80), C('olc', 'Colour')]], ov: ['Colour Overlay', { ov: 100, ovc: '#ff3b3b' }, [S('ov', 'Opacity'), C('ovc', 'Colour')]], gl: ['Outer Glow', { gl: 45, gls: 80, glc: '#ffffff' }, [S('gls', 'Opacity'), S('gl', 'Size', 150), C('glc', 'Colour')]], sh: ['Drop Shadow', { sh: 60, shb: 30, shd: 14, sha: 90, shc: '#000000' }, [S('sh', 'Opacity'), S('sha', 'Angle', 360), S('shd', 'Distance', 150), S('shb', 'Size', 150), C('shc', 'Colour')]] };
const FILLOPTS = { solid: [C('c', 'Colour')], linear: [C('c', 'From'), C('c2', 'To'), S('ang', 'Angle', 360)], radial: [C('c', 'Centre'), C('c2', 'Edge'), S('sz', 'Scale')], fade: [C('c', 'Colour'), S('amt', 'Opacity'), S('sz', 'Reach'), S('ang', 'Angle', 360)], vignette: [C('c', 'Colour'), S('amt', 'Amount'), S('sz', 'Midpoint')], rays: [C('c', 'Rays'), C('c2', 'Between'), S('sz', 'Number')], split: [C('c', 'Left'), C('c2', 'Right'), S('ang', 'Angle', 130, 50)], grid: [C('c', 'Lines'), C('c2', 'Colour'), S('sz', 'Size')], dots: [C('c', 'Dots'), C('c2', 'Colour'), S('sz', 'Size')], speed: [C('c', 'Colour'), S('amt', 'Amount')], glow: [C('c', 'Colour'), S('amt', 'Amount')], grain: [S('amt', 'Amount'), S('sz', 'Size')] };
function field(f, o, live, done = () => {}) {
  const row = el('label', { className: 'f' }), name = el('span', { textContent: f.n }), v = () => o[f.k] ?? 0; row.dataset.k = f.k;
  if (f.t === 'colour') {
    const box = el('div', { className: 'f w' }), set = (x) => { pick.value = o[f.k] = x; live(); }, pick = chip(f.n, v() || '#ffffff', set, () => done()); box.dataset.k = f.k;
    const sw = el('div', { className: 'sw' }, pick); for (const q of COLOURS) { const b = el('button', { type: 'button', title: q, onclick: () => { set(q); done(); } }); b.style.background = q; b.setAttribute('aria-label', `${f.n} ${q}`); sw.append(b); } box.append(name, sw); box.sync = () => (pick.value = v() || '#ffffff'); return box;
  }
  if (f.t === 'words') { row.classList.add('w'); const i = el('input', { type: 'text', value: v() || '' }); i.oninput = () => { o[f.k] = i.value; live(); }; i.onchange = () => done(); row.append(name, i); row.sync = () => (i.value = v() || ''); return row; }
  if (f.t === 'check') { row.classList.add('w'); const i = el('input', { type: 'checkbox', checked: !!v() }); i.onchange = () => { o[f.k] = i.checked; live(); done(true); }; row.append(name, i); row.sync = () => (i.checked = !!v()); return row; }
  const step = f.step || 1, r = el('input', { type: 'range', min: f.min || 0, max: f.max, step }), n = el('input', { type: 'number', step }), tidy = (x) => Math.round(x / step) * step; n.setAttribute('aria-label', f.n); r.setAttribute('aria-label', f.n);
  const show = () => { r.value = v(); n.value = +tidy(v()).toFixed(2); }, set = (x) => { if (Number.isFinite(x)) { o[f.k] = x; live(); } }; show(); r.oninput = () => { set(+r.value); n.value = r.value; }; n.oninput = () => { if (n.value !== '') { set(+n.value); r.value = n.value; } }; r.onchange = n.onchange = () => done(); n.min = f.min || 0; n.max = f.max;
  r.ondblclick = () => { if (f.min < 0) { set(0); show(); done(); } }; row.append(name, r, n); row.sync = show; return row;
}
const sync = () => document.querySelectorAll('#panel [data-k]').forEach((r) => document.activeElement?.closest?.('[data-k]') !== r && r.sync?.());

/* ---------- upper panel: Properties, Adjustments, Library, History ---------- */
let dock = 'props', shelfMade = null;
const BACK = ['solid', 'linear', 'radial', 'rays', 'split', 'grid', 'dots'];
const TEXTS = [['Outline', { font: 'montserrat', c: '#ffffff', ol: 16, olc: '#000000' }], ['Impact', { font: 'anton', c: '#ffffff', caps: true, sh: 80, shb: 20, shd: 12, sha: 90, shc: '#000000' }], ['Highlight', { font: 'montserrat', c: '#111111', box: true, boxc: '#ffd92e' }], ['Red box', { font: 'archivo', c: '#ffffff', box: true, boxc: '#e60023' }], ['Gradient', { font: 'anton', c: '#fff34d', c2: '#ff8a00', fade: true, caps: true, ol: 14, olc: '#000000' }], ['Glow', { font: 'montserrat', c: '#ffffff', gl: 40, gls: 90, glc: '#ff2d2d' }], ['Handwritten', { font: 'marker', c: '#ffffff', sh: 70, shb: 14, shd: 8, sha: 90, shc: '#000000' }], ['Curved', { font: 'montserrat', c: '#ffffff', ol: 12, olc: '#000000', warp: 'arc', bend: 45 }]];
const needShelf = async () => { await Promise.all([...new Set(TEXTS.map(([, o]) => o.font))].map((k) => document.fonts.load(`${FONTS[k][1]} 40px "${FONTS[k][0]}"`).then(() => loaded.add(k)).catch(() => {}))); fontTick++; };
function backdrop(l) { under(l); commit(); select(l.id); }
const TABS = { props: 'Properties', adjust: 'Adjustments', library: 'Library', history: 'History' };
for (const [k, n] of Object.entries(TABS)) { const b = tb(n, () => { dock = k; panel(); }); b.dataset.d = k; b.setAttribute('role', 'tab'); $('tabs').append(b); }
const props = () => { if (dock === 'props' || dock === 'adjust') panel(); };
const group = (n, ...kids) => el('section', {}, el('h3', { textContent: n }), ...kids);
const cell = (n, get, set) => { const i = el('input', { type: 'number', value: Math.round(get()) }), r = el('label', { className: 'cell' }, n, i); i.setAttribute('aria-label', n); if (n === 'W' || n === 'H') i.min = 4; i.oninput = () => { if (i.value !== '' && isFinite(i.value)) { set(+i.value); redraw(); } }; i.onchange = () => { commit(); sync(); }; r.dataset.k = 'cell' + n; r.sync = () => (i.value = Math.round(get())); return r; };
function panel(force) {
  const p = $('panel'), l = one(), key = dock + (l?.id || ''); if (p.contains(document.activeElement) && !force && typing1 && p.dataset.for === key) return; const top = p.dataset.for === key ? p.scrollTop : 0; p.dataset.for = key;
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.d === dock)); p.replaceChildren(...PANELS[dock](l)); p.scrollTop = top;
}
const PANELS = {
  props(l) {
    if (sel.size > 1) return [group(`${sel.size} layers`)];
    if (!l) { const b = layers.find((q) => q.kind === 'solid'); return [group('Canvas', el('div', { className: 'cells' }, el('span', { className: 'cell', textContent: 'W 1920 px' }), el('span', { className: 'cell', textContent: 'H 1080 px' })), ...(b ? [field(C('c', 'Background'), b, redraw, commit)] : []))]; }
    const live = () => { if (l.type === 'text') fitText(l); redraw(); }, done = (again) => { commit(); options(); if (again) panel(); }, f = (...q) => q.map((x) => field(x, l, live, done)), box = [];
    if (l.type !== 'fill' && l.type !== 'adjust') { const size = (k, o) => (x) => { x = Math.max(4, x); const z = x / l[k]; if (l.type === 'text' && l.wrap && !l.warp) { l[k === 'w' ? 'wrap' : 'tall'] = x; fitText(l); } else if (l.type === 'text') { l.size *= z; fitText(l); } else { if (l.type === 'image') l[o] *= z; l[k] = x; } }; box.push(group('Transform', el('div', { className: 'cells' }, cell('W', () => l.w, size('w', 'h')), cell('H', () => l.h, size('h', 'w')), cell('X', () => l.x - l.w / 2, (x) => (l.x = x + l.w / 2)), cell('Y', () => l.y - l.h / 2, (y) => (l.y = y + l.h / 2)), cell('°', () => l.rot || 0, (a) => (l.rot = a)), el('span', { className: 'pair' }, ib('fliph', 'Flip horizontal', () => flip('fx')), ib('flipv', 'Flip vertical', () => flip('fy')))))); }
    if (l.type === 'text') {
      const q = styled(l), go = () => live1(l), end = (again) => { done1(); options(); if (again) panel(true); }, g = (...x) => x.map((d) => field(d, q, go, end)), warp = el('select', { onchange: () => { l.warp = warp.value; if (l.warp) l.bend ||= 40; else delete l.bend; go(); end(true); } }); warp.setAttribute('aria-label', 'Warp style'); for (const [k, n] of [['', 'None'], ...Object.entries(WARPS)]) warp.append(el('option', { value: k, textContent: n, selected: k === (l.warp || '') }));
      box.push(group('Character', fontButton(l), ...g(S('size', 'Size', 700, 10), { ...S('lh', 'Leading', 2, .6), step: .01 }, S('ls', 'Tracking', 60, -20), C('c', 'Colour'))), group('Warp Text', warp, ...(l.warp ? g(S('bend', 'Bend', 100, -100)) : [])), group('Fill', ...g(T('fade', 'Gradient'), ...(l.fade ? [C('c2', 'To')] : []), T('box', 'Background'), ...(l.box ? [C('boxc', 'Colour')] : []))));
    }
    if (l.type === 'image') { const a = cap(l), z = a ? Math.round(l.w / l.src[2] * 100) : 100; box.push(group('Smart Object', el('p', { className: 'note', textContent: `Original kept: ${a?.w} x ${a?.h} px, shown at ${z}%.${z > 130 ? ' It may look soft at this size.' : ''}` }))); }
    if (l.type === 'image') box.push(group('Quick Actions', el('div', { className: 'btns' }, tb('Remove Background', () => cutOut(l)), tb('Fill Canvas', fillCanvas))), group('Corners', ...f(S('rad', 'Radius', 300))));
    if (l.type === 'shape') { const k = SHAPES[l.kind][4]; box.push(group('Appearance', ...f(...(l.label !== undefined ? [{ k: 'label', n: 'Text', t: 'words' }] : []), C('c', 'Fill'), ...(k === 'fill2' ? [C('c2', 'Mark')] : []), ...(k === 'line' ? [S('sw', 'Thickness', 90, 2)] : []), ...(k === 'line' && ENDS[l.kind] ? [T('solid', 'Solid head')] : []), ...(k === 'fill' || k === 'box' ? [T('grad', 'Gradient'), ...(l.grad ? [C('gradc', 'To')] : [])] : []), ...(k === 'box' ? [S('rad', 'Radius', 300)] : [])))); }
    if (l.type === 'fill') box.push(group(FILLS[l.kind][0], ...f(...(FILLOPTS[l.kind] || [])))); if (l.type === 'adjust') box.push(group('Adjustment', ...f(...ADJ))); return box;
  },
  adjust(l) {
    const own = l?.type === 'image' || l?.type === 'adjust'; return own ? [group(l.name, ...ADJ.map((x) => field(x, l, redraw, commit)), tb('Reset', () => { for (const x of ADJ) delete l[x.k]; commit(); refresh(); }))] : [group('Adjustments', tb('New Adjustment Layer', adjustLayer))];
  },
  library() {
    if (shelfMade) return [shelfMade]; const box = el('div', { className: 'shelf' });
    const part = (n, cls, items) => { const g = el('div', { className: 'grid ' + cls }); for (const [name, node, go] of items) { const b = el('button', { title: name, onclick: go }, node()); b.setAttribute('aria-label', name); g.append(b); } box.append(el('h3', { textContent: n }), g); };
    const mini = { bar: [420, 44], record: [460, 280], divide: [40, 260] };
    const shapes = (...ks) => ks.map((k) => { const o = SHAPES[k][5] ? {} : { c: '#ffffff' }, [w, h] = mini[k] || [SHAPES[k][2], SHAPES[k][3]]; return [SHAPES[k][0], () => thumb({ ...shape(k, 0, 0, o), w, h }, 60, 44), () => { add(shape(k, W / 2, k === 'bar' ? H - 40 : H / 2, o)); needFonts(); }]; });
    const backs = (...ks) => ks.map((k) => [FILLS[k][0], () => { const cv = canvas(240, 135); compose(cv, [...(BACK.includes(k) ? [] : [fill('solid', { c: '#77777d', id: 'x' })]), fill(k, { id: 'y' })], 240 / W); return cv; }, () => (BACK.includes(k) ? backdrop(ready(fill(k))) : lightLayer(k))]);
    const photo = (name, id, o) => ({ type: 'image', name, asset: id, x: W / 2, y: H / 2, rad: 0, ol: 0, olc: '#ffffff', ...o }), load = async (f) => addAsset(await (await fetch(f)).blob());
    needShelf().then(() => {
      part('Text styles', '', TEXTS.map(([n, o]) => [n, () => { const cv = canvas(240, 110), l = ready(text(n, 0, 0, 200, o)), k = Math.min(200 / l.w, 70 / l.h); l.x = 120 / k; l.y = 55 / k; compose(cv, [fill('solid', { c: '#5b5b61', id: 'x', w: 9999, h: 9999 }), l], k); return cv; }, () => { const l = ready(text(n, 0, 0, 200, { ...o, align: 'center' })); l.x = W / 2; l.y = H / 2; add(l); needFonts(); setTool('text'); editText(); }]));
      part('Arrows', 'sq', shapes('fat', 'curve', 'swoop', 'loop', 'block', 'straight', 'double'));
      part('Marks', 'sq', shapes('ring', 'strike', 'check', 'cross', 'tick', 'underline', 'marker', 'spark'));
      part('YouTube', 'sq', shapes('play', 'subscribe', 'bar', 'stamp', 'live', 'verified', 'search', 'record', 'cursor'));
      part('Callouts', 'sq', shapes('bubble', 'burst', 'tag', 'number', 'versus', 'banner', 'bolt', 'star', 'frame', 'divide'));
      part('Emoji', 'em', EMOJI.map((e) => { const n = e.replaceAll('-', ' '), name = e.startsWith('backhand') ? 'Pointing hand' : n[0].toUpperCase() + n.slice(1); return [name, () => el('img', { src: `emoji/${e}.svg`, alt: '', loading: 'lazy', width: 40, height: 40 }), async () => { const id = await load(`emoji/${e}.svg`), a = assets.get(id); add(photo(name, id, { src: [0, 0, a.w, a.h], w: 380, h: 380 })); }]; }));
      part('Backgrounds', '', backs('radial', 'linear', 'rays', 'split', 'grid', 'dots'));
      part('Light and mood', '', backs('vignette', 'fade', 'glow', 'speed', 'grain'));
      part('Photos', '', Object.entries(STOCK).map(([f, n]) => [n, () => el('img', { src: `stock/${f}-s.webp`, alt: '', loading: 'lazy', width: 160, height: 90 }), async () => { const l = photo(n, await load(`stock/${f}.webp`), { w: W, h: H }); cover(l); backdrop(ready(l)); }]));
      shelfMade = box;
    });
    return [box];
  },
  history() { const all = [...past, now, ...[...next].reverse()]; return [el('ol', { className: 'hist' }, ...all.map((_, i) => { const b = tb(names[i] || 'Open', () => { while (past.length > i) undo(); while (past.length < i) redo(); }, i === past.length); if (i > past.length) b.className = 'later'; return el('li', {}, b); }))]; },
};
const lightLayer = (k) => { const l = fill(k, k === 'glow' ? { lock: false, w: 1200, h: 1200, c: '#ffffff' } : {}); ready(l); layers.push(l); commit(); dock = 'props'; select(l.id); };
const adjustLayer = () => { dock = 'adjust'; add({ type: 'adjust', name: 'Adjustment', x: W / 2, y: H / 2, w: W, h: H }); };
const adjust = () => { const l = one(); if (l?.type === 'image' || l?.type === 'adjust') { dock = 'adjust'; panel(); } else adjustLayer(); };
const toggleAdj = (k, v) => { let l = one(); if (l?.type !== 'image' && l?.type !== 'adjust') { adjustLayer(); l = one(); } l[k] = l[k] === v ? 0 : v; commit(); refresh(); };

/* ---------- Layer Style ---------- */
let fxNow = 'ol';
function styles(l = one(), open) {
  if (!l || l.type === 'fill' || l.type === 'adjust') return say('Select a layer first'); const d = $('style'), was = JSON.stringify(l), shut = () => { d.hidden = true; }; if (open) fxNow = open; d.hidden = false;
  const draw1 = () => {
    const me = find(l.id); if (!me) return shut(); const left = el('div', { className: 'names' }), right = el('div', { className: 'opts' }, el('h3', { textContent: FX[fxNow][0] }), ...FX[fxNow][2].map((f) => field(f, me, () => { redraw(); const i = left.querySelector(`[data-x=${fxNow}]`); if (i) i.checked = !!me[fxNow]; }, () => { commit(); })));
    for (const k in FX) { const i = el('input', { type: 'checkbox', checked: !!me[k] }); i.dataset.x = k; i.setAttribute('aria-label', FX[k][0]); i.onchange = () => { fxNow = k; if (i.checked) Object.assign(me, FX[k][1]); else me[k] = 0; commit(); redraw(); draw1(); }; const b = tb(FX[k][0], () => { fxNow = k; if (!me[k]) { Object.assign(me, FX[k][1]); commit(); redraw(); } draw1(); }); left.append(el('div', { className: k === fxNow ? 'on' : '' }, i, b)); }
    const head = el('div', { className: 'bar' }, el('h2', { textContent: 'Layer Style' })); head.onpointerdown = (e) => { const r = d.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; head.setPointerCapture(e.pointerId); head.onpointermove = (m) => { d.style.left = Math.max(0, Math.min(innerWidth - r.width, m.clientX - x)) + 'px'; d.style.top = Math.max(0, Math.min(innerHeight - 60, m.clientY - y)) + 'px'; d.style.right = 'auto'; }; head.onpointerup = () => (head.onpointermove = null); };
    d.replaceChildren(head, el('div', { className: 'two' }, left, right), el('div', { className: 'foot' }, tb('Cancel', () => { const i = layers.findIndex((q) => q.id === l.id); if (i >= 0) layers[i] = JSON.parse(was); commit(); refresh(); shut(); }), Object.assign(tb('OK', () => { commit(); refresh(); shut(); }), { className: 'main' })));
  }; draw1();
}

/* ---------- Layers panel ---------- */
const BL = $('blend'), OP = $('opacity'); for (const [k, n] of BLENDS) BL.append(el('option', { value: k, textContent: n })); BL.onchange = () => { chosen().forEach((l) => (l.blend = BL.value)); commit(); redraw(); };
const setOp = (v) => { chosen().forEach((l) => (l.op = Math.max(0, Math.min(1, v / 100)))); redraw(); }; OP.oninput = () => OP.value !== '' && setOp(+OP.value); OP.onchange = () => { commit(); list(); };
OP.min = 0; OP.max = 100; OP.setAttribute('aria-label', 'Opacity'); OP.after(slideBtn(OP));
$('lockit').innerHTML = icon('lock'); $('lockit').onclick = () => { const on = !chosen().every((l) => l.lock); chosen().forEach((l) => (l.lock = on)); commit(); refresh(); };
let listTimer, moving = null; const list = () => { clearTimeout(listTimer); listTimer = setTimeout(drawList, 30); };
function drawList() {
  const box = $('list'), top = box.scrollTop, f = chosen()[0]; BL.disabled = OP.disabled = $('lockit').disabled = !f; BL.value = f?.blend || 'source-over'; if (document.activeElement !== OP) OP.value = f ? Math.round((f.op ?? 1) * 100) : 100; $('lockit').setAttribute('aria-pressed', !!f && chosen().every((l) => l.lock));
  box.replaceChildren(...layers.map((l) => {
    const li = el('li', { className: (sel.has(l.id) ? 'on ' : '') + (l.hide ? 'off' : ''), draggable: true }), eye = ib('eye', l.hide ? 'Show layer' : 'Hide layer', (e) => { e.stopPropagation(); l.hide = !l.hide; commit(); refresh(); }); eye.classList.add('eye'); li.dataset.id = l.id;
    let pic; if (l.type === 'adjust') pic = el('span', { className: 'pic', innerHTML: icon('half') }); else if (l.type === 'text') pic = el('span', { className: 'pic', textContent: 'T' }); else if (l.type === 'fill' || l.type === 'draw') { pic = canvas(76, 44); compose(pic, [{ ...l, hide: false, op: 1, blend: 'source-over' }], 76 / W); } else pic = thumb({ ...l, ol: 0, sh: 0, gl: 0 }, 38, 22);
    const name = el('span', { className: 'name', textContent: l.name }); name.ondblclick = (e) => { e.stopPropagation(); const i = el('input', { value: l.name }); name.replaceWith(i); li.draggable = false; i.focus(); i.select(); i.onblur = () => { l.name = i.value.trim() || l.name; commit(); list(); }; i.onkeydown = (q) => { q.stopPropagation(); if (q.key === 'Enter') i.blur(); }; };
    li.append(eye, pic, name); if (Object.keys(FX).some((k) => l[k])) { const b = tb('fx', (e) => { e.stopPropagation(); select(l.id); styles(l); }); b.className = 'fxb'; b.title = 'Layer Style'; li.append(b); } if (l.lock) { const b = ib('lock', 'Unlock layer', (e) => { e.stopPropagation(); l.lock = false; commit(); refresh(); }); b.classList.add('lk'); li.append(b); }
    li.onclick = (e) => { if (e.detail > 1) return; if (e.shiftKey && sel.size) { const a = layers.indexOf(chosen()[0]), b = layers.indexOf(l); return select(layers.slice(Math.min(a, b), Math.max(a, b) + 1).map((q) => q.id)); } select(l.id, e.ctrlKey || e.metaKey); }; li.ondblclick = () => { if (l.type !== 'fill' && l.type !== 'adjust') styles(l); };
    li.ondragstart = (e) => { e.dataTransfer.setData('text/x-layer', l.id); e.dataTransfer.effectAllowed = 'move'; moving = l.id; }; const low = (e) => { const b = li.getBoundingClientRect(); return e.clientY > b.top + b.height / 2; }; li.ondragover = (e) => { if (!moving) return; e.preventDefault(); li.classList.toggle('under', low(e)); li.classList.toggle('to', !low(e)); }; li.ondragleave = () => li.classList.remove('to', 'under');
    li.ondrop = (e) => { if (!moving) return; e.preventDefault(); e.stopPropagation(); const m = find(moving); moving = null; if (!m || m === l) return list(); layers.splice(layers.indexOf(m), 1); layers.splice(layers.indexOf(l) + (low(e) ? 0 : 1), 0, m); commit(); refresh(); }; li.ondragend = () => { moving = null; list(); }; return li;
  }).reverse()); box.scrollTop = top;
}
const newLayer = () => add({ type: 'draw', name: `Layer ${layers.length}`, x: W / 2, y: H / 2, w: W, h: H, strokes: [], ol: 0, olc: '#000000' });
$('layfoot').append(Object.assign(tb('fx', (e) => popup(e.currentTarget, Object.keys(FX).map((k) => [FX[k][0] + '…', '', () => { const l = one(); if (l && !l[k] && l.type !== 'fill' && l.type !== 'adjust') { Object.assign(l, FX[k][1]); commit(); refresh(); } styles(l, k); }]), true)), { title: 'Add a layer style', className: 'ib' }), ib('half', 'New fill or adjustment layer', (e) => popup(e.currentTarget, fills(), true)), ib('plus', 'New layer', newLayer), ib('copy', 'Duplicate layer', () => duplicate()), ib('bin', 'Delete layer', remove));
const fills = () => [...BACK.map((k) => [FILLS[k][0] + '…', '', () => { const l = ready(fill(k, k === 'solid' ? { c: ink.fg } : {})), s = one(); if (s) layers.splice(layers.indexOf(s) + 1, 0, l); else under(l); commit(); dock = 'props'; select(l.id); }]), 0, ['Adjustment…', '', adjustLayer], 0, ...['vignette', 'fade', 'glow', 'speed', 'grain'].map((k) => [FILLS[k][0] + '…', '', () => lightLayer(k)])];

/* ---------- menus ---------- */
const flipGuides = () => { guides = !guides; redraw(); }, theme = () => { const l = document.documentElement.dataset.theme !== 'light'; document.documentElement.dataset.theme = l ? 'light' : 'dark'; try { localStorage.setItem('thumb-theme', l ? 'light' : 'dark'); } catch (_) {} options(); panel(); };
const selectAll = () => { area = null; select(layers.filter((l) => !l.lock).map((l) => l.id)); }, deselect = () => { area = null; select([]); };
const MENUS = {
  File: () => [['New', '', () => { layers = blank(); sel = new Set(); area = null; commit(); refresh(); fit(); }], ['Open…', 'Ctrl+O', () => $('pickp').click()], ['Place Image…', 'Ctrl+Shift+P', () => choose()], 0, ['Save', 'Ctrl+S', keepProject], ['Export As…', 'Ctrl+E', saveSheet]],
  Edit: () => [['Undo', 'Ctrl+Z', undo, past.length], ['Redo', 'Ctrl+Shift+Z', redo, next.length], 0, ['Duplicate', 'Ctrl+J', () => duplicate(), sel.size], ['Delete', 'Del', remove, sel.size]],
  Image: () => [['Adjustments…', 'Ctrl+U', adjust], ['Invert', 'Ctrl+I', () => toggleAdj('inv', true)], ['Desaturate', 'Ctrl+Shift+U', () => toggleAdj('sa', -100)], 0, ['Remove Background', '', () => cutOut(one()), cap(one())], ['Fill Canvas', '', fillCanvas, cap(one())]],
  Layer: () => [['New Layer', 'Ctrl+Shift+N', newLayer], ['New Adjustment Layer', '', adjustLayer], 0, ['Layer Style…', '', () => styles(), one()], ['Clear Mask', '', () => { delete one().mask; commit(); refresh(); }, one()?.mask], 0, ['Bring Forward', 'Ctrl+]', () => shift(1), sel.size], ['Send Backward', 'Ctrl+[', () => shift(-1), sel.size], 0, ['Flip Horizontal', '', () => flip('fx'), sel.size], ['Flip Vertical', '', () => flip('fy'), sel.size]],
  Select: () => [['All Layers', 'Ctrl+A', selectAll], ['Deselect', 'Ctrl+D', deselect], ['Inverse', 'Ctrl+Shift+I', invert, area], 0, ['Delete Inside', 'Del', () => maskArea(false), area], ['Keep Inside', '', () => maskArea(true), area]],
  Filter: () => [['Blur…', '', () => { adjust(); }], ['Clarity…', '', adjust], 0, ...['vignette', 'fade', 'glow', 'speed', 'grain'].map((k) => [FILLS[k][0] + '…', '', () => lightLayer(k)])],
  View: () => [['Zoom In', 'Ctrl++', () => zoomTo(zoom * 1.25)], ['Zoom Out', 'Ctrl+-', () => zoomTo(zoom / 1.25)], ['Fit on Screen', 'Ctrl+0', fit], ['100%', 'Ctrl+1', () => zoomTo(1)], 0, [guides ? 'Hide Guides' : 'Show Guides', 'Ctrl+;', flipGuides], ['YouTube Preview…', '', preview], 0, ['Light Interface', '', theme]],
};
let menu = null; const closeMenu = () => { const m = menu; menu = null; m?.el.remove(); m?.from.setAttribute('aria-expanded', false); m?.gone?.(); };
const place1 = (box, from, up) => { const r = from.getBoundingClientRect(); box.style.left = Math.max(8, Math.min(r.left, innerWidth - box.offsetWidth - 8)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - box.offsetHeight - 8, up ? r.top - box.offsetHeight - 4 : r.bottom + 2)) + 'px'; };
function popup(from, items, up) {
  const same = menu?.from === from; closeMenu(); if (same) return; const box = el('div', { className: 'menu' }); box.setAttribute('role', 'menu');
  for (const m of items) { if (!m) { box.append(el('hr')); continue; } const b = el('button', { disabled: m.length > 3 && !m[3], onclick: () => { closeMenu(); m[2](); } }, el('span', { textContent: m[0] }), el('kbd', { textContent: m[1] })); b.setAttribute('role', 'menuitem'); box.append(b); }
  document.body.append(box); place1(box, from, up); from.setAttribute('aria-expanded', true); menu = { el: box, from };
  box.onkeydown = (e) => { const bs = [...box.querySelectorAll('button:enabled')], i = bs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); bs[(i + d + bs.length) % bs.length].focus(); } }; return box;
}
for (const n in MENUS) { const b = tb(n, () => popup(b, MENUS[n]())); b.onpointerenter = () => { if (menu && $('menus').contains(menu.from) && menu.from !== b) popup(b, MENUS[n]()); }; b.setAttribute('aria-haspopup', 'menu'); $('menus').append(b); }
addEventListener('pointerdown', (e) => { if (menu && !menu.el.contains(e.target) && !menu.from.contains(e.target)) closeMenu(); }, true);
$('export').onclick = saveSheet; $('zoomed').onclick = fit; $('place').onclick = () => choose(); $('stock').onclick = () => { dock = 'library'; panel(); };

/* ---------- keys, as in Photoshop ---------- */
const typing = (e) => e.target.matches('textarea,select,input:not([type=range],[type=checkbox])');
let nudge; addEventListener('keydown', (e) => {
  if (sheet.open) return; const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey, sh = e.shiftKey;
  if (cmd && k === 'backspace' && !typing(e)) { e.preventDefault(); return fillAt(undefined, undefined, ink.bg); }
  if (cmd) {
    const all = { s: keepProject, e: saveSheet, o: () => $('pickp').click() }, rest = { z: sh ? redo : undo, y: redo, j: () => duplicate(), d: deselect, a: selectAll, i: () => (sh ? area && invert() : toggleAdj('inv', true)), u: () => (sh ? toggleAdj('sa', -100) : adjust()), l: adjust, 0: fit, 1: () => zoomTo(1), '=': () => zoomTo(zoom * 1.25), '+': () => zoomTo(zoom * 1.25), '-': () => zoomTo(zoom / 1.25), ']': () => shift(1), '[': () => shift(-1), ';': flipGuides };
    if (sh && k === 'p') rest.p = () => choose(); if (sh && k === 'n') rest.n = newLayer; const f = all[k] || (!typing(e) && rest[k]); if (f) { e.preventDefault(); if (dye) dye.end(true); closePoly(false); if (typing1) endText(); f(); } return;
  }
  if (k === 'backspace' && !typing(e) && (e.altKey)) { e.preventDefault(); return fillAt(); }
  if (bends && !typing(e) && ['enter', 'escape', 'backspace'].includes(k)) { e.preventDefault(); if (k === 'backspace' && bends.p.length > 1) { bends.p.pop(); area = [...bends.p]; return marks(); } return closePoly(k === 'enter'); } if (k === 'escape' && !$('brushes').hidden) return closeBrushes(); if (k === 'escape' && menu) return closeMenu(); if (typing(e)) return; if (k === ' ' && !e.target.matches('button,input')) { space = true; view.style.cursor = 'grab'; return e.preventDefault(); }
  const go = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (go && !e.target.matches('input') && sel.size && !menu) { e.preventDefault(); const n = sh ? 10 : 1; chosen().filter((l) => !l.lock).forEach((l) => { l.x += go[0] * n; l.y += go[1] * n; }); redraw(); sync(); clearTimeout(nudge); nudge = setTimeout(commit, 350); return; }
  const paint = tool === 'brush' || tool === 'eraser', more = [']', '}'].includes(k); if (paint && '[]{}'.includes(k)) { const b = tipOf(); if (sh) b.h = Math.max(0, Math.min(100, b.h + (more ? 25 : -25))); else b.s = Math.max(1, Math.min(600, Math.round(b.s * (more ? 1.2 : .83) + (more ? 1 : -1)))); options(); return marks(); } if (/^\d$/.test(k) && sel.size) { setOp(k === '0' ? 100 : +k * 10); commit(); return; }
  const f = { delete: () => (area ? maskArea(false) : remove()), backspace: () => (area ? maskArea(false) : remove()), escape: () => { if (!$('style').hidden) return ($('style').hidden = true); deselect(); }, enter: () => one()?.type === 'text' && editText(), x: () => { [ink.fg, ink.bg] = [ink.bg, ink.fg]; inks(); options(); }, d: () => { Object.assign(ink, { fg: '#111111', bg: '#ffffff' }); inks(); options(); } }[k]; if (f) { if (k === 'enter' && e.target.matches('button')) return; e.preventDefault(); return f(); }
  const t = Object.keys(TOOLS).find((q) => TOOLS[q].k.toLowerCase() === k); if (t) { e.preventDefault(); const g = groupOf(t), i = g.indexOf(g.includes(tool) ? tool : g.now); setTool(sh ? g[(i + 1) % g.length] : TOOLS[g.now].k.toLowerCase() === k ? g.now : t); } // Shift and the key steps through the group
});
addEventListener('keyup', (e) => { if (e.key === ' ') { space = false; cursors(); } });
lightTool();
/* ---------- numbers: drag sideways on the number or its name, or click and type ---------- */
let pull = null;
addEventListener('pointerdown', (e) => {
  if (e.button || !e.target.closest) return; const own = e.target.matches('input[type=number]'), box = !own && !e.target.closest('input,button,select,textarea,canvas') && e.target.closest('.num,.cell,.f,#mix label'), i = own ? e.target : box && box.querySelector('input[type=number]');
  if (!i || i.disabled || (own && document.activeElement === i)) return; const lo = i.min === '' ? -Infinity : +i.min, hi = i.max === '' ? Infinity : +i.max, span = hi - lo; pull = { i, x: e.clientX, v: +i.value || 0, lo, hi, k: Number.isFinite(span) ? Math.max(.25, Math.min(2, span / 300)) : 1, go: false };
}, true);
addEventListener('mousedown', (e) => { if (pull) e.preventDefault(); }, true);
addEventListener('pointermove', (e) => {
  if (!pull) return; const q = pull, d = e.clientX - q.x; if (!q.go) { if (Math.abs(d) < 3) return; q.go = true; q.x = e.clientX; document.body.classList.add('pulling'); return; }
  const v = Math.round(Math.max(q.lo, Math.min(q.hi, q.v + d * q.k * (e.shiftKey ? 10 : e.altKey ? .1 : 1)))); if (+q.i.value === v) return; q.i.value = v; q.i.dispatchEvent(new Event('input')); sync();
}, true);
const letGo = (e) => { const q = pull; if (!q) return; pull = null; document.body.classList.remove('pulling'); if (q.go) { q.i.dispatchEvent(new Event('change')); addEventListener('click', (c1) => { c1.preventDefault(); c1.stopPropagation(); }, { capture: true, once: true }); setTimeout(() => dispatchEvent(new Event('click')), 0); } else if (e.type === 'pointerup') { q.i.focus({ preventScroll: true }); q.i.select(); } };
addEventListener('pointerup', letGo, true); addEventListener('pointercancel', letGo, true);
addEventListener('keydown', (e) => { // Enter keeps the number, Shift and the arrows step by ten
  const i = e.target; if (!i.matches?.('input[type=number]')) return; if (e.key === 'Enter' && !dye) { e.preventDefault(); i.blur(); (typing1 ? words : view).focus({ preventScroll: true }); options(); } if (e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); i.value = Math.max(i.min === '' ? -Infinity : +i.min, Math.min(i.max === '' ? Infinity : +i.max, +i.value + (e.key === 'ArrowUp' ? 10 : -10))); i.dispatchEvent(new Event('input')); i.dispatchEvent(new Event('change')); }
});
start();
