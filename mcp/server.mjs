#!/usr/bin/env node
// Imageworks MCP. Your AI talks to this; it drives Imageworks in a hidden browser on your computer.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, join, resolve, extname, basename, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { z } from 'zod';

const here = dirname(fileURLToPath(import.meta.url)), site = join(here, '..', 'public');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.woff2': 'font/woff2', '.ico': 'image/x-icon' };

async function serve() { // the editor's own files, to this computer only
  const s = createServer(async (req, res) => {
    const file = resolve(site, '.' + decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
    try { if (!file.startsWith(site + sep)) throw 0; const body = await readFile(file); res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'application/octet-stream' }).end(body); }
    catch { res.writeHead(404).end(); }
  });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok)); s.unref();
  return `http://127.0.0.1:${s.address().port}/`;
}
async function launch() { // whichever Chrome or Edge is already installed
  const own = process.env.IMAGEWORKS_BROWSER, tries = own ? [{ executablePath: own }] : [{ channel: 'chrome' }, { channel: 'msedge' }, {}];
  for (const t of tries) { try { return await chromium.launch(t); } catch {} }
  throw new Error('Could not start a browser. Install Google Chrome or Microsoft Edge, or set IMAGEWORKS_BROWSER to a Chromium program.');
}
let editor;
const start = () => (editor ||= (async () => {
  const [url, browser] = [await serve(), await launch()], page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  browser.on('disconnected', () => (editor = null));
  await page.goto(url); await page.addScriptTag({ path: join(here, 'page.js') });
  return page;
})().catch((e) => { editor = null; throw e; }));
const run = async (fn, arg) => (await start()).evaluate(([fn, arg]) => window.mcp[fn](...arg), [fn, arg]);

