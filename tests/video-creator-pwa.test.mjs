import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const publicDir = new URL('../public/', import.meta.url);
const appDir = new URL('../public/nuika-video-creator/', import.meta.url);
const read = (file) => readFileSync(new URL(file, appDir), 'utf8');

test('la PWA tiene ruta propia sin archivos en la raíz del sitio Astro', () => {
  for (const name of ['index.html', 'manifest.json', 'sw.js', 'nuika-video-creator-v4.html']) {
    assert.equal(existsSync(new URL(name, publicDir)), false, name);
  }
  assert.match(read('index.html'), /serviceWorker\.register\('sw\.js'\)/);
  assert.match(read('index.html'), /rel="manifest" href="manifest\.json"/);
});
test('el manifest se resuelve dentro del scope y los iconos existen', () => {
  const m = JSON.parse(read('manifest.json'));
  for (const key of ['id', 'start_url', 'scope']) assert.equal(m[key], './');
  assert.equal(m.display, 'standalone');
  for (const size of ['192x192', '512x512']) assert.ok(m.icons.some(i => i.sizes === size && i.type === 'image/png'));
  for (const icon of m.icons) {
    assert.equal(existsSync(new URL(icon.src, appDir)), true, icon.src);
    const bytes = readFileSync(new URL(icon.src, appDir));
    assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    const declared = Number(icon.sizes.split('x')[0]);
    assert.equal(bytes.readUInt32BE(16), declared);
    assert.equal(bytes.readUInt32BE(20), declared);
  }
});
test('el worker precachea el arranque y permanece en su carpeta', () => {
  const sw = read('sw.js');
  assert.match(sw, /self\.registration\.scope/);
  for (const asset of ['index.html', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png']) assert.ok(sw.includes(asset), asset);
});
