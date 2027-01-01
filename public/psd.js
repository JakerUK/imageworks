// Opens and saves Photoshop files. The reader (ag-psd, MIT) loads only when a PSD is used.
const lib = () => (lib.p ||= new Promise((ok, no) => { const s = el('script', { src: 'psdlib.js', onload: () => ok(window.PSD), onerror: () => { lib.p = null; no(new Error('Could not load the PSD reader. Check your connection')); } }); document.head.append(s); }));
const PS_BLEND = { 'color burn': 'color-burn', 'color dodge': 'color-dodge', 'linear dodge': 'lighter', 'soft light': 'soft-light', 'hard light': 'hard-light' }, PLAIN_BLENDS = ['normal', 'multiply', 'darken', 'screen', 'lighten', 'overlay', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity'];
const toHex = (c, or = '#000000') => { if (!c) return or; const h2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'); if ('r' in c) return '#' + h2(c.r) + h2(c.g) + h2(c.b); if ('fr' in c) return '#' + h2(c.fr * 255) + h2(c.fg * 255) + h2(c.fb * 255); if ('c' in c) { const k = 1 - c.k / 100, f = (v) => 255 * (1 - v / 100) * k; return '#' + h2(f(c.c)) + h2(f(c.m)) + h2(f(c.y)); } if ('k' in c) { const v = 255 * (1 - c.k / 100); return '#' + h2(v) + h2(v) + h2(v); } return or; };
const px1 = (u) => (typeof u === 'number' ? u : u?.value ?? 0), flipAngle = (a = 0) => ((180 - a) % 360 + 360) % 360, pick1 = (e) => { const a = (Array.isArray(e) ? e : e ? [e] : []).filter((q) => q.present !== false); return a.find((q) => q.enabled !== false) || a[0]; };

/* ---------- opening ---------- */
function psStyles(l, fx, miss) { // Photoshop's layer effects, as this editor's own
  if (!fx) return; const pct = (q, d = 1) => Math.round((q.opacity ?? d) * 100);
  const take = (e, k, set) => { const q = pick1(e); if (!q) return; const v = set(q); if (!v) return; Object.assign(l, v); if (q.enabled === false || fx.disabled) { if (l[k]) l.off = { ...l.off, [k]: l[k] }; l[k] = 0; } };
  take(fx.stroke, 'ol', (q) => { if (q.color) return { ol: Math.round(px1(q.size)), olc: toHex(q.color) }; if (q.enabled !== false) miss.add('gradient strokes'); });
  take(fx.dropShadow, 'sh', (q) => ({ sh: pct(q), shb: px1(q.size), shd: px1(q.distance), sha: flipAngle(q.angle), shc: toHex(q.color) }));
  take(fx.innerShadow, 'is', (q) => ({ is: pct(q), isb: px1(q.size), isd: px1(q.distance), isa: flipAngle(q.angle), isc: toHex(q.color) }));
  take(fx.outerGlow, 'gl', (q) => ({ gl: px1(q.size) / 2, gls: pct(q), glc: toHex(q.color, '#ffffff') }));
  take(fx.innerGlow, 'ig', (q) => ({ ig: pct(q), igb: px1(q.size), igc: toHex(q.color, '#ffffff') }));
  take(fx.solidFill, 'ov', (q) => ({ ov: pct(q), ovc: toHex(q.color) }));
  take(fx.gradientOverlay, 'go', (q) => { const st = q.gradient?.colorStops; if (!st?.length) return; const [a, b] = [toHex(st[0].color), toHex(st.at(-1).color)]; return { go: pct(q), goc: q.reverse ? b : a, goc2: q.reverse ? a : b, goa: ((-(q.angle ?? 90)) % 360 + 360) % 360 }; });
  if (!fx.disabled) for (const [e, n] of [[fx.bevel, 'bevel'], [fx.satin, 'satin'], [fx.patternOverlay, 'pattern overlay']]) if (pick1(e) && pick1(e).enabled !== false) miss.add(n);
}
// Blurs are Photoshop smart filters: the sharp picture is kept inside the layer and each blur can be changed
const SMART = { bl: ['gaussian blur', 'Gaussian Blur...'], bx: ['box blur', 'Box Blur...'] };
// Numbers, Dither and Break Up have no Photoshop filter. The untouched photo goes inside the layer and our
// settings go in the file's XMP, so Imageworks can switch them again after reopening
const LIVE = ['ln', 'ht', 'eng', 'num', 'dit', 'brk'], KEPT = () => [...ADJUSTS, 'mba', 'numf', 'numg', 'ditf', 'ditg', 'engo', 'engs', 'hta', 'htf', 'htg', 'lnc', 'lnw', 'lnt', 'brks', 'brkf', 'type', 'of', 'off', 'x', 'y', 'w', 'h', 'rot', 'fx', 'fy'];
const toXmp = (v) => `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:iw="https://imageworks.jakeralph.co.uk/ns/" iw:fx="${encodeURIComponent(JSON.stringify(v))}"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
const fromXmp = (s) => { try { return JSON.parse(decodeURIComponent(/iw:fx="([^"]*)"/.exec(s)[1])); } catch { return {}; } };
async function smartLive(q, files, saved) {
  const p = q.placedLayer, own = p && saved[p.id], file = own && files?.find((x) => x.id === p.id); if (!file || own.at.some((v, i) => Math.abs(v - p.transform[i]) > .5)) return null; // moved in another app: keep its pixels
  const img = await createImageBitmap(new Blob([file.data])), cv = canvas(img.width, img.height); cv.getContext('2d').drawImage(img, 0, 0); return { cv, settings: own.l };
}
async function smartBlur(q, files) {
  const p = q.placedLayer, list = p?.filter?.list || [], keys = list.map((f) => Object.keys(SMART).find((k) => SMART[k][0] === f.type)), file = keys.length && keys.every(Boolean) && new Set(keys).size === keys.length && files?.find((x) => x.id === p.id), t = p?.transform;
  if (!file?.data || !t || Math.abs(t[1] - t[3]) > .5 || Math.abs(t[0] - t[6]) > .5 || t[2] <= t[0] || t[7] <= t[1]) return null;
  let img; try { img = await createImageBitmap(new Blob([file.data])); } catch (_) { return null; }
  const cv = canvas(t[2] - t[0], t[7] - t[1]); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  return { cv, feather: / \(soft edges\)\.png$/.test(file.name), x: Math.round(t[0]), y: Math.round(t[1]), blurs: list.map((f, i) => [keys[i], Math.round(px1(f.filter.radius) * 10) / 10, f.enabled !== false && p.filter.enabled !== false]) };
}
function psAdjust(a) {
  const n = { type: 'adjust' };
  if (a.type === 'invert') n.inv = true;
  else if (a.type === 'levels') { const c = a.channels?.[0]; if (!c || c.shadowOutput || c.highlightOutput < 255) return null; n.lb = c.shadowInput; n.lw = c.highlightInput; n.lg = c.midtoneInput > 9.99 ? c.midtoneInput / 100 : c.midtoneInput; }
  else if (a.type === 'curves') { const c = a.channels?.[0]; if (!c?.length) return null; n.cv = c.map((q) => [q.input, q.output]); }
  else if (a.type === 'hue/saturation') { if (a.colorize || !a.master) return null; n.hu = a.master.hue; n.sa = a.master.saturation; n.br = a.master.lightness * .6; }
  else if (a.type === 'brightness/contrast') { n.br = (a.brightness || 0) * .4; n.co = (a.contrast || 0) * .5; }
  else if (a.type === 'vibrance') { n.vi = a.vibrance || 0; n.sa = a.saturation || 0; }
  else if (a.type === 'black & white') n.sa = -100;
  else if (a.type === 'gradient map') { const s = a.colorStops, x = (c) => '#' + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''); if (s?.length !== 2 || s[0].color.r === undefined || a.reverse && (s[0].location || s[1].location < 1)) return null; [n.gms, n.gmh] = (a.reverse ? [s[1], s[0]] : s).map((q) => x(q.color)); [n.gmb, n.gmw] = s.map((q) => Math.round(q.location * 100)); }
  else return null;
  return n;
}
function vectorPixels(q, w, h) { // a shape or colour layer saved without pixels
  const f = q.vectorFill; if (!f || (f.type !== 'color' && !f.colorStops)) return null; const cv = canvas(w, h), g = cv.getContext('2d'); g.fillStyle = toHex(f.type === 'color' ? f.color : f.colorStops[0].color);
  if (f.colorStops) { const a = -(f.angle ?? 90) * Math.PI / 180, x = Math.cos(a) * w / 2, y = Math.sin(a) * h / 2, r = g.createLinearGradient(w / 2 - x, h / 2 - y, w / 2 + x, h / 2 + y); for (const s of f.colorStops) r.addColorStop(Math.max(0, Math.min(1, s.location)), toHex(s.color)); g.fillStyle = r; }
  const ps = q.vectorMask?.paths; if (!ps?.length) { g.fillRect(0, 0, w, h); return cv; }
  g.beginPath(); for (const { knots, open } of ps) { if (!knots.length) continue; const P = knots.map((k) => k.points); g.moveTo(P[0][2], P[0][3]); for (let i = 1; i < P.length + (open ? 0 : 1); i++) { const a = P[i - 1], b = P[i % P.length]; g.bezierCurveTo(a[4], a[5], b[0], b[1], b[2], b[3]); } } g.fill('evenodd'); return cv;
}
const solidBox = (cv) => { const { width: w, height: h } = cv, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, c1 = -1, e = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i] > 40) { if (x < a) a = x; if (x > c1) c1 = x; if (y < b) b = y; if (y > e) e = y; } return c1 < 0 ? null : [a, b, c1 + 1, e + 1]; };
function fontFor(ps) { // PostScript name to a face this editor has, or one installed on this computer
  const flat = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, ''), [fam, style = ''] = ps.split('-'), name = flat(fam), hit1 = Object.keys(FONTS).find((k) => { const n = flat(FONTS[k][0].replace('Geist Bold', 'Geist')); return n === name || n === flat(ps); }), w = /black|heavy/i.test(style) ? 900 : /extrabold|ultra/i.test(style) ? 800 : /semi|demi/i.test(style) ? 600 : /bold/i.test(style) ? 700 : 400;
  if (hit1 && (hit1.startsWith('own:') || hit1.startsWith('sys:') || FONTS[hit1][1] === w)) return hit1;
  const plain1 = fam.replace(/(PS)?MT$|PS$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/,.*$/, ''), g = canvas(1, 1).getContext('2d'), wide1 = (f) => { g.font = `${w} 80px ${f}`; return g.measureText('mmMWwli10@&Qg').width; };
  if (w === 400 && ['monospace', 'serif'].every((b) => wide1(`"${plain1}", ${b}`) !== wide1(b))) { const k = 'sys:' + plain1; FONTS[k] ||= [plain1, 400]; return k; } return null;
}
async function psText(q, l, miss) { // live text when the font is here, so it looks as it did; otherwise its pixels
  const t = q.text; if (!t?.text?.trim() || (t.warp && t.warp.style && t.warp.style !== 'none') || t.orientation === 'vertical') return null; const tm = t.transform; if (tm && (tm[0] * tm[3] - tm[1] * tm[2] < 0 || (Math.abs(tm[1]) > .001 && q.mask?.canvas && !q.mask.disabled))) return null; const runs = t.styleRuns?.length ? t.styleRuns : [{ length: t.text.length, style: {} }], base = { ...t.style, ...runs[0].style }, name = base.font?.name || t.style?.font?.name; if (!name) return null;
  const font = fontFor(name); if (!font) { miss.add(`text in ${name}, which isn’t on this computer, kept as a picture`); return null; } if (FONTS[font] && !loaded.has(font) && !/^(sys|own):/.test(font)) { await document.fonts.load(`${FONTS[font][1]} 40px "${FONTS[font][0]}"`).catch(() => {}); loaded.add(font); fontTick++; }
  const m = t.transform || [1, 0, 0, 1, 0, 0], k = Math.hypot(m[2], m[3]) || 1, size = (base.fontSize || 12) * k, words1 = t.text.replace(/\r\n?|\u0003/g, '\n').replace(/\n+$/, ''), just = t.paragraphStyle?.justification || t.paragraphStyleRuns?.[0]?.style?.justification || 'left', n = text(words1, 0, 0, size, { font, c: toHex(base.fillColor), align: /^(center|right)$/.test(just) ? just : 'left', lh: base.leading && base.autoLeading === false ? base.leading / (base.fontSize || 12) : 1.2, ls: (base.tracking || 0) / 1000 * size, caps: base.fontCaps === 2 }); n.name = l.name;
  if (base.fauxBold) n.b = true; if (base.fauxItalic) n.i = true; if (base.underline) n.u = true; const st = []; for (const r of runs) { const s = { ...t.style, ...r.style }, o = {}, c1 = toHex(s.fillColor), z = (s.fontSize || base.fontSize) / (base.fontSize || 12); if (c1 !== n.c) o.c = c1; if (Math.abs(z - 1) > .01) o.z = z; for (const [k, v] of [['b', !!s.fauxBold], ['i', !!s.fauxItalic], ['u', !!s.underline]]) if (v !== !!n[k]) o[k] = v; if (s.font?.name && s.font.name !== name) { const f2 = fontFor(s.font.name); if (!f2) { miss.add(`text in ${s.font.name}, which isn’t on this computer, kept as a picture`); return null; } o.font = f2; } const one1 = Object.keys(o).length ? o : PLAIN; for (let i = 0; i < r.length; i++) st.push(one1); } keepRuns(n, st.slice(0, words1.length));
  const rot = Math.round(Math.atan2(m[1], m[0]) * 1800 / Math.PI) / 10; if (rot) n.rot = rot; fitText(n); n.x = l.x; n.y = l.y; const z = Math.min(1, 1200 / Math.max(n.w, n.h)), pad = Math.ceil(n.size), cv = canvas((n.w + pad * 2) * z, (n.h + pad * 2) * z); compose(cv, [{ ...n, rot: 0, x: n.w / 2 + pad, y: n.h / 2 + pad }], z); const b = solidBox(cv); // line its ink up with where Photoshop drew it
  if (b) { const [u, v] = turn((b[0] + b[2]) / 2 / z - pad - n.w / 2, (b[1] + b[3]) / 2 / z - pad - n.h / 2, rot); n.x -= u; n.y -= v; } return n;
}
async function openPSD(f) {
  say('Opening…', true); await new Promise((r) => setTimeout(r, 30));
  try {
    const { readPsd } = await lib(), d = readPsd(await f.arrayBuffer(), { skipThumbnail: true }), miss = new Set(), made = [], w0 = W, h0 = H, saved = fromXmp(d.imageResources?.xmpMetadata); setSize(d.width, d.height);
    const pic = (cv, x, y, name) => ({ type: 'image', id: newId(), name, asset: putPic(cv), src: [0, 0, cv.width, cv.height], x: x + cv.width / 2, y: y + cv.height / 2, w: cv.width, h: cv.height, rad: 0, ol: 0, olc: '#ffffff' });
    const walk = async (list1, inFolder, hidden, opq) => {
      for (const q of list1) {
        const name = (q.name || 'Layer').slice(0, 60);
        if (q.children) { if (!q.children.length) continue; if (q.mask?.canvas && !q.mask.disabled) miss.add('a folder mask'); let id = inFolder; const g = { type: 'group', id: newId(), name, ...(q.hidden ? { hide: true } : {}), ...(q.opacity < 1 ? { op: q.opacity } : {}), ...(q.opened === false ? { shut: true } : {}) }; if (!inFolder) { id = g.id; psStyles(g, q.effects, miss); } else if (q.effects) miss.add('effects on a folder inside a folder'); await walk(q.children, id, inFolder ? hidden || q.hidden : false, inFolder ? opq * (q.opacity ?? 1) : 1); if (!inFolder) made.push(g); continue; } // folders inside folders join the outer one
        let l, L = q.left || 0, T = q.top || 0, cv = q.canvas;
        if (q.adjustment) { const a = psAdjust(q.adjustment); if (!a) { miss.add(`the ${q.adjustment.type} adjustment`); continue; } l = { ...a, id: newId(), name, x: W / 2, y: H / 2, w: W, h: H }; cv = null; L = T = 0; }
        else { const live = await smartLive(q, d.linkedFiles, saved), soft = !live && await smartBlur(q, d.linkedFiles); if (live) { cv = live.cv; } if (soft) { cv = soft.cv; L = soft.x; T = soft.y; } if (!cv || !cv.width || !cv.height) { cv = vectorPixels(q, W, H); L = T = 0; } if (!cv) continue; l = pic(cv, L, T, name); if (live?.settings.type === 'adjust') l = { id: l.id, name, x: W / 2, y: H / 2, w: W, h: H, ...live.settings }; else if (live) Object.assign(l, live.settings); if (soft) { for (const [k, v, on] of soft.blurs) if (on) l[k] = v; else l.off = { ...l.off, [k]: v }; if (soft.feather) l.feather = true; } const t = !soft && !live && q.text && await psText(q, l, miss); if (t) { t.id = l.id; assets.delete(l.asset); l = t; } if (l.type !== 'adjust') psStyles(l, q.effects, miss); }
        const m = q.mask; if (m?.canvas && !m.disabled) { const bw = l.type === 'image' ? cv.width : l.w, bh = l.type === 'image' ? cv.height : l.h, X = l.type === 'image' ? L : l.x - l.w / 2, Y = l.type === 'image' ? T : l.y - l.h / 2; if (l.rot) miss.add('a mask on turned text'); else { const n = canvas(bw, bh), g = n.getContext('2d'), base = m.defaultColor ?? 0; g.fillStyle = `rgb(${base},${base},${base})`; g.fillRect(0, 0, n.width, n.height); g.drawImage(m.canvas, (m.left || 0) - X, (m.top || 0) - Y); const im = g.getImageData(0, 0, n.width, n.height), p = im.data; for (let i = 0; i < p.length; i += 4) { p[i + 3] = p[i]; p[i] = p[i + 1] = p[i + 2] = 0; } g.putImageData(im, 0, 0); setMask(l, n); } }
        const b = q.blendMode; if (b && b !== 'normal' && b !== 'pass through') { if (PS_BLEND[b] || PLAIN_BLENDS.includes(b)) l.blend = PS_BLEND[b] || b; else miss.add(`the ${b} blend mode`); }
        const op = (q.opacity ?? 1) * opq * (q.fillOpacity !== undefined && !q.effects ? q.fillOpacity : 1); if (op < 1) l.op = op; if (q.hidden || hidden) l.hide = true; if (q.clipping) l.clip = true; if (inFolder) l.in = inFolder; made.push(l);
      }
    };
    try { await walk(d.children || [], null, false, 1); if (!made.some((l) => l.type !== 'group' && l.type !== 'adjust') && d.canvas) { made.length = 0; made.push(pic(d.canvas, 0, 0, 'Background')); } } finally { setSize(w0, h0); }
    if (!made.length) throw new Error('That PSD has no layers this editor can read'); const guides = (d.imageResources?.gridAndGuidesInformation?.guides || []).map((g) => [g.direction === 'vertical' ? 'x' : 'y', g.location]);
    newDoc({ name: f.name.replace(/\.\w+$/, '').slice(0, 60), W: d.width, H: d.height, layers: made, lines: guides }); $('note').classList.remove('on');
    if (miss.size) open1('Opened with some differences', el('p', { textContent: 'These parts of the PSD aren’t supported here, so they were left out or changed:' }), el('ul', { className: 'miss' }, ...[...miss].slice(0, 12).map((t) => el('li', { textContent: t[0].toUpperCase() + t.slice(1) }))), el('div', { className: 'foot' }, el('button', { className: 'main', textContent: 'OK', onclick: () => sheet.close() })));
  } catch (e) { console.warn(e); say(/color mode|CMYK|bit/i.test(e.message) ? 'Only RGB PSD files can be opened. In Photoshop, change the mode to RGB, 8 bits' : e.message.length < 90 ? e.message : 'Could not open that PSD'); }
}

/* ---------- saving ---------- */
// the names Photoshop knows the bundled fonts by
const PS_FONTS = { montserrat: 'Montserrat-ExtraBold', anton: 'Anton-Regular', bebas: 'BebasNeue-Regular', archivo: 'ArchivoBlack-Regular', oswald: 'Oswald-Bold', poppins: 'Poppins-ExtraBold', spartan: 'LeagueSpartan-ExtraBold', geist: 'Geist-Bold', marker: 'PermanentMarker-Regular' };
async function fileFontName(blob) { // the PostScript name written inside a .ttf or .otf
  const d = new DataView(await blob.arrayBuffer());
  for (let i = 0; i < d.getUint16(4); i++) { const e = 12 + i * 16; if (d.getUint32(e) !== 0x6e616d65) continue; const t = d.getUint32(e + 8), store = t + d.getUint16(t + 4);
    for (let j = 0; j < d.getUint16(t + 2); j++) { const r = t + 6 + j * 12; if (d.getUint16(r + 6) !== 6) continue; const wide = d.getUint16(r) !== 1, len = d.getUint16(r + 8), at = store + d.getUint16(r + 10); let out = ''; for (let k = 0; k < len; k += wide ? 2 : 1) out += String.fromCharCode(wide ? d.getUint16(at + k) : d.getUint8(at + k)); return out; } }
}
async function psFontName(key) {
  if (PS_FONTS[key]) return PS_FONTS[key];
  const [fam, w, known] = FONTS[key] || [key.replace(/^(sys|own):/, ''), 400];
  if (known) return known;
  const a = key.startsWith('own:') && assets.get(key); if (a) { try { const n = await fileFontName(a.blob); if (n) return n; } catch (_) {} }
  return fam.replace(/\s+/g, '') + (w >= 700 ? '-Bold' : '');
}
// Warped, faded and filtered text has no Photoshop text to match it, so it is saved as pixels
const staysText = (l) => !(l.warp && l.bend) && !l.fade && !ADJUSTS.some((k) => l[k]);
async function psTextData(l) { // the words, styles and place of a text layer, in Photoshop's terms
  const o = layout(l), st = chars(l), words1 = [], styles = [], names = new Map();
  for (const [i, line] of o.list.entries()) {
    for (let j = 0; j <= line.n; j++) { const end = j === line.n; if (end && i === o.list.length - 1) break; const c = st[end ? Math.max(0, line.at + j - 1) : line.at + j] || PLAIN, key = c.font || l.font, size = l.size * (c.z || 1);
      if (!names.has(key)) names.set(key, await psFontName(key));
      const [r, g, b] = rgb(c.c || l.c); words1.push(end ? '\n' : l.text[line.at + j]);
      styles.push({ font: { name: names.get(key) }, fontSize: size, fillColor: { r, g, b }, fauxBold: !!(c.b ?? l.b), fauxItalic: !!(c.i ?? l.i), underline: !!(c.u ?? l.u), tracking: Math.round((l.ls || 0) / size * 1000), autoLeading: false, leading: line.size * l.lh, fontCaps: l.caps ? 2 : 0 }); }
  }
  const styleRuns = []; let last; for (const style of styles) { const k = JSON.stringify(style); if (k === last) styleRuns[styleRuns.length - 1].length++; else { styleRuns.push({ length: 1, style }); last = k; } }
  const first = o.list[0], u = (l.align === 'left' ? first.x : l.align === 'right' ? first.x + first.w : o.w / 2) - l.w / 2, v = first.base - l.h / 2, a = (l.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), sx = l.fx ? -1 : 1, sy = l.fy ? -1 : 1;
  return { text: words1.join(''), transform: [c * sx, s * sx, -s * sy, c * sy, l.x + c * sx * u - s * sy * v, l.y + s * sx * u + c * sy * v], antiAlias: 'smooth', orientation: 'horizontal', style: styleRuns[0]?.style, styleRuns, paragraphStyle: { justification: /^(center|right)$/.test(l.align) ? l.align : 'left' } };
}
async function packPSD() {
  const { writePsd } = await lib(); await needFonts(); const c1 = (h) => { const [r, g, b] = rgb(h); return { r, g, b }; }, u = (v) => ({ units: 'Pixels', value: Math.round(v || 0) }), back = Object.fromEntries(Object.entries(PS_BLEND).map(([a, b]) => [b, a])), left = new Set(), kids = new Map(), top = [], linked = [], saved = {};
  const psFx = (l, stroke) => { const off = Object.keys(l.off || {}).filter((k) => !l[k]), v = { ...l, ...Object.fromEntries(off.map((k) => [k, l.off[k]])) }, as = (k) => ({ enabled: !off.includes(k), present: true, showInDialog: true }), fx = {}; if (v.ol && stroke) fx.stroke = [{ ...as('ol'), size: u(v.ol), position: 'outside', fillType: 'color', blendMode: 'normal', opacity: 1, color: c1(v.olc) }];
    if (v.sh) fx.dropShadow = [{ ...as('sh'), size: u(v.shb), distance: u(v.shd), angle: flipAngle(v.sha ?? 90), color: c1(v.shc), blendMode: 'normal', opacity: v.sh / 100, useGlobalLight: false, choke: u(0) }]; if (v.is) fx.innerShadow = [{ ...as('is'), size: u(v.isb), distance: u(v.isd), angle: flipAngle(v.isa ?? 90), color: c1(v.isc), blendMode: 'normal', opacity: v.is / 100, useGlobalLight: false, choke: u(0) }];
    if (v.gl) fx.outerGlow = { ...as('gl'), size: u(v.gl * 2), color: c1(v.glc), blendMode: 'normal', opacity: (v.gls ?? 80) / 100, choke: u(0) }; if (v.ig) fx.innerGlow = { ...as('ig'), size: u(v.igb), color: c1(v.igc), blendMode: 'normal', opacity: v.ig / 100, choke: u(0), source: 'edge' }; if (v.ov) fx.solidFill = [{ ...as('ov'), blendMode: 'normal', color: c1(v.ovc), opacity: v.ov / 100 }];
    if (v.go) fx.gradientOverlay = [{ ...as('go'), blendMode: 'normal', opacity: v.go / 100, align: true, scale: 100, type: 'linear', angle: ((-(v.goa ?? 90)) % 360 + 360) % 360, gradient: { name: 'Custom', type: 'solid', smoothness: 4096, colorStops: [{ color: c1(v.goc), location: 0, midpoint: 50 }, { color: c1(v.goc2), location: 1, midpoint: 50 }], opacityStops: [{ opacity: 1, location: 0, midpoint: 50 }, { opacity: 1, location: 1, midpoint: 50 }] } }]; return fx; };
  for (const l of layers) {
    const o = { name: l.name, opacity: l.op ?? 1, hidden: !!l.hide, blendMode: back[l.blend] || (l.blend && l.blend !== 'source-over' ? l.blend : 'normal'), clipping: !!l.clip };
    if (l.type === 'group') { const fx = psFx(l, true); if (Object.keys(fx).length) o.effects = fx; if (l.bl || l.bx) left.add(`Not included: the blur on ${l.name}`); top.push({ ...o, blendMode: 'pass through', clipping: false, opened: !l.shut, children: kids.get(l.id) || [] }); continue; }
    const to = l.in ? kids.get(l.in) || kids.set(l.in, []).get(l.in) : top;
    if (l.type === 'adjust' && GROUPED.some((k) => l[k] || l.off?.[k])) { // Photoshop has no such adjustment: it gets the picture of it, and our settings bring the live one back
      const on = GROUPED.some((k) => l[k]), full = canvas(W, H); compose(full, layers.slice(0, layers.indexOf(l) + 1).map((q) => (q === l ? { ...l, hide: false, op: 1, blend: undefined, clip: undefined, in: undefined } : q)), 1);
      const from = on ? Math.round(W * ((l.num ? l.numf : l.dit ? l.ditf : l.ht ? l.htf : 0) || 0) / 100) : 0, cv = canvas(on ? W - from : 1, on ? H : 1); if (on) cv.getContext('2d').drawImage(full, -from, 0);
      const id = crypto.randomUUID(), at = [0, 0, W, 0, W, H, 0, H]; saved[id] = { at, l: Object.fromEntries(KEPT().filter((n) => l[n] !== undefined).map((n) => [n, l[n]])) };
      linked.push({ id, name: `${l.name}.png`, type: 'png ', creator: '8BIM', data: new Uint8Array(await (await toBlob(canvas(1, 1), 'image/png')).arrayBuffer()) });
      to.push({ ...o, left: from, top: 0, right: from + cv.width, bottom: cv.height, canvas: cv, placedLayer: { id, placed: crypto.randomUUID(), type: 'raster', transform: at, nonAffineTransform: at, width: W, height: H, resolution: { value: 72, units: 'Density' } } }); continue;
    }
    if (l.type === 'adjust') { const a = l.gms || l.gmh ? { type: 'gradient map', name: l.name, gradientType: 'solid', smoothness: 0, colorStops: [l.gms || INK[0], l.gmh || INK[1]].map((h, i) => ({ color: c1(h), location: (i ? l.gmw ?? 100 : l.gmb || 0) / 100, midpoint: .5 })), opacityStops: [0, 1].map((location) => ({ opacity: 1, location, midpoint: .5 })) } : l.inv ? { type: 'invert' } : l.cv ? { type: 'curves', channels: [l.cv.map(([input, output]) => ({ input: Math.round(input), output: Math.round(output) }))] } : l.lb || (l.lw ?? 255) < 255 || (l.lg ?? 1) !== 1 ? { type: 'levels', channels: Array.from({ length: 1 }, () => ({ shadowInput: Math.round(l.lb || 0), highlightInput: Math.round(l.lw ?? 255), shadowOutput: 0, highlightOutput: 255, midtoneInput: l.lg ?? 1 })) } : l.vi ? { type: 'vibrance', vibrance: l.vi, saturation: l.sa || 0 } : l.hu || l.sa ? { type: 'hue/saturation', master: { hue: Math.round(l.hu || 0), saturation: Math.round(l.sa || 0), lightness: 0 } } : l.br || l.co ? { type: 'brightness/contrast', brightness: Math.round((l.br || 0) / .4), contrast: Math.round((l.co || 0) / .5) } : null; if (a) to.push({ ...o, adjustment: a }); else left.add(`Not included: ${l.name}`); continue; }
    const typed = l.type === 'text' && !!l.text.trim() && staysText(l) && !(l.box && ((l.op ?? 1) < 1 || (l.blend && l.blend !== 'source-over') || l.ov || l.go || l.is || l.ig || layers[layers.indexOf(l) + 1]?.clip));
    const blurs = Object.keys(SMART).filter((k) => l[k] || l.off?.[k]), live = l.type === 'image' && LIVE.some((k) => l[k] || l.off?.[k]), soft = !live && !!blurs.length && !l.mb && !l.zb && !l.shp && !l.noi && !l.pix;
    if (l.type === 'text' && !typed) left.add(soft ? `Saved as a picture with a blur you can change: ${l.name}` : `Saved as pixels: ${l.name}`);
    const bare = { ...l, op: 1, blend: undefined, hide: false, clip: undefined, in: undefined, sh: 0, gl: 0, is: 0, ig: 0, go: 0, ov: 0, ...(l.type === 'text' && !typed ? {} : { ol: 0 }), ...(typed ? { boxc: 'transparent' } : {}), mask: undefined }, page1 = canvas(W, H); compose(page1, [bare], 1); const b = anyBox(page1); if (!b) continue; const [x, y, X, Y] = b, cv = canvas(X - x, Y - y); cv.getContext('2d').drawImage(page1, -x, -y); Object.assign(o, { left: x, top: y, right: X, bottom: Y, canvas: cv });
    if (soft) { // the sharp picture goes inside as a smart object; a mask is built into it so the blur softens its edge too, as here
      const flat = canvas(W, H); compose(flat, [{ ...bare, bl: 0, bx: 0, mask: l.mask, nomask: l.nomask }], 1); const [a, c, A, C] = anyBox(flat) || b, sharp = canvas(A - a, C - c); sharp.getContext('2d').drawImage(flat, -a, -c);
      if (l.mask && !l.nomask) { const done = canvas(W, H); compose(done, [{ ...bare, mask: l.mask }], 1); const [p, q, P1, Q] = anyBox(done) || b, part = canvas(P1 - p, Q - q); part.getContext('2d').drawImage(done, -p, -q); Object.assign(o, { left: p, top: q, right: P1, bottom: Q, canvas: part }); }
      if (!l.bl && !l.bx) Object.assign(o, { left: a, top: c, right: A, bottom: C, canvas: sharp });
      const id = crypto.randomUUID(), at = [a, c, A, c, A, C, a, C];
      linked.push({ id, name: `${l.name}${l.type !== 'image' || l.feather || (l.mask && !l.nomask) ? ' (soft edges)' : ''}.png`, type: 'png ', creator: '8BIM', data: new Uint8Array(await (await toBlob(sharp, 'image/png')).arrayBuffer()) });
      o.placedLayer = { id, placed: crypto.randomUUID(), type: 'raster', transform: at, nonAffineTransform: at, width: A - a, height: C - c, resolution: { value: 72, units: 'Density' }, filter: { enabled: true, validAtPosition: true, maskEnabled: false, maskLinked: false, maskExtendWithWhite: true, list: blurs.map((k) => ({ type: SMART[k][0], name: SMART[k][1], opacity: 1, blendMode: 'normal', enabled: !!l[k], hasOptions: true, foregroundColor: { r: 0, g: 0, b: 0 }, backgroundColor: { r: 255, g: 255, b: 255 }, filter: { radius: { units: 'Pixels', value: l[k] || l.off[k] } } })) } };
    }
    if (live) { // the photo inside is the layer's own box, unturned, at up to the photo's own size
      const k = Math.min(4, Math.max(1, l.src[2] / l.w)), inner = canvas(l.w * k, l.h * k), off = Object.fromEntries(ADJUSTS.map((n) => [n, undefined]));
      compose(inner, [{ ...bare, ...off, mask: l.mask, nomask: l.nomask, x: l.w / 2, y: l.h / 2, rot: 0, fx: false, fy: false }], k);
      const a = (l.rot || 0) * Math.PI / 180, at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const x = i * (l.fx ? -1 : 1) * l.w / 2, y = j * (l.fy ? -1 : 1) * l.h / 2; return [l.x + x * Math.cos(a) - y * Math.sin(a), l.y + x * Math.sin(a) + y * Math.cos(a)]; });
      const id = crypto.randomUUID(); saved[id] = { at, l: Object.fromEntries(KEPT().filter((n) => l[n] !== undefined).map((n) => [n, l[n]])) };
      linked.push({ id, name: `${l.name}.png`, type: 'png ', creator: '8BIM', data: new Uint8Array(await (await toBlob(inner, 'image/png')).arrayBuffer()) });
      o.placedLayer = { id, placed: crypto.randomUUID(), type: 'raster', transform: at, nonAffineTransform: at, width: inner.width, height: inner.height, resolution: { value: 72, units: 'Density' } };
    }
    if (l.mask && !l.nomask && !soft && !live) { const show = { ...bare, type: 'fill', kind: 'solid', c: '#ffffff', mask: l.mask, rad: 0, ...Object.fromEntries(ADJUSTS.map((k) => [k, undefined])) }, mc = canvas(W, H), g = mc.getContext('2d'); if (l.type === 'image') { const a = assets.get(l.asset), white = canvas(a.w, a.h), z = white.getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, a.w, a.h); const id = putPic(white); compose(mc, [{ ...show, type: 'image', kind: undefined, asset: id, src: l.src }], 1); assets.delete(id); } else compose(mc, [show], 1); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; o.mask = { left: 0, top: 0, right: W, bottom: H, defaultColor: 0, canvas: mc }; }
    if (typed) o.text = await psTextData(l);
    const fx = psFx(l, l.type !== 'text' || typed); if (typed && l.box) { const under = canvas(W, H); compose(under, [{ ...bare, type: 'shape', kind: 'rect', w: l.w, h: l.h, c: l.boxc, rad: l.size * .1, sw: 0, grad: false }], 1); const q = anyBox(under); if (q) { const [bx, by, bX, bY] = q, part = canvas(bX - bx, bY - by); part.getContext('2d').drawImage(under, -bx, -by); const { text: _, ...plain1 } = o, outer = {}; for (const k of ['dropShadow', 'outerGlow']) if (fx[k]) { outer[k] = fx[k]; delete fx[k]; } to.push({ ...plain1, name: `${l.name} box`.slice(0, 60), left: bx, top: by, right: bX, bottom: bY, canvas: part, ...(Object.keys(outer).length ? { effects: outer } : {}) }); } }
    if (Object.keys(fx).length) o.effects = fx; to.push(o);
  }
  const all = canvas(W, H); compose(all, layers, 1); const buf = writePsd({ width: W, height: H, children: top, ...(linked.length ? { linkedFiles: linked } : {}), canvas: all, imageResources: { ...(Object.keys(saved).length ? { xmpMetadata: toXmp(saved) } : {}), gridAndGuidesInformation: { guides: lines.map(([a, v]) => ({ location: v, direction: a === 'x' ? 'vertical' : 'horizontal' })) } } }, { generateThumbnail: true }); return { blob: new Blob([buf], { type: 'image/vnd.adobe.photoshop' }), left };
}
const anyBox = (cv) => { const { width: w, height: h } = cv, d = cv.getContext('2d').getImageData(0, 0, w, h).data; let a = w, b = h, c1 = -1, e = -1; for (let y = 0, i = 3; y < h; y++) for (let x = 0; x < w; x++, i += 4) if (d[i]) { if (x < a) a = x; if (x > c1) c1 = x; if (y < b) b = y; if (y > e) e = y; } return c1 < 0 ? null : [a, b, c1 + 1, e + 1]; };
async function savePSD() { say('Saving PSD…', true); await new Promise((r) => setTimeout(r, 30)); try { const { blob, left } = await packPSD(); give(blob, title() + '.psd'); docs[di].safe = now; tabs(); say(left.size ? `Saved. ${[...left].slice(0, 3).join(', ')}` : 'Saved as PSD'); } catch (e) { console.warn(e); say('Could not save the PSD'); } }
