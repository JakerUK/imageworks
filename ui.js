// The interface: menu bar, toolbar, options bar and panels.
const ICONS = {
  move: 'M12 3v18M3 12h18M9.500 5.500 12 3l2.500 2.500M9.500 18.500 12 21l2.500-2.500M5.500 9.500 3 12l2.500 2.500M18.500 9.500 21 12l-2.500 2.500', marquee: 'M4 8V4h4M11 4h2M16 4h4v4M20 11v2M20 16v4h-4M13 20h-2M8 20H4v-4M4 13v-2', lasso: 'M7 15.500C4.500 14.500 3 12.800 3 10.500 3 7 7 4.500 12 4.500s9 2.500 9 6-4 6-9 6c-1 0-2-.1-3-.3M7 15.500a2 2 0 1 0 1.500 2.500c.3 1.500-.5 2.500-1.500 3',
  crop: 'M7 2v15h15M2 7h15v15', picker: 'm13 7 4 4M11.500 8.500 4.500 15.500 4 20l4.500-.5 7-7M14 6l1.800-1.800a2.500 2.500 0 0 1 4 0 2.500 2.500 0 0 1 0 4L18 10z', brush: 'M20.500 3.500 10.500 13M9 13.500c-2.500 0-3.500 1.700-3.500 3.500 0 1.200-.8 2.200-2 2.500 4 1.500 8.500.5 8.500-3.500 0-1.500-1.300-2.500-3-2.500', eraser: 'm9 19.500-5-5L14.500 4l6 6L11 19.500zM9 19.500h11M9.500 9l6 6',
  gradient: 'M4 5h16v14H4zM8 5v14M11.500 5v14M14 8v.01M14 12v.01M14 16v.01M17 10v.01M17 14v.01', text: 'M5 7V4.500h14V7M12 4.500v15M9 19.500h6', arrow: 'M4 20 20 4M10 4h10v10', shape: 'M4 4h11v11H4zM15 9.500a5.500 5.500 0 1 1-5.500 5.500', hand: 'M7 12V6.500a1.500 1.500 0 0 1 3 0V11M10 10.500v-6a1.500 1.500 0 0 1 3 0V11M13 11V5.500a1.500 1.500 0 0 1 3 0V12M16 12V8a1.500 1.500 0 0 1 3 0v6.500c0 4-2.500 6.500-6 6.500-3 0-4.500-1-6-3.500L4.200 14a1.500 1.500 0 0 1 2.500-1.600L8 14', zoom: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.300 15.300 21 21M10.500 7.500v6M7.500 10.500h6',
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
const TOOLS = {
  move: { n: 'Move Tool', k: 'V' },
  marquee: { n: 'Rectangular Marquee Tool', k: 'M', down: (x, y) => { area = null; return { move: (u, v) => { area = [[x, y], [u, y], [u, v], [x, v]]; }, done() {} }; } },
  lasso: { n: 'Lasso Tool', k: 'L', down: (x, y) => { area = null; const p = [[x, y]]; return { move: (u, v) => { p.push([u, v]); if (p.length > 3) area = p; }, done() {} }; } },
  crop: { n: 'Crop Tool', k: 'C' },
  picker: { n: 'Eyedropper Tool', k: 'I', down: (x, y) => { const pick = (u, v) => { const d = c.getContext('2d').getImageData(Math.round(u * scale), Math.round(v * scale), 1, 1).data; if (d[3]) { ink.fg = '#' + [...d].slice(0, 3).map((q) => q.toString(16).padStart(2, '0')).join(''); inks(); options(); } }; pick(x, y); return { move: pick, done() {} }; } },
  brush: { n: 'Brush Tool', k: 'B', gap: 1, down: (x, y) => { startStroke(x, y); return null; } },
  eraser: { n: 'Eraser Tool', k: 'E', down: (x, y) => { startStroke(x, y); return null; } },
  gradient: { n: 'Gradient Tool', k: 'G', down: (x, y) => { let l = one(); if (l?.kind !== 'linear') l = null; return { move(u, v) { if (Math.hypot(u - x, v - y) * zoom < 4) return; if (!l) { l = ready(fill('linear', { c: ink.fg, c2: ink.bg, name: 'Gradient Fill' })); under(l); sel = new Set([l.id]); } l.ang = Math.round((Math.atan2(v - y, u - x) * 180 / Math.PI + 360) % 360); }, done() { commit(); } }; } },
  text: { n: 'Horizontal Type Tool', k: 'T', gap: 1, down: (x, y, e) => { if (e.target.dataset.h) return; const l = hit(x, y); if (l?.type === 'text') { select(l.id); return { move() {}, done() { setTimeout(editText); } }; } return { move() {}, done() { setTimeout(() => addText({ x, y })); } }; } },
  arrow: { n: 'Arrow Tool', k: 'A', down: (x, y, e) => dragOut(arrowKind, x, y, e) },
  shape: { n: 'Shape Tool', k: 'U', down: (x, y, e) => dragOut(shapeKind, x, y, e) },
  hand: { n: 'Hand Tool', k: 'H', gap: 1 },
  zoom: { n: 'Zoom Tool', k: 'Z', down: (x, y, e) => { const b = view.getBoundingClientRect(); zoomTo(zoom * (e.altKey ? .75 : 1.35), e.clientX - b.left, e.clientY - b.top); return null; } },
};
const under = (l) => { const n = layers.findIndex((q) => q.type !== 'fill' || !['solid', 'linear', 'radial'].includes(q.kind)); layers.splice(n < 0 ? layers.length : n, 0, l); };
const cursors = () => (view.style.cursor = { move: '', hand: 'grab', zoom: 'zoom-in', text: 'text', brush: 'none', eraser: 'none' }[tool] ?? 'crosshair');
function setTool(t) { tool = t; document.querySelectorAll('#tools [data-t]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.t === t)); cursors(); options(); redraw(); }
for (const [t, o] of Object.entries(TOOLS)) { const b = ib(t, `${o.n} (${o.k})`, () => setTool(t), false); b.dataset.t = t; if (o.gap) b.classList.add('gap'); $('tools').append(b); }
const inkBox = el('div', { id: 'ink' }), wells = ['bg', 'fg'].map((k) => { const i = el('input', { type: 'color', className: k, title: k === 'fg' ? 'Foreground colour' : 'Background colour' }); i.setAttribute('aria-label', i.title); i.oninput = () => { ink[k] = i.value; options(); }; return i; });
inkBox.append(...wells, ib('swap', 'Switch colours (X)', () => { [ink.fg, ink.bg] = [ink.bg, ink.fg]; inks(); options(); }), el('button', { className: 'reset', title: 'Default colours (D)', onclick: () => { Object.assign(ink, { fg: '#111111', bg: '#ffffff' }); inks(); options(); } })); $('tools').append(inkBox);
const inks = () => { wells[0].value = ink.bg; wells[1].value = ink.fg; }; inks();

async function addText(o) {
  const l = ready(text(o.text || '', 0, 0, 160, { c: ink.fg, name: o.text || 'Text', ...o })); l.x = (o.x ?? W / 2) + (o.x ? l.w / 2 : 0); l.y = o.y ?? H / 2; layers.push(l); select(l.id); await needFonts(); if (o.text) return commit(); editText(true);
}
// typing happens in a hidden box; the picture itself shows the words and the caret
const words = $('words'); let fresh = null;
function editText(isNew) { const l = one(); if (l?.type !== 'text') return; fresh = isNew ? l.id : null; words.value = l.text; words.focus({ preventScroll: true }); if (!isNew) words.select(); redraw(); }
words.oninput = () => { const l = one(); if (l?.type !== 'text') return; l.text = words.value; l.name = words.value.replace(/[*\n]/g, ' ').trim().slice(0, 30) || 'Text'; fitText(l); redraw(); const t = $('copytext'); if (t) t.value = l.text; };
words.onblur = () => { const l = one(); if (l?.type === 'text' && !l.text.trim()) { layers = layers.filter((q) => q !== l); sel = new Set(); if (l.id !== fresh) commit(); refresh(); } else if (l) commit(); redraw(); };
words.onkeyup = words.onselect = () => redraw(); words.onkeydown = (e) => { if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { words.blur(); view.focus(); setTool('move'); } };

/* ---------- options bar ---------- */
const thumb = (l, w, h) => { const cv = canvas(w * 2, h * 2), g = cv.getContext('2d'), k = Math.min(cv.width * .8 / l.w, cv.height * .8 / l.h), s = sprite({ ...l, id: 'x' }, k); g.drawImage(s.c, (cv.width - s.c.width) / 2, (cv.height - s.c.height) / 2); return cv; };
const small = (n, o, k, max, min = 1, done = commit) => { const i = el('input', { type: 'number', value: Math.round(o[k] ?? 0), min, max }); i.setAttribute('aria-label', n); i.oninput = () => { if (i.value !== '') { o[k] = Math.max(min, Math.min(max, +i.value)); redraw(); } }; i.onchange = done; return el('label', { className: 'num' }, n, i); };
const well = (n, get, set) => { const i = el('input', { type: 'color', value: get(), title: n }); i.setAttribute('aria-label', n); i.oninput = () => { set(i.value); redraw(); }; i.onchange = () => commit(); return i; };
const kinds = (list, now1, set) => list.map((k) => { const b = el('button', { className: 'ib', title: SHAPES[k][0], onclick: () => { set(k); options(); } }); b.append(thumb(shape(k, 0, 0, { c: '#e8e8ea', sw: SHAPES[k][4] === 'line' ? 34 : 0 }), 24, 20)); b.setAttribute('aria-label', SHAPES[k][0]); b.setAttribute('aria-pressed', k === now1); return b; });
const rule = () => el('i');
function options() {
  const o = $('options'), l = one(); if (o.contains(document.activeElement)) return; o.replaceChildren(el('span', { className: 'cur', innerHTML: icon(tool) }), rule());
  if (tool === 'brush') return o.append(small('Size', brush, 's', 300, 1, () => {}), well('Colour', () => ink.fg, (v) => { ink.fg = v; inks(); }));
  if (tool === 'eraser') return o.append(small('Size', brush, 'e', 600, 1, () => {}), small('Softness', brush, 'soft', 95, 0, () => {}), rule(), tb('Erase', () => { brush.back = false; options(); }, !brush.back), tb('Restore', () => { brush.back = true; options(); }, brush.back));
  if (tool === 'marquee' || tool === 'lasso') return o.append(tb('Delete Inside', () => maskArea(false)), tb('Keep Inside', () => maskArea(true)), tb('Deselect', () => { area = null; redraw(); }));
  if (tool === 'zoom' || tool === 'hand') return o.append(tb('100%', () => zoomTo(1)), tb('Fit Screen', fit));
  if (tool === 'gradient') return o.append(well('From', () => ink.fg, (v) => { ink.fg = v; inks(); }), well('To', () => ink.bg, (v) => { ink.bg = v; inks(); }));
  if (tool === 'picker') return o.append(el('span', { className: 'chip', style: `background:${ink.fg}` }), el('span', { textContent: ink.fg.toUpperCase() }));
  if (tool === 'crop') return o.append(tb('Reset Crop', () => { if (!cap(l)) return; const a = cap(l), k = l.w / l.src[2]; l.src = [0, 0, a.w, a.h]; l.w = a.w * k; l.h = a.h * k; commit(); refresh(); }), tb('Fill Canvas', () => fillCanvas()));
  if (tool === 'arrow') o.append(...kinds(Object.keys(ENDS), arrowKind, (k) => (arrowKind = k)), rule()); if (tool === 'shape') o.append(...kinds(['rect', 'ellipse', 'triangle', 'tick', 'cross', 'ring', 'underline'], shapeKind, (k) => (shapeKind = k)), rule());
  if (l?.type === 'text') return o.append(fontList(l), small('Size', { get v() { return l.size; }, set v(x) { l.size = x; fitText(l); } }, 'v', 900, 8), well('Colour', () => l.c, (v) => (l.c = v)), rule(), ...['left', 'center', 'right'].map((a) => ib(a, { left: 'Align left', center: 'Align centre', right: 'Align right' }[a], () => { l.align = a; commit(); refresh(); }, l.align === a)));
  if (tool === 'text') return o.append(el('span', { textContent: 'Click on the canvas to type' }));
  if (l?.type === 'shape') return o.append(well('Fill', () => l.c, (v) => (l.c = v)), ...(SHAPES[l.kind][4] === 'line' ? [small('Thickness', l, 'sw', 120)] : [])); if (tool === 'arrow' || tool === 'shape') return o.append(well('Fill', () => ink.fg, (v) => { ink.fg = v; inks(); }));
  o.append(...aligns()); o.querySelectorAll('.ib').forEach((b) => (b.disabled = !sel.size));
}
const aligns = () => [['al', 'Align left edges', (l, q) => (l.x -= q[0])], ['ac', 'Align horizontal centres', (l) => (l.x = W / 2)], ['ar', 'Align right edges', (l, q) => (l.x += W - q[2])], ['at', 'Align top edges', (l, q) => (l.y -= q[1])], ['am', 'Align vertical centres', (l) => (l.y = H / 2)], ['ab', 'Align bottom edges', (l, q) => (l.y += H - q[3])]].map(([i, n, f]) => ib(i, n, () => { chosen().filter((l) => !l.lock).forEach((l) => f(l, bounds(l))); commit(); refresh(); })).concat(rule(), ib('fliph', 'Flip horizontal', () => flip('fx')), ib('flipv', 'Flip vertical', () => flip('fy')));
const flip = (k) => { chosen().forEach((l) => (l[k] = !l[k])); commit(); redraw(); };
function fontList(l) { const s = el('select', { className: 'font', onchange: () => { if (s.value === '+') { s.value = l.font; return $('pickf').click(); } l.font = s.value; needFonts().then(() => { fitText(l); commit(); refresh(); }); } }); s.setAttribute('aria-label', 'Font'); for (const [k, [n]] of Object.entries(FONTS)) s.append(el('option', { value: k, textContent: n === 'Geist Bold' ? 'Geist' : n, selected: k === l.font })); s.append(el('option', { value: '+', textContent: 'Load font…' })); return s; }
$('pickf').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = f.name.replace(/\.\w+$/, '').replace(/["\\]/g, ''); await useFont(n, f); const l = one(); if (l?.type === 'text') { l.font = 'own:' + n; fitText(l); commit(); } refresh(); } catch (_) { say('Could not read that font'); } };
async function useFont(n, blob) { const face = new FontFace(n, await blob.arrayBuffer()); await face.load(); document.fonts.add(face); FONTS['own:' + n] = [n, 400]; loaded.add('own:' + n); assets.set('own:' + n, { blob, font: n }); store('put', 'own:' + n, blob); }
function fillCanvas() { const l = one(); if (!cap(l)) return; Object.assign(l, { x: W / 2, y: H / 2, w: W, h: H, rot: 0 }); cover(l); commit(); refresh(); }

/* ---------- the small bar under a selection ---------- */
function bar() {
  const b = $('bar'), l = one(); b.hidden = !l || !!drag || tool !== 'move' || l.lock || l.hide || l.type === 'adjust' || l.type === 'fill' || document.activeElement === words; if (b.hidden) return; const key = l.id + l.mask + l.type;
  if (b.dataset.k !== key) { b.dataset.k = key; b.replaceChildren(...(l.type === 'image' ? [tb('Remove Background', () => cutOut(l)), tb('Replace', () => choose(l))] : l.type === 'text' ? [tb('Edit Text', () => editText())] : []), ...(l.mask ? [tb('Clear Mask', () => { delete l.mask; commit(); refresh(); })] : []), tb('Layer Style', () => styles(l)), ib('copy', 'Duplicate (Ctrl+J)', () => duplicate()), ib('bin', 'Delete (Del)', remove)); }
  const q = bounds(l), r = view.getBoundingClientRect(), w = b.offsetWidth; b.style.left = Math.max(8, Math.min(r.width - w - 8, px + (q[0] + q[2]) / 2 * zoom - w / 2)) + 'px'; b.style.top = Math.max(8, Math.min(r.height - 48, py + q[3] * zoom + 14)) + 'px';
}

/* ---------- settings built from short descriptions ---------- */
const S = (k, n, max = 100, min = 0) => ({ k, n, max, min }), C = (k, n) => ({ k, n, t: 'colour' }), T = (k, n) => ({ k, n, t: 'check' });
const ADJ = [S('br', 'Brightness', 100, -100), S('co', 'Contrast', 100, -100), S('hu', 'Hue', 180, -180), S('sa', 'Saturation', 100, -100), S('te', 'Temperature', 100, -100), S('cl', 'Clarity'), S('bl', 'Blur', 60), T('inv', 'Invert')];
const FX = { ol: ['Stroke', { ol: 12, olc: '#ffffff' }, [S('ol', 'Size', 80), C('olc', 'Colour')]], ov: ['Colour Overlay', { ov: 100, ovc: '#ff3b3b' }, [S('ov', 'Opacity'), C('ovc', 'Colour')]], gl: ['Outer Glow', { gl: 45, gls: 80, glc: '#ffffff' }, [S('gls', 'Opacity'), S('gl', 'Size', 150), C('glc', 'Colour')]], sh: ['Drop Shadow', { sh: 60, shb: 30, shd: 14, sha: 90, shc: '#000000' }, [S('sh', 'Opacity'), S('sha', 'Angle', 360), S('shd', 'Distance', 150), S('shb', 'Size', 150), C('shc', 'Colour')]] };
const FILLOPTS = { solid: [C('c', 'Colour')], linear: [C('c', 'From'), C('c2', 'To'), S('ang', 'Angle', 360)], radial: [C('c', 'Centre'), C('c2', 'Edge'), S('sz', 'Scale')], fade: [C('c', 'Colour'), S('amt', 'Opacity'), S('sz', 'Reach'), S('ang', 'Angle', 360)], vignette: [C('c', 'Colour'), S('amt', 'Amount'), S('sz', 'Midpoint')], glow: [C('c', 'Colour'), S('amt', 'Amount')], grain: [S('amt', 'Amount'), S('sz', 'Size')] };
function field(f, o, live, done = () => {}) {
  const row = el('label', { className: 'f' }), name = el('span', { textContent: f.n }), v = () => o[f.k] ?? 0; row.dataset.k = f.k;
  if (f.t === 'colour') {
    const box = el('div', { className: 'f w' }), pick = el('input', { type: 'color', value: v() || '#ffffff' }); pick.setAttribute('aria-label', f.n); box.dataset.k = f.k; const set = (x) => { pick.value = o[f.k] = x; live(); }; pick.oninput = () => set(pick.value); pick.onchange = () => done();
    const sw = el('div', { className: 'sw' }, pick); for (const q of COLOURS) { const b = el('button', { type: 'button', title: q, onclick: () => { set(q); done(); } }); b.style.background = q; b.setAttribute('aria-label', `${f.n} ${q}`); sw.append(b); } box.append(name, sw); box.sync = () => (pick.value = v() || '#ffffff'); return box;
  }
  if (f.t === 'check') { row.classList.add('w'); const i = el('input', { type: 'checkbox', checked: !!v() }); i.onchange = () => { o[f.k] = i.checked; live(); done(true); }; row.append(name, i); row.sync = () => (i.checked = !!v()); return row; }
  const step = f.step || 1, r = el('input', { type: 'range', min: f.min || 0, max: f.max, step }), n = el('input', { type: 'number', step }), tidy = (x) => Math.round(x / step) * step; n.setAttribute('aria-label', f.n); r.setAttribute('aria-label', f.n);
  const show = () => { r.value = v(); n.value = +tidy(v()).toFixed(2); }, set = (x) => { if (Number.isFinite(x)) { o[f.k] = x; live(); } }; show(); r.oninput = () => { set(+r.value); n.value = r.value; }; n.oninput = () => { if (n.value !== '') { set(+n.value); r.value = n.value; } }; r.onchange = n.onchange = () => done(); if (!(f.min < 0)) n.min = f.min || 0;
  r.ondblclick = () => { if (f.min < 0) { set(0); show(); done(); } }; row.append(name, r, n); row.sync = show; return row;
}
const sync = () => document.querySelectorAll('#panel [data-k]').forEach((r) => document.activeElement?.closest?.('[data-k]') !== r && r.sync?.());

/* ---------- upper panel: Properties, Adjustments, Library, History ---------- */
let dock = 'props', shelf = 'Photos';
const TABS = { props: 'Properties', adjust: 'Adjustments', library: 'Library', history: 'History' };
for (const [k, n] of Object.entries(TABS)) { const b = tb(n, () => { dock = k; panel(); }); b.dataset.d = k; b.setAttribute('role', 'tab'); $('tabs').append(b); }
const props = () => { if (dock === 'props' || dock === 'adjust') panel(); };
const group = (n, ...kids) => el('section', {}, el('h3', { textContent: n }), ...kids);
const cell = (n, get, set) => { const i = el('input', { type: 'number', value: Math.round(get()) }), r = el('label', { className: 'cell' }, n, i); i.setAttribute('aria-label', n); i.oninput = () => { if (i.value !== '' && isFinite(i.value)) { set(+i.value); redraw(); } }; i.onchange = () => { commit(); sync(); }; r.dataset.k = 'cell' + n; r.sync = () => (i.value = Math.round(get())); return r; };
function panel() {
  const p = $('panel'), l = one(), key = dock + (l?.id || '') + shelf; if (p.contains(document.activeElement) && document.activeElement.id === 'copytext' && p.dataset.for === key) return; const top = p.dataset.for === key ? p.scrollTop : 0; p.dataset.for = key;
  document.querySelectorAll('#tabs button').forEach((b) => b.setAttribute('aria-selected', b.dataset.d === dock)); p.replaceChildren(...PANELS[dock](l)); p.scrollTop = top;
}
const PANELS = {
  props(l) {
    if (sel.size > 1) return [group(`${sel.size} layers`)];
    if (!l) { const b = layers.find((q) => q.kind === 'solid'); return [group('Canvas', el('div', { className: 'cells' }, el('span', { className: 'cell', textContent: 'W 1920 px' }), el('span', { className: 'cell', textContent: 'H 1080 px' })), ...(b ? [field(C('c', 'Background'), b, redraw, commit)] : []))]; }
    const live = () => { if (l.type === 'text') fitText(l); redraw(); }, done = (again) => { commit(); options(); if (again) panel(); }, f = (...q) => q.map((x) => field(x, l, live, done)), box = [];
    if (l.type !== 'fill' && l.type !== 'adjust') { const size = (k, o) => (x) => { x = Math.max(4, x); const z = x / l[k]; if (l.type === 'text') { l.size *= z; fitText(l); } else { if (l.type === 'image') l[o] *= z; l[k] = x; } }; box.push(group('Transform', el('div', { className: 'cells' }, cell('W', () => l.w, size('w', 'h')), cell('H', () => l.h, size('h', 'w')), cell('X', () => l.x - l.w / 2, (x) => (l.x = x + l.w / 2)), cell('Y', () => l.y - l.h / 2, (y) => (l.y = y + l.h / 2)), cell('°', () => l.rot || 0, (a) => (l.rot = a)), el('span', { className: 'pair' }, ib('fliph', 'Flip horizontal', () => flip('fx')), ib('flipv', 'Flip vertical', () => flip('fy')))))); }
    if (l.type === 'text') {
      const t = el('textarea', { id: 'copytext', value: l.text, rows: 2, spellcheck: false }); t.setAttribute('aria-label', 'Text'); t.oninput = () => { l.text = t.value; l.name = t.value.replace(/[*\n]/g, ' ').trim().slice(0, 30) || 'Text'; live(); }; t.onchange = () => done();
      const two = tb('Second colour', () => { const [a, b] = [t.selectionStart, t.selectionEnd], s = t.value.slice(a, b); if (!s.trim()) return say('Select words in the box first'); l.text = t.value.slice(0, a) + (s.includes('*') ? s.replaceAll('*', '') : `*${s}*`) + t.value.slice(b); t.value = l.text; live(); done(); }); two.onpointerdown = (e) => e.preventDefault(); two.title = 'Colours the selected words';
      box.push(group('Character', t, two, fontList(l), ...f(S('size', 'Size', 700, 10), { ...S('lh', 'Leading', 2, .6), step: .01 }, S('ls', 'Tracking', 60, -20), C('c', 'Colour'), C('hic', 'Second'), T('caps', 'All caps'), T('fade', 'Gradient'), ...(l.fade ? [C('c2', 'To')] : []), T('box', 'Background'), ...(l.box ? [C('boxc', 'Colour')] : []))));
    }
    if (l.type === 'image') box.push(group('Quick Actions', el('div', { className: 'btns' }, tb('Remove Background', () => cutOut(l)), tb('Fill Canvas', fillCanvas))), group('Corners', ...f(S('rad', 'Radius', 300))));
    if (l.type === 'shape') { const k = SHAPES[l.kind][4]; box.push(group('Appearance', ...f(C('c', 'Fill'), ...(k === 'fill2' ? [C('c2', 'Mark')] : []), ...(k === 'line' ? [S('sw', 'Thickness', 90, 2)] : []), ...(k === 'line' && ENDS[l.kind] ? [T('solid', 'Solid head')] : []), ...(k === 'fill' || k === 'box' ? [T('grad', 'Gradient'), ...(l.grad ? [C('gradc', 'To')] : [])] : []), ...(k === 'box' ? [S('rad', 'Radius', 300)] : [])))); }
    if (l.type === 'fill') box.push(group(FILLS[l.kind][0], ...f(...(FILLOPTS[l.kind] || [])))); if (l.type === 'adjust') box.push(group('Adjustment', ...f(...ADJ))); return box;
  },
  adjust(l) {
    const own = l?.type === 'image' || l?.type === 'adjust'; return own ? [group(l.name, ...ADJ.map((x) => field(x, l, redraw, commit)), tb('Reset', () => { for (const x of ADJ) delete l[x.k]; commit(); refresh(); }))] : [group('Adjustments', tb('New Adjustment Layer', adjustLayer))];
  },
  library() {
    const s = el('select', { onchange: () => { shelf = s.value; panel(); } }); s.setAttribute('aria-label', 'Library section'); for (const n of ['Photos', 'Textures', 'Shapes', 'Light']) s.append(el('option', { textContent: n, selected: n === shelf })); const grid = el('div', { className: 'grid' }), put1 = (n, node, go) => { const b = el('button', { title: n, onclick: go }, node); b.setAttribute('aria-label', n); grid.append(b); };
    if (shelf === 'Shapes') { grid.classList.add('sq'); for (const k in SHAPES) put1(SHAPES[k][0], thumb(shape(k, 0, 0, SHAPES[k][5] ? {} : { c: '#e8e8ea' }), 60, 44), () => add(shape(k, W / 2, H / 2, SHAPES[k][5] ? {} : { c: ink.fg }))); }
    else if (shelf === 'Light') for (const k of ['vignette', 'fade', 'glow', 'grain']) put1(FILLS[k][0], (() => { const cv = canvas(240, 135); compose(cv, [fill('solid', { c: '#8e8e93', id: 'x' }), fill(k, { id: 'y' })], 240 / W); return cv; })(), () => light(k));
    else for (const q of STOCK.filter((x) => (x.group === 'Textures') === (shelf === 'Textures'))) put1(q.name, el('img', { src: `stock/${q.file}-s.webp`, alt: '', loading: 'lazy', width: 160, height: 90 }), async () => { const r = await fetch(`stock/${q.file}.webp`), id = await addAsset(await r.blob()), n = { type: 'image', name: q.name, asset: id, x: W / 2, y: H / 2, w: W, h: H, rad: 0, ol: 0, olc: '#ffffff' }; cover(n); ready(n); const s1 = one(), at1 = s1 ? layers.indexOf(s1) + 1 : 0; if (at1) layers.splice(at1, 0, n); else under(n); commit(); select(n.id); });
    return [s, grid];
  },
  history() { const all = [...past, now, ...[...next].reverse()]; return [el('ol', { className: 'hist' }, ...all.map((_, i) => { const b = tb(names[i] || 'Open', () => { while (past.length > i) undo(); while (past.length < i) redo(); }, i === past.length); if (i > past.length) b.className = 'later'; return el('li', {}, b); }))]; },
};
const light = (k) => { const l = fill(k, k === 'glow' ? { lock: false, w: 1200, h: 1200, c: '#ffffff' } : {}); ready(l); layers.push(l); commit(); dock = 'props'; select(l.id); };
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
{ const i = OP.parentElement.firstElementChild; let s; i.onpointerdown = (e) => { if (!sel.size) return; s = [e.clientX, +OP.value]; i.setPointerCapture(e.pointerId); }; i.onpointermove = (e) => { if (!s) return; OP.value = Math.round(Math.max(0, Math.min(100, s[1] + (e.clientX - s[0]) / 2))); setOp(+OP.value); }; i.onpointerup = () => { s = null; commit(); }; } // drag the word, as in Photoshop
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
const fills = () => [...['solid', 'linear', 'radial'].map((k) => [FILLS[k][0] + '…', '', () => { const l = ready(fill(k, k === 'solid' ? { c: ink.fg } : {})), s = one(); if (s) layers.splice(layers.indexOf(s) + 1, 0, l); else under(l); commit(); dock = 'props'; select(l.id); }]), 0, ['Adjustment…', '', adjustLayer], 0, ...['vignette', 'fade', 'glow', 'grain'].map((k) => [FILLS[k][0] + '…', '', () => light(k)])];

/* ---------- menus ---------- */
const flipGuides = () => { guides = !guides; redraw(); }, theme = () => { const l = document.documentElement.dataset.theme !== 'light'; document.documentElement.dataset.theme = l ? 'light' : 'dark'; try { localStorage.setItem('thumb-theme', l ? 'light' : 'dark'); } catch (_) {} options(); panel(); };
const selectAll = () => { area = null; select(layers.filter((l) => !l.lock).map((l) => l.id)); }, deselect = () => { area = null; select([]); };
const MENUS = {
  File: () => [['New', '', () => { layers = blank(); sel = new Set(); area = null; commit(); refresh(); fit(); }], ['Open…', 'Ctrl+O', () => $('pickp').click()], ['Place Image…', 'Ctrl+Shift+P', () => choose()], 0, ['Save', 'Ctrl+S', keepProject], ['Export As…', 'Ctrl+E', saveSheet]],
  Edit: () => [['Undo', 'Ctrl+Z', undo, past.length], ['Redo', 'Ctrl+Shift+Z', redo, next.length], 0, ['Duplicate', 'Ctrl+J', () => duplicate(), sel.size], ['Delete', 'Del', remove, sel.size]],
  Image: () => [['Adjustments…', 'Ctrl+U', adjust], ['Invert', 'Ctrl+I', () => toggleAdj('inv', true)], ['Desaturate', 'Ctrl+Shift+U', () => toggleAdj('sa', -100)], 0, ['Remove Background', '', () => cutOut(one()), cap(one())], ['Fill Canvas', '', fillCanvas, cap(one())]],
  Layer: () => [['New Layer', 'Ctrl+Shift+N', newLayer], ['New Adjustment Layer', '', adjustLayer], 0, ['Layer Style…', '', () => styles(), one()], ['Clear Mask', '', () => { delete one().mask; commit(); refresh(); }, one()?.mask], 0, ['Bring Forward', 'Ctrl+]', () => shift(1), sel.size], ['Send Backward', 'Ctrl+[', () => shift(-1), sel.size], 0, ['Flip Horizontal', '', () => flip('fx'), sel.size], ['Flip Vertical', '', () => flip('fy'), sel.size]],
  Select: () => [['All Layers', 'Ctrl+A', selectAll], ['Deselect', 'Ctrl+D', deselect], 0, ['Delete Inside', 'Del', () => maskArea(false), area], ['Keep Inside', '', () => maskArea(true), area]],
  Filter: () => [['Blur…', '', () => { adjust(); }], ['Clarity…', '', adjust], 0, ...['vignette', 'fade', 'glow', 'grain'].map((k) => [FILLS[k][0] + '…', '', () => light(k)])],
  View: () => [['Zoom In', 'Ctrl++', () => zoomTo(zoom * 1.25)], ['Zoom Out', 'Ctrl+-', () => zoomTo(zoom / 1.25)], ['Fit on Screen', 'Ctrl+0', fit], ['100%', 'Ctrl+1', () => zoomTo(1)], 0, [guides ? 'Hide Guides' : 'Show Guides', 'Ctrl+;', flipGuides], ['YouTube Preview…', '', preview], 0, ['Light Interface', '', theme]],
};
let menu = null; const closeMenu = () => { menu?.el.remove(); menu?.from.setAttribute('aria-expanded', false); menu = null; };
function popup(from, items, up) {
  const same = menu?.from === from; closeMenu(); if (same) return; const box = el('div', { className: 'menu' }); box.setAttribute('role', 'menu');
  for (const m of items) { if (!m) { box.append(el('hr')); continue; } const b = el('button', { disabled: m.length > 3 && !m[3], onclick: () => { closeMenu(); m[2](); } }, el('span', { textContent: m[0] }), el('kbd', { textContent: m[1] })); b.setAttribute('role', 'menuitem'); box.append(b); }
  document.body.append(box); const r = from.getBoundingClientRect(); box.style.left = Math.min(r.left, innerWidth - box.offsetWidth - 8) + 'px'; box.style.top = (up ? r.top - box.offsetHeight - 4 : r.bottom + 2) + 'px'; from.setAttribute('aria-expanded', true); menu = { el: box, from };
  box.onkeydown = (e) => { const bs = [...box.querySelectorAll('button:enabled')], i = bs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); bs[(i + d + bs.length) % bs.length].focus(); } };
}
for (const n in MENUS) { const b = tb(n, () => popup(b, MENUS[n]())); b.onpointerenter = () => { if (menu && $('menus').contains(menu.from) && menu.from !== b) popup(b, MENUS[n]()); }; b.setAttribute('aria-haspopup', 'menu'); $('menus').append(b); }
addEventListener('pointerdown', (e) => { if (menu && !menu.el.contains(e.target) && !menu.from.contains(e.target)) closeMenu(); }, true);
$('export').onclick = saveSheet; $('zoomed').onclick = fit; $('place').onclick = () => choose(); $('stock').onclick = () => { dock = 'library'; shelf = 'Photos'; panel(); };

/* ---------- keys, as in Photoshop ---------- */
const typing = (e) => e.target.matches('textarea,select,input:not([type=range],[type=checkbox],[type=color])');
let nudge; addEventListener('keydown', (e) => {
  if (sheet.open) return; const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey, sh = e.shiftKey;
  if (cmd) {
    const all = { s: keepProject, e: saveSheet, o: () => $('pickp').click() }, rest = { z: sh ? redo : undo, y: redo, j: () => duplicate(), d: deselect, a: selectAll, i: () => toggleAdj('inv', true), u: () => (sh ? toggleAdj('sa', -100) : adjust()), l: adjust, 0: fit, 1: () => zoomTo(1), '=': () => zoomTo(zoom * 1.25), '+': () => zoomTo(zoom * 1.25), '-': () => zoomTo(zoom / 1.25), ']': () => shift(1), '[': () => shift(-1), ';': flipGuides };
    if (sh && k === 'p') rest.p = () => choose(); if (sh && k === 'n') rest.n = newLayer; const f = all[k] || (!typing(e) && rest[k]); if (f) { e.preventDefault(); f(); } return;
  }
  if (k === 'escape' && menu) return closeMenu(); if (typing(e)) return; if (k === ' ' && !e.target.matches('button,input')) { space = true; view.style.cursor = 'grab'; return e.preventDefault(); }
  const go = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]; if (go && !e.target.matches('input') && sel.size && !menu) { e.preventDefault(); const n = sh ? 10 : 1; chosen().filter((l) => !l.lock).forEach((l) => { l.x += go[0] * n; l.y += go[1] * n; }); redraw(); sync(); clearTimeout(nudge); nudge = setTimeout(commit, 350); return; }
  const paint = tool === 'brush' ? 's' : tool === 'eraser' ? 'e' : null, size = (d) => { brush[paint] = Math.max(1, Math.round(brush[paint] * d + Math.sign(d - 1))); options(); marks(); };
  if (paint && (k === '[' || k === ']')) return size(k === ']' ? 1.2 : .83); if (/^\d$/.test(k) && sel.size) { setOp(k === '0' ? 100 : +k * 10); commit(); return; }
  const f = { delete: () => (area ? maskArea(false) : remove()), backspace: () => (area ? maskArea(false) : remove()), escape: () => { if (!$('style').hidden) return ($('style').hidden = true); deselect(); }, enter: () => one()?.type === 'text' && editText(), x: () => { [ink.fg, ink.bg] = [ink.bg, ink.fg]; inks(); options(); }, d: () => { Object.assign(ink, { fg: '#111111', bg: '#ffffff' }); inks(); options(); } }[k]; if (f) { if (k === 'enter' && e.target.matches('button')) return; e.preventDefault(); return f(); }
  for (const t in TOOLS) if (TOOLS[t].k.toLowerCase() === k) { e.preventDefault(); return setTool(t); }
});
addEventListener('keyup', (e) => { if (e.key === ' ') { space = false; cursors(); } });
start();
