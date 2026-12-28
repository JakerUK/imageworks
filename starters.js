// Ready-made layouts. Each is a function, so every use gets its own copy. Photos are empty slots until filled.
const fill = (kind, o = {}) => ({ type: 'fill', name: FILLS[kind][0], x: W / 2, y: H / 2, w: W, h: H, sz: 50, amt: 50, ang: 0, c: '#ffffff', c2: '#000000', ...FILLS[kind][2], kind, lock: true, ...o });
const text = (t, x, y, size, o = {}) => ({ type: 'text', name: t.replace(/[*\n]/g, ' ').trim().slice(0, 24), text: t, x, y, size, font: 'montserrat', c: '#ffffff', hic: '#ffd92e', c2: '#ff8a00', boxc: '#ff3b3b', align: 'center', lh: 1.02, ls: 0, caps: true, ol: 0, olc: '#000000', ...o });
const shape = (kind, x, y, o = {}) => { const s = SHAPES[kind]; return { type: 'shape', kind, name: s[0], x, y, w: s[2], h: s[3], c: s[5] || '#ffffff', c2: s[7] || '#ffffff', gradc: '#ff8a00', sw: s[4] === 'line' ? s[6] || 24 : 0, ol: 0, olc: '#000000', ...o }; };
const slot = (kind, x, y, w, h, o = {}) => ({ type: 'image', slot: kind, name: kind === 'person' ? 'Your photo' : kind === 'app' ? 'Icon' : 'Picture', x, y, w, h, rad: kind === 'app' ? w * .22 : 0, ol: 0, olc: '#ffffff', ...o });
const drop = { sh: 55, shb: 40, shd: 16, shc: '#000000' }, edge = { ol: 14, olc: '#000000' };
const STARTERS = [
  ['Old to new', () => [
    fill('radial', { c: '#26262b', c2: '#111113', sz: 55 }),
    slot('app', 375, 740, 215, 215, { rot: 16, tint: '#7fb4ff', tint2: '#2f7bff', ...drop }), shape('cross', 498, 665, { w: 62, h: 62 }),
    slot('app', 240, 540, 235, 235, { rot: -20, tint: '#ffffff', tint2: '#cfcad8', ...drop }), shape('cross', 318, 408, { w: 72, h: 72 }),
    slot('app', 510, 460, 300, 300, { rot: 9, tint: '#f4f1fa', tint2: '#c9c4d4', ...drop }), shape('cross', 682, 345, { w: 88, h: 88 }),
    shape('loop', 880, 530, { w: 330, h: 150, sw: 18 }),
    slot('app', 1455, 445, 650, 650, { rot: 3, tint: '#ffe75a', tint2: '#ffc800', gl: 70, glc: '#ffd92e', gls: 55 }), shape('tick', 1745, 150, { w: 150, h: 150 }),
    text("It's *free*", 960, 945, 200, edge)]],
  ['Big words, your face', () => [
    fill('linear', { c: '#12071f', c2: '#5b1fb0', ang: 20 }), fill('glow', { x: 1430, y: 560, w: 1500, h: 1500, c: '#c57bff', amt: 90 }), fill('dots', { c: '#000000', amt: 30, ang: 200 }),
    slot('person', 1450, 610, 860, 960, { ol: 12, sh: 60, shb: 60, shd: 0, shc: '#000000' }),
    text('This\nchanged\n*everything*', 490, 500, 200, { font: 'anton', align: 'left', lh: 1.13, hic: '#ffd92e', sh: 60, shb: 24, shd: 10, shc: '#000000' })]],
  ['Before and after', () => [
    fill('solid', { c: '#0d0d10' }),
    slot('photo', 475, 540, 950, 1080, { tint: '#8c8c96', tint2: '#4a4a52', sa: -70, br: -20 }), slot('photo', 1445, 540, 950, 1080, { tint: '#ffd37a', tint2: '#ff7a3d', sa: 20, br: 6 }),
    shape('rect', 960, 540, { w: 18, h: 1080, c: '#ffffff' }), fill('fade', { amt: 80, sz: 45 }),
    text('Before', 475, 935, 150, { font: 'anton', c: '#ffffff', ...edge }), text('After', 1330, 935, 150, { font: 'anton', c: '#ffd92e', ...edge }),
    shape('ellipse', 960, 500, { w: 190, h: 190, ...drop }), shape('straight', 960, 500, { w: 96, h: 40, c: '#111111', sw: 20 })]],
  ['Versus', () => [
    fill('solid', { c: '#c4152d' }), shape('slant', 1500, 540, { w: 1400, h: 1300, c: '#1447d8', name: 'Blue side' }), fill('rays', { amt: 16 }), fill('vignette', { amt: 65 }),
    slot('person', 430, 610, 760, 940, { ol: 12, ...drop }), slot('person', 1490, 610, 760, 940, { ol: 12, ...drop }),
    shape('burst', 960, 540, { w: 460, h: 460, c: '#ffd92e', rot: 8, ...drop }), text('VS', 960, 545, 210, { font: 'anton', c: '#111111', rot: -6 })]],
  ['Number list', () => [
    fill('linear', { c: '#ffd92e', c2: '#ff9d00', ang: 60 }), fill('rays', { amt: 26 }), fill('dots', { amt: 14, c: '#7a3b00', ang: 320 }),
    text('7', 300, 520, 940, { font: 'anton', c: '#111111', lh: .95 }), text('tools I use\n*every day*', 1200, 330, 160, { font: 'archivo', align: 'left', c: '#111111', hic: '#d4001a' }),
    slot('app', 860, 760, 290, 290, { rot: -8, ...drop }), slot('app', 1210, 745, 290, 290, { rot: 4, tint: '#7fb4ff', tint2: '#2f7bff', ...drop }), slot('app', 1560, 735, 290, 290, { rot: 11, tint: '#ff9db8', tint2: '#ff3b6b', ...drop })]],
  ['Show the screen', () => [
    fill('linear', { c: '#0b1026', c2: '#1f3fae', ang: 50 }), fill('grid', { amt: 9 }), fill('glow', { x: 1200, y: 520, w: 1900, h: 1500, c: '#4d8dff', amt: 60 }),
    slot('photo', 1240, 480, 1180, 700, { rot: -4, rad: 28, tint: '#f1f3fb', tint2: '#c4cce4', sh: 70, shb: 90, shd: 30, shc: '#000000' }),
    shape('ring', 1500, 400, { w: 380, h: 240, sw: 20, rot: -4 }), shape('swoop', 1060, 640, { w: 480, h: 280, c: '#ffd92e', sw: 26, solid: true }),
    text('Click\n*this*', 330, 480, 260, { font: 'anton', lh: 1.12, ...edge })]],
  ['Price drop', () => [
    fill('radial', { c: '#0f3d2a', c2: '#04110b', sz: 50 }), fill('glow', { x: 1370, y: 500, w: 1500, h: 1300, c: '#22e07a', amt: 60 }),
    text('$144', 410, 480, 290, { font: 'archivo', c: '#a7b5ad' }), shape('strike', 410, 480, { w: 720, h: 180, sw: 34 }),
    shape('block', 900, 480, { w: 170, h: 150, c: '#ffffff' }), text('$0', 1440, 480, 600, { font: 'archivo', c: '#35f08f', gl: 60, glc: '#22e07a', gls: 70 }),
    text('No catch', 960, 930, 150, { font: 'archivo', box: true, boxc: '#ffffff', c: '#07170f', rot: -2 })]],
  ['One thing, glowing', () => [
    fill('radial', { c: '#1c1230', c2: '#050507', sz: 45 }), fill('smoke', { c: '#7a3cff', amt: 40 }), fill('glow', { x: 960, y: 470, w: 1500, h: 1300, c: '#a64dff', amt: 85 }),
    slot('app', 960, 450, 520, 520, { tint: '#d9a8ff', tint2: '#8f2ff0', gl: 90, glc: '#c57bff', gls: 80 }), text('Finally.', 960, 905, 190, { font: 'geist', caps: false, ls: -4 }), fill('vignette', { amt: 60 })]],
  ['The mystery', () => [
    fill('radial', { c: '#5a0d12', c2: '#080304', sz: 48 }), fill('smoke', { c: '#ff3b3b', amt: 30 }), slot('person', 960, 610, 800, 940, { br: -30 }),
    shape('question', 330, 480, { w: 300, h: 470, rot: -12, ...edge }), shape('question', 1600, 480, { w: 300, h: 470, rot: 12, ...edge }),
    fill('fade', { amt: 85, sz: 40 }), fill('vignette', { amt: 80, sz: 30 }), text('Nobody knows *why*', 960, 930, 175, { font: 'anton', ...edge })]],
  ['Photo and caption', () => [
    slot('photo', 960, 540, 1920, 1080, { tint: '#ffb27a', tint2: '#5b2a94', cl: 30, sa: 15, lock: false }), fill('fade', { amt: 90, sz: 60, ang: 180, name: 'Darken left' }), fill('vignette', { amt: 50 }),
    text('I tried it', 590, 480, 150, { font: 'archivo', box: true, boxc: '#ffffff', c: '#111111', align: 'left', rot: -3 }), text('for 30 days', 690, 665, 150, { font: 'archivo', box: true, boxc: '#ff3b3b', align: 'left', rot: -3 })]],
  ['Rough and hand-made', () => [
    fill('solid', { c: '#f4efe4' }), fill('grain', { amt: 35, blend: 'multiply' }), slot('photo', 1350, 540, 860, 780, { rot: 4, ol: 26, tint: '#b9d9c4', tint2: '#4b8f6a', ...drop, sh: 35 }),
    text('I built\nmy own', 440, 400, 200, { font: 'marker', caps: false, c: '#1b1b1b', lh: 1.05 }), shape('underline', 450, 640, { w: 600, h: 70, c: '#ff3b3b', sw: 18 }), shape('curve', 700, 850, { w: 260, h: 150, c: '#1b1b1b', sw: 18, rot: -70 })]],
  ['Blank', () => [fill('solid', { c: '#141414' })]],
];
