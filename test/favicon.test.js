const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), os = require('os'), path = require('path'), { execFileSync } = require('child_process');
const F = require('../favicon.js');
let hasPIL = true; try { execFileSync('python3', ['-c', 'import PIL']); } catch (e) { hasPIL = false; }
let hasPy = true; try { execFileSync('python3', ['-c', 'import zipfile']); } catch (e) { hasPy = false; }
// tiny real PNGs made with Python/PIL in the test (falls back to a 1x1 PNG)
function png(size) {
  try { return new Uint8Array(execFileSync('python3', ['-c', `import io,sys;from PIL import Image;b=io.BytesIO();Image.new('RGBA',(${size},${size}),(30,159,230,255)).save(b,'PNG');sys.stdout.buffer.write(b.getvalue())`])); }
  catch (e) { return new Uint8Array(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')); }
}

test('ico opens in PIL with all sizes', { skip: !hasPIL && 'Pillow not installed' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ico-'));
  fs.writeFileSync(path.join(dir, 'f.ico'), F.ico([16, 32, 48].map(s => ({ size: s, bytes: png(s) }))));
  const out = execFileSync('python3', ['-c', 'from PIL import Image;im=Image.open("f.ico");print(sorted(im.info["sizes"]))'], { cwd: dir }).toString().trim();
  assert.equal(out, '[(16, 16), (32, 32), (48, 48)]');
});

test('zip is valid and keeps bytes', { skip: !hasPy && 'python3 not available' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zip-'));
  const p = png(16);
  fs.writeFileSync(path.join(dir, 'a.zip'), F.zip([{ name: 'favicon-16x16.png', data: p }, { name: 'site.webmanifest', data: '{"name":"ഫൈ"}' }]));
  const r = execFileSync('python3', ['-c', 'import zipfile;z=zipfile.ZipFile("a.zip");print(z.testzip());print(z.read("site.webmanifest").decode())'], { cwd: dir }).toString().trim().split('\n');
  assert.equal(r[0], 'None'); assert.equal(r[1], '{"name":"ഫൈ"}');
  assert.equal(F.crc32(new TextEncoder().encode('123456789')), 0xcbf43926);
});

test('svg, manifest, html', () => {
  const s = F.svg({ text: 'A&B', bg: '#123456', fg: '#fff', shape: 'circle' });
  assert.match(s, /rx="50"/); assert.match(s, /A&amp;B/);
  assert.doesNotMatch(F.svg({ text: 'x', bg: 'transparent' }), /<rect/);
  assert.equal(JSON.parse(F.manifest('Sample Garage', 'Garage', '#0b1f33', '#fff')).icons.length, 2);
  assert.match(F.html(true, '#000'), /favicon.svg/);
  assert.equal(F.fileName(180), 'apple-touch-icon.png'); assert.equal(F.fileName(512), 'android-chrome-512x512.png');
});

test('gradient, ring and dark-mode SVG', () => {
  const s = F.svg({ text: 'F', bg: '#000000', bg2: '#ffffff', fg: '#fff', shape: 'rounded', ring: '#ff0000', darkBg: '#111111', darkFg: '#eeeeee' });
  assert.match(s, /<linearGradient id="g"/); assert.match(s, /fill="url\(#g\)"/);
  assert.match(s, /stroke="#ff0000"/);
  assert.match(s, /@media \(prefers-color-scheme: dark\)\{\.b\{fill:#111111\}\.t\{fill:#eeeeee\}\}/);
  assert.doesNotMatch(F.svg({ text: 'x', bg: '#000' }), /<style>|<defs>/);
});

test('maskable icon, safe zone and palettes', () => {
  const m = JSON.parse(F.manifest('A', 'A', '#000', '#fff', true));
  assert.deepEqual(m.icons.map(i => i.purpose || ''), ['', '', 'maskable']); assert.equal(m.start_url, '/');
  assert.equal(JSON.parse(F.manifest('A', 'A', '#000', '#fff')).icons.length, 2);
  assert.equal(F.fileName(512, 'maskable'), 'maskable-512x512.png');
  assert.deepEqual(F.safeZone(512), { size: 410, offset: 51 });
  assert.ok(F.PALETTES.length >= 5 && F.PALETTES.every(p => /^#[0-9a-f]{6}$/.test(p.bg)));
});

test('draw handles every option without errors', () => {
  const calls = []; const ctx = new Proxy({ createLinearGradient: () => ({ addColorStop() {} }) }, { get: (o, k) => k in o ? o[k] : (...a) => calls.push([k, ...a]), set: (o, k, v) => { o[k] = v; return true; } });
  F.draw(ctx, 512, { text: 'A', bg: '#000', bg2: '#fff', fg: '#fff', shape: 'circle', ring: '#f00' }, null);
  F.draw(ctx, 512, { text: 'A', bg: 'transparent', fg: '#000', shape: 'rounded' }, null, 'maskable');
  assert.ok(calls.some(c => c[0] === 'translate' && c[1] === 51));
  assert.ok(calls.some(c => c[0] === 'stroke'));
});