const path = (p) => resolve(p.replace(/^~(?=$|[\\/])/, homedir()));
async function picked(file) {
  const full = path(file), ext = extname(full).toLowerCase();
  if (!['.psd', '.psb', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg'].includes(ext)) throw new Error(`${file} is not an image or PSD`);
  return { data: (await readFile(full)).toString('base64'), mime: TYPES[ext] || '', fileName: basename(full) };
}
const say = (v) => ({ type: 'text', text: typeof v === 'string' ? v : JSON.stringify(v) });
const shot = async () => ({ type: 'image', data: await run('preview', []), mimeType: 'image/jpeg' });
let queue = Promise.resolve(); // one change at a time
const server = new McpServer({ name: 'imageworks', version: '0.1.0' }, { instructions: 'Makes thumbnails and other pictures in the Imageworks photo editor and saves them as an editable PSD and a PNG. Call guide first. Good looks like: every element, adjustment and effect shows on its own and can be switched on and off. Each thing a person might want to move or change on its own is its own layer (every word group, number, icon, arrow, panel and graph line). Photos keep their natural colour: a colour look, such as red, is its own layer above, in a blend mode. Effects are live settings (numbers, dither, breakUp, blur), never a picture of the effect, so they follow the photo when it moves or is resized; for a grid or dots that stay put while the subject moves under them, use a numbersOverlay or ditherOverlay layer. When you hand over, list each layer with its adjustments and effects. Never flatten a screen, app interface, chart, card or logo into one picture: rebuild it from rectangles, shapes, text and line layers, and put the parts of one object in a folder. Use a picture only for photographs, artwork and real logos, one per layer. If the person gives a reference picture, look at it yourself and rebuild its layout with layers. Imageworks cannot generate pictures: use the person\'s files, stock photos, shapes, emoji and text. Do not leave every layer on Normal: put light on separate layers in screen or color-dodge, shadows in multiply, and finish with a colour grade in overlay or soft-light (guide lists what each mode is for). Blur the background or foreground to push the subject forward. Check every preview for cut-off or overlapping text before saving.' });
const tool = (name, description, inputSchema, fn) => server.registerTool(name, { description, inputSchema }, (args) => (queue = queue.then(async () => {
  try { return { content: await fn(args) }; } catch (e) { return { isError: true, content: [say(e.message.replace(/^page\.evaluate: (Error: )?/, '').split('\n')[0])] }; }
})));

const num = z.number().optional(), str = z.string().optional(), yes = z.boolean().optional();
const props = {
  name: str, x: num.describe('centre, in pixels from the left'), y: num.describe('centre, in pixels from the top'), width: num, height: num, rotate: num.describe('degrees clockwise'), flip: yes, opacity: z.number().min(0).max(1).optional(), hidden: yes, blend: z.enum(['source-over', 'multiply', 'darken', 'color-burn', 'screen', 'lighten', 'color-dodge', 'lighter', 'overlay', 'soft-light', 'hard-light', 'difference', 'exclusion', 'hue', 'saturation', 'color', 'luminosity']).optional().describe('blend mode. Light and glows: screen, lighter, color-dodge. Shadows: multiply, color-burn. Grading: overlay, soft-light, color. source-over is Normal'),
  blur: num.describe('Gaussian blur radius in pixels, for depth. Stays adjustable in the PSD; 0 turns it off'), clip: yes.describe('show only where the layer below has pixels. To colour a cut-out photo, clip a grey rect with blend saturation above it, then a coloured rect with blend multiply'),
  numbers: z.object({ on: yes, cellSize: num.describe('pixels, default 48'), startsAt: num.describe('0-100, percent of the width where the numbers begin; 50 gives a half photo, half numbers split'), grey: yes.describe('false keeps each cell in its own colour') }).optional().describe('effect: the layer as a grid of cells, each showing its brightness 0-255, like a computer reading the picture. on:false switches it off and keeps its settings. Stays switchable when an image is saved as PSD and reopened in Imageworks'),
  lineHalftone: z.object({ on: yes, lineSpacing: num.describe('pixels between rows, 3-60, default 14'), contrast: num.describe('0-100, default 20'), whiteLines: yes, noBackground: yes.describe('lines only, see-through between') }).optional().describe('rows of lines that thicken with darkness'),
  halftone: z.object({ on: yes, dotSize: num.describe('pixels between dots, 3-60, default 10'), angle: num.describe('0-90, default 45'), startsAt: num.describe('0-100, percent of the width where it begins'), grey: yes.describe('false keeps colour') }).optional().describe('printed halftone dots'),
  engraving: z.object({ on: yes, lineSpacing: num.describe('pixels between hatch lines, 3-40, default 7'), outlines: num.describe('0-100, default 60'), shading: num.describe('0-100, default 60') }).optional().describe('redraws the layer as fine white lines on ink black'),
  dither: z.object({ on: yes, blockSize: num.describe('pixels, 1-40, default 4; smaller is finer'), startsAt: num.describe('0-100, percent of the width where it begins'), grey: yes.describe('false dithers each colour channel instead of black and white') }).optional().describe('effect: ordered dithering. on:false switches it off and keeps its settings'),
  breakUp: z.object({ on: yes, distance: num.describe('how far pieces fly, in pixels, default 160'), pieceSize: num.describe('pixels, default 40'), startsAt: num.describe('0-100, percent of the width where breaking begins, default 40') }).optional().describe('effect: the right side of the layer breaks into pieces that drift away; best on a cut-out. on:false switches it off'),
  color: str.describe('#rrggbb'), color2: str, text: str, size: num.describe('text height in pixels'), font: str, align: z.enum(['left', 'center', 'right']).optional(), maxWidth: num.describe('wraps text at this width'), lineHeight: num, letterSpacing: num, caps: yes, italic: yes, boxColor: str.describe('a box behind the text; empty removes it'),
  highlights: z.array(z.object({ words: z.string(), color: str, scale: num, font: str })).optional().describe('style particular words inside a text layer'),
  outline: num.describe('outline width in pixels'), outlineColor: str,
  shadow: z.object({ opacity: num, blur: num, distance: num, angle: num, color: str }).optional().describe('opacity is 0-100'),
  glow: z.object({ size: num, strength: num, color: str }).optional(),
  adjust: z.object({ brightness: num, contrast: num, saturation: num, warmth: num, vibrance: num }).optional().describe('about -100 to 100. Adjusted text is saved in the PSD as pixels, so avoid it on text'),
  cutout: yes.describe('remove the background of an image; kept as a mask you can edit'), cornerRadius: num, label: str.describe('words on a badge-like shape'), lineWidth: num, angle: num.describe('background fill direction'), amount: num.describe('background fill strength 0-100'), spread: num.describe('background fill size 0-100'),
};
const added = z.object({ look: z.enum(['filmDust', 'filmScratches', 'filmWear', 'crumpled', 'oldPage', 'splatter', 'grime', 'dust', 'scratches', 'creases', 'paper', 'stains', 'leak', 'scan', 'frame']).optional().describe('which overlay, for kind overlay: worn, retro and archive looks laid over what is below'), kind: z.enum(['overlay', 'background', 'photo', 'image', 'emoji', 'text', 'shape', 'line', 'numbersOverlay', 'ditherOverlay', 'halftoneOverlay', 'lineHalftoneOverlay', 'engravingOverlay', 'breakUpOverlay']).describe('The Overlay kinds are layers that redraw whatever is below them in that style, fixed to the page, so moving or resizing what is underneath updates them. Set them with numbers{}, dither{}, halftone{}, engraving{} or breakUp{}; hidden switches them off'), folder: str.describe('put it in a folder of this name, so related layers move together'), points: z.array(z.array(z.number()).length(2)).optional().describe('for line: [x, y] pixel positions in order, such as a graph'), areaColor: str.describe('for line: shade the area under it in this colour'), fill: str.describe('for background'), stock: str.describe('for photo'), file: str.describe('for image: a path on this computer'), cover: yes.describe('for image: fill width x height (default the whole canvas), cropping the edges'), emoji: str, shape: str, ...props });
const withFiles = async (l) => { if (l.kind !== 'image') return l; if (!l.file) throw new Error('Image layers need a file'); const { data, mime, fileName } = await picked(l.file); return { ...l, data, mime, fileName: fileName.replace(/\.\w+$/, '') }; };
const after = async (info) => [say(info), await shot()];

tool('guide', 'The fonts, shapes, background fills, stock photos, emoji and blend modes you can use.', {}, async () => [say(await run('options', []))]);
tool('new_design', 'Start an empty design. A YouTube thumbnail is 1920x1080, a Short 1080x1920, a square 1080x1080.', { width: z.number().int().min(16).max(8000).default(1920), height: z.number().int().min(16).max(8000).default(1080), name: z.string().default('thumbnail') }, async (a) => [say(await run('newDesign', [a]))]);
tool('open_file', 'Open a PSD or picture from this computer to edit it.', { file: z.string() }, async ({ file }) => after(await run('openFile', [await picked(file)])));
tool('add_layers', 'Add layers on top, listed bottom first. Returns their ids, where everything is, and a preview.', { layers: z.array(added).min(1) }, async ({ layers }) => after(await run('add', [await Promise.all(layers.map(withFiles))])));
tool('update_layers', 'Change existing layers by id. Only what you give changes.', { layers: z.array(z.object({ id: z.string(), ...props })).min(1) }, async ({ layers }) => after(await run('update', [layers])));
tool('remove_layers', 'Delete layers by id.', { ids: z.array(z.string()).min(1) }, async ({ ids }) => after(await run('remove', [ids])));
tool('move_layer', 'Change the stacking order. position 0 is the bottom.', { id: z.string(), position: z.number().int() }, async ({ id, position }) => after(await run('move', [id, position])));
tool('list_layers', 'The layers in the current design.', {}, async () => [say(await run('list', []))]);
tool('preview', 'Look at the design as it is now.', {}, async () => [await shot()]);
tool('save', 'Save the design as an editable PSD and a PNG.', { folder: z.string().describe('a folder on this computer'), name: z.string().default('thumbnail'), overwrite: z.boolean().default(false) }, async ({ folder, name, overwrite }) => {
  const dir = path(folder), safe = basename(name).replace(/\.(psd|png)$/i, '') || 'thumbnail', files = { psd: join(dir, safe + '.psd'), png: join(dir, safe + '.png') };
  if (!overwrite) for (const f of Object.values(files)) if (await access(f).then(() => true, () => false)) throw new Error(`${f} already exists. Use another name, or set overwrite if the person wants it replaced.`);
  const out = await run('save', []); await mkdir(dir, { recursive: true });
  await writeFile(files.psd, Buffer.from(out.psd, 'base64')); await writeFile(files.png, Buffer.from(out.png, 'base64'));
  return [say({ saved: files, ...(out.notes.length ? { notes: out.notes } : {}) })];
});

await server.connect(new StdioServerTransport());
process.stdin.on('end', async () => { await editor?.then((p) => p.context().browser().close()).catch(() => {}); process.exit(0); });
