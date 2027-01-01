// Runs inside Imageworks. Turns the AI's plain requests into the editor's own layers.
window.mcp = (() => {
  const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const base64 = async (blob) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.readAsDataURL(blob); });
  const must = (v, what) => { if (!v) throw new Error(what); return v; };
  let open = false;
  const need = () => must(open, 'There is no design yet. Call new_design or open_file first.');
  const find = (id) => must(layers.find((l) => l.id === id), `There is no layer with id ${id}. Call list_layers.`);
  const load = async (url) => addAsset(await (await fetch(url)).blob());

  // a graph or freehand line as its own layer, boxed tightly so it can be moved and resized; the shading under it travels with it
  function line({ points, lineWidth = 8, color = '#ffffff', areaColor }) {
    must(points?.length > 1, 'A line needs at least two points');
    const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), left = Math.min(...xs) - lineWidth, top = Math.min(...ys) - lineWidth;
    const w = Math.max(...xs) + lineWidth - left, h = Math.max(...ys) + lineWidth - top, at = points.map(([x, y]) => [x - left, y - top]), p = at.flatMap((q) => [...q, ...q, ...q]), strokes = []; // each point three times: the editor smooths strokes, and a graph needs sharp corners
    if (areaColor) {
      const cv = canvas(w, h), g = cv.getContext('2d'), floor = h - lineWidth, asset = 'a' + newId();
      g.fillStyle = areaColor; g.globalAlpha = .2; g.beginPath(); g.moveTo(at[0][0], floor);
      for (const [x, y] of at) g.lineTo(x, y);
      g.lineTo(at.at(-1)[0], floor); g.fill();
      assets.set(asset, { img: cv, w: cv.width, h: cv.height, blob: null }); strokes.push({ fill: asset });
    }
    strokes.push({ p, s: lineWidth, c: color });
    return drawing('Line', { x: left + w / 2, y: top + h / 2, w, h, W: w, H: h, strokes });
  }
  function intoFolder(l, name) { // a folder sits just above what is in it
    let g = layers.find((q) => q.type === 'group' && q.name === name);
    if (!g) layers.push((g = { type: 'group', id: newId(), name }));
    l.in = g.id; layers.splice(layers.indexOf(g), 0, l);
  }
  async function create(q) {
    const id = newId(), mid = { x: W / 2, y: H / 2 };
    if (q.kind === 'background') { must(FILLS[q.fill || 'solid'], `No fill called ${q.fill}`); return { ...fill(q.fill || 'solid'), id, lock: false }; }
    if (q.kind === 'overlay') { must(OVERLAYS[q.look], `No overlay called ${q.look}`); return { ...fill('overlay', { ...overlayOf(q.look), lock: false }), id }; }
    if (q.kind === 'text') return { ...text(must(q.text, 'Text layers need text'), mid.x, mid.y, q.size || Math.round(H / 8), { c: '#ffffff', align: 'center' }), id };
    if (q.kind === 'shape') { must(SHAPES[q.shape], `No shape called ${q.shape}`); return { ...shape(q.shape, mid.x, mid.y), id }; }
    if (q.kind === 'line') return { ...line(q), id };
    const over = { numbersOverlay: 'num', ditherOverlay: 'dit', halftoneOverlay: 'ht', lineHalftoneOverlay: 'ln', engravingOverlay: 'eng', breakUpOverlay: 'brk' }[q.kind]; if (over) { const l = { type: 'adjust', of: 'stylise', id, name: FX[over][0], ...mid, w: W, h: H }; fxOn(l, over); return l; }
    let asset, name, cover1 = false;
    if (q.kind === 'photo') { must(STOCK[q.stock], `No stock photo called ${q.stock}`); asset = await load(`stock/${q.stock}.webp`); name = STOCK[q.stock]; cover1 = true; }
    else if (q.kind === 'emoji') { must(EMOJI.includes(q.emoji), `No emoji called ${q.emoji}`); asset = await load(`emoji/${q.emoji}.svg`); name = q.emoji.replaceAll('-', ' '); }
    else if (q.kind === 'image') { asset = await addAsset(new Blob([bytes(must(q.data, 'Image layers need a file'))], { type: q.mime })); name = q.fileName; }
    else throw new Error(`Unknown kind ${q.kind}`);
    const a = assets.get(asset), k = q.kind === 'emoji' ? 380 / Math.max(a.w, a.h) : Math.min(1, W / a.w, H / a.h);
    const l = { type: 'image', id, name, asset, src: [0, 0, a.w, a.h], ...mid, w: a.w * k, h: a.h * k, rad: 0, ol: 0, olc: '#ffffff' };
    if (cover1 || q.cover) { l.w = q.width || W; l.h = q.height || H; cover(l); }
    return l;
  }

  async function apply(l, q) {
    if (q.name !== undefined) l.name = q.name.slice(0, 60);
    const set = (from, to, l1 = l) => { if (q[from] !== undefined) l1[to] = q[from]; };
    set('opacity', 'op'); set('hidden', 'hide'); set('clip', 'clip'); set('rotate', 'rot'); set('flip', 'fx'); set('outline', 'ol'); set('outlineColor', 'olc');
    if (q.blur !== undefined) { if (q.blur) l.bl = q.blur; else if (l.bl) { l.off = { ...l.off, bl: l.bl }; l.bl = 0; } }
    for (const [from, k, keys] of [['lineHalftone', 'ln', { lineSpacing: 'ln', contrast: 'lnc', whiteLines: 'lnw', noBackground: 'lnt' }], ['halftone', 'ht', { dotSize: 'ht', angle: 'hta', startsAt: 'htf', grey: 'htg' }], ['engraving', 'eng', { lineSpacing: 'eng', outlines: 'engo', shading: 'engs' }], ['dither', 'dit', { blockSize: 'dit', startsAt: 'ditf', grey: 'ditg' }], ['numbers', 'num', { cellSize: 'num', startsAt: 'numf', grey: 'numg' }], ['breakUp', 'brk', { distance: 'brk', pieceSize: 'brks', startsAt: 'brkf' }]]) { const v = q[from]; if (!v) continue; if (v.on === false) { fxOff(l, k); continue; } fxOn(l, k); for (const [a, b] of Object.entries(keys)) if (v[a] !== undefined) l[b] = v[a]; }
    if (q.blend !== undefined) { must(BLENDS.some(([b]) => b === q.blend), `No blend mode called ${q.blend}`); l.blend = q.blend === 'source-over' ? undefined : q.blend; }
    if (q.shadow) { const s = q.shadow; Object.assign(l, { sh: s.opacity ?? 60, shb: s.blur ?? 20, shd: s.distance ?? 14, sha: s.angle ?? 90, shc: s.color ?? '#000000' }); }
    if (q.glow) Object.assign(l, { gl: q.glow.size ?? 20, gls: q.glow.strength ?? 80, glc: q.glow.color ?? '#ffffff' });
    if (q.adjust) for (const [from, to] of [['brightness', 'br'], ['contrast', 'co'], ['saturation', 'sa'], ['warmth', 'te'], ['vibrance', 'vi']]) if (q.adjust[from] !== undefined) l[to] = q.adjust[from];
    if (l.type === 'draw' && q.color !== undefined) l.strokes = l.strokes.map((s) => (s.p ? { ...s, c: q.color } : s));
    if (l.type === 'group') return;
    if (l.type === 'text') {
      if (q.text !== undefined) { if (q.text !== l.text) delete l.runs; l.text = q.text; if (q.name === undefined) l.name = q.text.replace(/\s+/g, ' ').slice(0, 60); }
      if (q.font !== undefined) { must(FONTS[q.font], `No font called ${q.font}`); l.font = q.font; }
      set('size', 'size'); set('color', 'c'); set('align', 'align'); set('lineHeight', 'lh'); set('letterSpacing', 'ls'); set('caps', 'caps'); set('italic', 'i'); set('maxWidth', 'wrap');
      if (q.boxColor !== undefined) { l.box = !!q.boxColor; if (q.boxColor) l.boxc = q.boxColor; }
      if (q.highlights) { const st = chars(l).map(() => PLAIN); for (const h of q.highlights) { let at = l.text.indexOf(h.words); must(at >= 0, `"${h.words}" is not in the text`); for (; at >= 0; at = l.text.indexOf(h.words, at + h.words.length)) for (let i = at; i < at + h.words.length; i++) st[i] = { ...(h.color ? { c: h.color } : {}), ...(h.scale ? { z: h.scale } : {}), ...(h.font ? { font: h.font } : {}) }; } keepRuns(l, st); }
      for (const f of fontsOf(l)) if (FONTS[f] && !loaded.has(f)) { await document.fonts.load(`${FONTS[f][1]} 40px "${FONTS[f][0]}"`).catch(() => {}); loaded.add(f); fontTick++; }
      fitText(l);
    } else if (l.type === 'fill') {
      set('color', 'c'); set('color2', 'c2'); set('angle', 'ang'); set('amount', 'amt'); set('spread', 'sz');
    } else {
      if (l.type === 'shape') { set('color', 'c'); set('color2', 'c2'); set('label', 'label'); set('lineWidth', 'sw'); set('cornerRadius', 'rad'); }
      else set('cornerRadius', 'rad');
      const w = q.width, h = q.height;
      if (w !== undefined || h !== undefined) { const r = l.w / l.h; l.w = w ?? (l.type === 'shape' ? l.w : h * r); l.h = h ?? (l.type === 'shape' ? l.h : w / r); if (l.type === 'image' && w !== undefined && h !== undefined) cover(l); }
    }
    set('x', 'x'); set('y', 'y');
    if (q.cutout !== undefined) {
      must(l.type === 'image', 'Only an image can be cut out');
      if (q.cutout) { const m = await findSubject(assets.get(l.asset)), id = 'm' + newId(); assets.set(id, { img: m, w: m.width, h: m.height }); l.mask = id; delete l.nomask; } else delete l.mask;
    }
  }

  const settle = async () => { await needFonts(); layers.forEach((l) => l.type === 'text' && fitText(l)); commit(); refresh(); };
  const describe = () => ({ width: W, height: H, layersBottomToTop: layers.map((l) => ({ id: l.id, type: l.type, name: l.name, ...(l.type === 'group' ? {} : { box: bounds(l).map(Math.round) }), ...(l.type === 'text' ? { text: l.text, font: l.font, size: Math.round(l.size) } : {}), ...(l.hide ? { hidden: true } : {}), ...(l.blend ? { blend: l.blend } : {}), ...(l.bl ? { blur: l.bl } : {}), ...(l.num ? { numbers: l.num } : {}), ...(l.dit ? { dither: l.dit } : {}), ...(l.brk ? { breakUp: l.brk } : {}), ...(l.op < 1 ? { opacity: l.op } : {}), ...(l.mask ? { masked: true } : {}), ...(l.in ? { folder: l.in } : {}) })) });
  const picture = (max, type) => { const k = Math.min(1, max / Math.max(W, H)), cv = canvas(W * k, H * k); compose(cv, layers, k); return cv.toDataURL(type, .85).split(',')[1]; };

  return {
    options: () => ({ fonts: Object.fromEntries(Object.entries(FONTS).map(([k, v]) => [k, v[0]])), shapes: Object.keys(SHAPES), fills: Object.keys(FILLS), stockPhotos: STOCK, emoji: EMOJI, blendModes: BLENDS.map(([b]) => b), usingBlendModes: {
      screen: 'glows, light rays, sparks, flames on black', lighter: 'Add: the hottest core of a glow', 'color-dodge': 'intense hits of light on what is underneath',
      multiply: 'shadows, and colouring a light or grey picture', darken: 'keeps only what is darker', 'color-burn': 'deep, rich shadows',
      overlay: 'punchy contrast and colour grading, vignettes', 'soft-light': 'gentle grading and texture', 'hard-light': 'harsh, strong grading',
      color: 'recolour while keeping light and shade', hue: 'shift hue only', saturation: 'a grey layer clipped above removes colour', luminosity: 'take light and shade, keep the colour below',
      difference: 'inverted, glitchy looks', exclusion: 'a softer difference', 'source-over': 'Normal', lighten: 'keeps only what is lighter' } }),
    async newDesign({ width, height, name }) { await begun; newDoc({ name, W: width, H: height, layers: [] }); leaveHome(); open = true; return describe(); },
    async openFile({ data, mime, fileName }) {
      await begun; const before = docs[di], f = new File([bytes(data)], fileName, { type: mime });
      await (/\.ps[db]$/i.test(fileName) ? openPSD : openPicture)(f);
      must(docs[di] !== before, $('note').textContent || 'Could not open that file');
      const notes = [...document.querySelectorAll('#sheet[open] li')].map((e) => e.textContent); if (sheet.open) sheet.close();
      leaveHome(); open = true; await settle(); return { ...describe(), ...(notes.length ? { changedOnOpening: notes } : {}) };
    },
    async add(list1) { need(); const added = []; try { for (const q of list1) { const l = await create(q); await apply(l, q); if (q.folder) intoFolder(l, q.folder); else layers.push(l); added.push(l.id); } } catch (e) { layers = layers.filter((l) => !added.includes(l.id) && (l.type !== 'group' || layers.some((m) => m.in === l.id && !added.includes(m.id)))); throw e; } await settle(); return { added, ...describe() }; },
    async update(list1) { need(); const was = JSON.stringify(layers); try { for (const q of list1) await apply(find(q.id), q); } catch (e) { layers = JSON.parse(was); throw e; } await settle(); return describe(); },
    async remove(ids) { need(); ids.forEach(find); layers = layers.filter((l) => !ids.includes(l.id) && !ids.includes(l.in)); await settle(); return describe(); },
    async move(id, to) { need(); const l = find(id); layers.splice(layers.indexOf(l), 1); layers.splice(Math.max(0, Math.min(layers.length, to)), 0, l); await settle(); return describe(); },
    list: () => { need(); return describe(); },
    preview: async () => { need(); await needFonts(); return picture(1280, 'image/jpeg'); },
    async save() { need(); await needFonts(); const png = picture(Math.max(W, H), 'image/png'), { blob, left } = await packPSD(); return { png, psd: await base64(blob), notes: [...left] }; },
  };
})();
