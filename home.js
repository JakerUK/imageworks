// The start page: create, import, or carry on with a project kept in this browser.
const home = $('home'), atHome = () => !home.hidden, inEditor = ['header', '#options', '#tools', '#tab', '#view', 'aside', 'footer'].map((q) => document.querySelector(q.startsWith('#') || q === 'aside' ? q : `body>${q}`));
const cover1 = (on) => { home.hidden = !on; document.body.classList.toggle('athome', on); for (const n of inEditor) n.inert = on; };
function leaveHome() { if (!atHome()) return; cover1(false); if (docs[di]?.fitted) fit(); refresh(); view.focus({ preventScroll: true }); }
function goHome() { if (typing1) endText(); if (dye) dye.end(true); hold(); if (sheet.open) sheet.close(); $('style').hidden = true; recents(); cover1(true); home.scrollTop = 0; }
function recents() {
  const list1 = docs.map((d, i) => [d, i]).filter(([d]) => !d.fresh); $('recent').hidden = !list1.length;
  $('recents').replaceChildren(...list1.map(([d, i]) => {
    const live = i === di, w = live ? W : d.W, h = live ? H : d.H, k = Math.min(300 / w, 190 / h), cv = canvas(w * k, h * k); compose(cv, live ? layers : d.layers, k);
    return el('button', { type: 'button', onclick: () => { cover1(false); i === di ? (fit(), refresh()) : showDoc(i); } }, el('span', { className: 'fig' }, cv), el('b', { textContent: d.name }), el('small', { textContent: `${w} x ${h}` }));
  }));
}
for (const b of home.querySelectorAll('[data-size]')) b.onclick = async () => { await begun; const [w, h] = b.dataset.size.split('x').map(Number); newDoc({ W: w, H: h, layers: blank(w, h) }); };
$('custom').onclick = async () => { await begun; newSheet(); }; $('import').onclick = () => $('pickp').click(); $('logo').onclick = goHome;
let over1; home.addEventListener('dragover', () => { $('import').classList.add('on'); clearTimeout(over1); over1 = setTimeout(() => $('import').classList.remove('on'), 160); });
cover1(true);
