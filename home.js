// The home screen: new file, open, and the projects kept in this browser.
const home = $('home'), atHome = () => !home.hidden, inEditor = ['#options', '#tools', '#tab', '#view', 'aside', 'footer', '#export'].map((q) => document.querySelector(q));
const cover1 = (on) => { home.hidden = !on; document.body.classList.toggle('athome', on); for (const n of inEditor) n.inert = on; for (const b of $('menus').children) b.disabled = on && b.textContent !== 'File' && b.textContent !== 'Help'; };
const real = () => docs.some((d) => !d.fresh);
function leaveHome() { if (!atHome()) return; cover1(false); if (docs[di]?.fitted) fit(); refresh(); view.focus({ preventScroll: true }); }
function goHome() { if (typing1) endText(); if (dye) dye.end(true); hold(); if (sheet.open) sheet.close(); $('style').hidden = true; cover1(true); recents(); }

/* ---------- recent: open projects, and the last ones that were closed ---------- */
const shut = [], look = { by: 'recent', up: false, find: '', rows: false }; try { look.rows = localStorage.getItem('thumb-rows') === '1'; } catch (_) {}
const worth = (list1) => list1.length > 1 || (list1[0] && list1[0].type !== 'fill' && !(list1[0].type === 'draw' && !list1[0].strokes.length));
function toRecent(d) { // closing keeps the last saved state, as a file on disk would
  if (!d.safe) return; const s = JSON.parse(d.safe); if (!worth(s.layers) || !picsOf(s.layers).every((id) => assets.has(id))) return;
  shut.unshift({ name: d.name, now: d.safe, lines: d.lines, t: Date.now() }); shut.length = Math.min(shut.length, 12);
}
const ago = (t) => { const m = Math.round((Date.now() - t) / 6e4); return !t ? '' : m < 1 ? 'Just now' : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} hr ago` : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
function recents() {
  if (!atHome()) return; const all = [...docs.map((d, i) => ({ ...d, i, live: i === di })).filter((d) => !d.fresh).map((d) => ({ ...d, ...(d.live ? { W, H, layers } : {}), go: () => { if (d.live) return leaveHome(); showDoc(d.i); leaveHome(); } })), ...shut.map((d) => { const s = JSON.parse(d.now); return { ...d, ...s, off: () => { shut.splice(shut.indexOf(d), 1); keepDraft(); recents(); }, go: () => { shut.splice(shut.indexOf(d), 1); newDoc({ name: d.name, W: s.W, H: s.H, layers: s.layers, lines: d.lines || [] }); } }; })];
  const q = look.find.toLowerCase(), list1 = all.filter((d) => d.name.toLowerCase().includes(q)).sort((a, b) => (look.by === 'name' ? a.name.localeCompare(b.name, undefined, { numeric: true }) : (b.t || 0) - (a.t || 0)) * (look.up ? -1 : 1));
  $('sortby').value = look.by; $('sortup').classList.toggle('up', look.up); $('asrows').setAttribute('aria-pressed', look.rows); $('asgrid').setAttribute('aria-pressed', !look.rows); $('sorting').hidden = !all.length; $('recents').className = look.rows ? 'rows' : 'tiles';
  if (!list1.length) return $('recents').replaceChildren(el('p', { textContent: all.length ? 'No matching files' : 'No recent files' }));
  $('recents').replaceChildren(...(look.rows ? [el('div', { className: 'cols' }, el('span', { textContent: 'Name' }), el('span', { textContent: 'Opened' }), el('span', { textContent: 'Size' }))] : []), ...list1.map((d) => {
    const k = Math.min(400 / d.W, 300 / d.H, 1), cv = canvas(d.W * k, d.H * k); compose(cv, d.layers, k); const pic = el('span', { className: 'fig' }, cv), n = el('b', { textContent: d.name }), t = el('small', { textContent: ago(d.t) }), s = el('small', { textContent: `${d.W} x ${d.H}` });
    return el('div', { className: 'file' }, el('button', { type: 'button', title: d.name, onclick: d.go }, pic, n, t, s), ...(d.off ? [ib('close', `Remove ${d.name} from Recent`, d.off)] : []));
  }));
}
$('sortby').onchange = (e) => { look.by = e.target.value; look.up = false; recents(); }; $('sortup').onclick = () => { look.up = !look.up; recents(); }; $('findfile').oninput = (e) => { look.find = e.target.value.trim(); recents(); };
for (const [id, v] of [['asrows', true], ['asgrid', false]]) $(id).onclick = () => { look.rows = v; try { localStorage.setItem('thumb-rows', v ? '1' : '0'); } catch (_) {} recents(); };

for (const b of home.querySelectorAll('[data-size]')) b.onclick = async () => { await begun; const [w, h] = b.dataset.size.split('x').map(Number); newDoc({ W: w, H: h, layers: blank(w, h) }); };
$('newfile').onclick = async () => { await begun; newSheet(); }; $('openfile').onclick = $('import').onclick = () => $('pickp').click(); $('logo').onclick = goHome;
let over1; home.addEventListener('dragover', () => { $('import').classList.add('on'); clearTimeout(over1); over1 = setTimeout(() => $('import').classList.remove('on'), 160); });
cover1(true);
