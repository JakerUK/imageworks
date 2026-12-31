// Drives the server the way an AI would: build, change, save, reopen.
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import assert from 'node:assert/strict';
import { writeFileSync, mkdtempSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = process.argv[2] || mkdtempSync(join(tmpdir(), 'iw-')), stock = new URL('../public/stock/mountain.webp', import.meta.url).pathname;
const client = new Client({ name: 'test', version: '1' });
await client.connect(new StdioClientTransport({ command: process.execPath, args: [new URL('server.mjs', import.meta.url).pathname], env: process.env }));
const call = async (name, args = {}, fails = false) => {
  const r = await client.callTool({ name, arguments: args }, undefined, { timeout: 120000 }), t = r.content.find((c) => c.type === 'text')?.text;
  assert.equal(!!r.isError, fails, `${name}: ${t}`); const img = r.content.find((c) => c.type === 'image'); if (img) writeFileSync(join(out, 'preview.jpg'), Buffer.from(img.data, 'base64'));
  return fails ? t : t && JSON.parse(t);
};
assert.equal((await client.listTools()).tools.length, 10);
assert.match(await call('list_layers', {}, true), /no design/i);
assert.ok((await call('guide')).fonts.anton);
await call('new_design', { name: 'test' });
const made = await call('add_layers', { layers: [
  { kind: 'image', file: stock, cover: true },
  { kind: 'background', fill: 'fade', color: '#000000', angle: 180, amount: 85, spread: 70 },
  { kind: 'text', text: 'I CLIMBED IT\nIN 30 DAYS', font: 'anton', size: 190, align: 'left', x: 620, y: 420, outline: 8, outlineColor: '#000000', shadow: { opacity: 70, blur: 24, distance: 16 }, highlights: [{ words: '30 DAYS', color: '#ffd92e' }] },
  { kind: 'shape', shape: 'fat', x: 1280, y: 700, width: 320, height: 290, rotate: 20 },
  { kind: 'text', text: 'NO ROPES', font: 'montserrat', size: 80, boxColor: '#e11d48', x: 330, y: 800 },
] });
assert.equal(made.added.length, 5);
const title = made.added[2];
const changed = await call('update_layers', { layers: [{ id: title, text: 'I CLIMBED IT\nIN 7 DAYS', highlights: [{ words: '7 DAYS', color: '#ffd92e' }] }] });
assert.match(changed.layersBottomToTop.find((l) => l.id === title).text, /7 DAYS/);
assert.match(await call('add_layers', { layers: [{ kind: 'emoji', emoji: 'fire' }, { kind: 'text', text: 'x', font: 'nope' }] }, true), /No font/);
assert.equal((await call('list_layers')).layersBottomToTop.length, 5, 'a failed add leaves nothing behind');
const extra = await call('add_layers', { layers: [{ kind: 'emoji', emoji: 'fire', x: 1700, y: 200, width: 220 }] });
await call('remove_layers', { ids: extra.added });
const saved = await call('save', { folder: out, name: 'test' });
assert.ok(statSync(saved.saved.psd).size > 1e5 && statSync(saved.saved.png).size > 1e5);
assert.match(await call('save', { folder: out, name: 'test' }, true), /already exists/);
const again = await call('open_file', { file: saved.saved.psd });
assert.equal(again.layersBottomToTop.filter((l) => l.type === 'text').length, 2, 'text is still text after reopening');
// blend modes and blur, kept through the PSD
const glow = await call('add_layers', { layers: [{ kind: 'shape', shape: 'ellipse', color: '#b57aff', width: 500, height: 500, blend: 'screen', blur: 40 }] });
const soft = await call('save', { folder: out, name: 'soft' });
const back = (await call('open_file', { file: soft.saved.psd })).layersBottomToTop.at(-1);
assert.deepEqual([back.blend, back.blur], ['screen', 40], 'blend and blur survive the PSD');
const off = await call('update_layers', { layers: [{ id: back.id, blur: 0 }] });
assert.equal(off.layersBottomToTop.at(-1).blur, undefined);
// a graph is its own movable layer, and related parts sit in a folder
await call('new_design', { name: 'graph' });
const graph = await call('add_layers', { layers: [
  { kind: 'shape', shape: 'rect', folder: 'Card', width: 800, height: 600 },
  { kind: 'line', folder: 'Card', points: [[700, 700], [900, 600], [1200, 400]], lineWidth: 10, color: '#0f9d4a', areaColor: '#0f9d4a' },
] });
const [card, plot, folder] = graph.layersBottomToTop;
assert.deepEqual([folder.type, card.folder, plot.folder, plot.box], ['group', folder.id, folder.id, [690, 390, 1210, 710]]);
const moved = await call('update_layers', { layers: [{ id: plot.id, x: 500, color: '#ff0000' }] });
assert.deepEqual(moved.layersBottomToTop[1].box, [240, 390, 760, 710]);
assert.deepEqual(moved.layersBottomToTop[0].box, card.box, 'the card stays put');
const graphFile = await call('save', { folder: out, name: 'graph' });
assert.equal((await call('open_file', { file: graphFile.saved.psd })).layersBottomToTop.length, 3, 'layers and folder survive the PSD');
// background removal on a picture
await call('new_design', { name: 'cut' });
const cut = await call('add_layers', { layers: [{ kind: 'image', file: stock, cutout: true }] });
assert.ok(cut.layersBottomToTop[0].masked);
await call('open_file', { file: '/etc/passwd' }, true);
console.log('All checks passed. Files are in', out);
await client.close();
