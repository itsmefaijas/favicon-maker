/* Favicon packaging: ICO, ZIP (store), SVG, manifest, HTML. Browser: window.Favicon. Node: require('./favicon.js'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Favicon = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SIZES = [16, 32, 48, 180, 192, 512];
  function u16(v) { return [v & 255, (v >> 8) & 255]; }
  function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
  function concat(parts) { var n = 0; parts.forEach(function (p) { n += p.length; }); var out = new Uint8Array(n), o = 0; parts.forEach(function (p) { out.set(p, o); o += p.length; }); return out; }
  /** ICO file holding PNG images: images = [{size, bytes(Uint8Array PNG)}] */
  function ico(images) {
    var head = [0, 0].concat(u16(1), u16(images.length)), dir = [], offset = 6 + 16 * images.length;
    images.forEach(function (im) { var s = im.size >= 256 ? 0 : im.size; dir = dir.concat([s, s, 0, 0], u16(1), u16(32), u32(im.bytes.length), u32(offset)); offset += im.bytes.length; });
    return concat([new Uint8Array(head), new Uint8Array(dir)].concat(images.map(function (i) { return i.bytes; })));
  }
  var T = (function () { var t = new Uint32Array(256); for (var i = 0; i < 256; i++) { var c = i; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[i] = c >>> 0; } return t; })();
  function crc32(b) { var c = 0xffffffff; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; }
  /** uncompressed ZIP: files = [{name, data: Uint8Array|string}] */
  function zip(files) {
    var enc = new TextEncoder(), locals = [], central = [], off = 0, dosTime = 0, dosDate = (2026 - 1980) << 9 | 1 << 5 | 1;
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var lh = new Uint8Array([0x50, 0x4b, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)));
      locals.push(lh, name, data);
      central.push(new Uint8Array([0x50, 0x4b, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += lh.length + name.length + data.length;
    });
    var cd = concat(central), end = new Uint8Array([0x50, 0x4b, 5, 6].concat(u16(0), u16(0), u16(files.length), u16(files.length), u32(cd.length), u32(off), u16(0)));
    return concat(locals.concat([cd, end]));
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  /** o: {text, bg, bg2 (gradient end, optional), fg, shape:'square'|'rounded'|'circle', bold, scale(0.3-1), ring (colour, optional), darkBg, darkFg} */
  function svg(o) {
    var r = o.shape === 'circle' ? 50 : o.shape === 'rounded' ? 22 : 0, fs = Math.round(62 * (o.scale || 1)), defs = '', fill = esc(o.bg || '#0b1f33'), style = '';
    if (o.bg2 && o.bg !== 'transparent') { defs = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + esc(o.bg) + '"/><stop offset="1" stop-color="' + esc(o.bg2) + '"/></linearGradient></defs>'; fill = 'url(#g)'; }
    var bg = o.bg === 'transparent' ? '' : '<rect class="b" width="100" height="100" rx="' + r + '" fill="' + fill + '"/>';
    var ring = o.ring ? '<rect width="94" height="94" x="3" y="3" rx="' + Math.max(0, r - 3) + '" fill="none" stroke="' + esc(o.ring) + '" stroke-width="6"/>' : '';
    if (o.darkFg || o.darkBg) style = '<style>@media (prefers-color-scheme: dark){' + (o.darkBg && o.bg !== 'transparent' ? '.b{fill:' + esc(o.darkBg) + '}' : '') + (o.darkFg ? '.t{fill:' + esc(o.darkFg) + '}' : '') + '}</style>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' + style + defs + bg + ring + '<text class="t" x="50" y="50" dy=".35em" text-anchor="middle" font-family="system-ui,Segoe UI,Roboto,Noto Sans,Arial,sans-serif" font-size="' + fs + '" font-weight="' + (o.bold === false ? 400 : 700) + '" fill="' + esc(o.fg || '#fff') + '">' + esc(o.text || '') + '</text></svg>';
  }
  function manifest(name, short, theme, bg, maskable) {
    var icons = [{ src: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' }, { src: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' }];
    if (maskable) icons.push({ src: '/maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' });
    return JSON.stringify({ name: name || 'My site', short_name: short || name || 'Site', icons: icons, theme_color: theme, background_color: bg, display: 'standalone', start_url: '/' }, null, 2);
  }
  function html(hasSvg, theme) {
    return [hasSvg ? '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' : null, '<link rel="icon" href="/favicon.ico" sizes="48x48">', '<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">', '<link rel="apple-touch-icon" href="/apple-touch-icon.png">', '<link rel="manifest" href="/site.webmanifest">', '<meta name="theme-color" content="' + esc(theme) + '">'].filter(Boolean).join('\n');
  }
  function fileName(size, kind) { if (kind === 'maskable') return 'maskable-' + size + 'x' + size + '.png'; return size === 180 ? 'apple-touch-icon.png' : size >= 192 ? 'android-chrome-' + size + 'x' + size + '.png' : 'favicon-' + size + 'x' + size + '.png'; }
  /** draw the icon on a square canvas context of side n */
  function draw(ctx, n, o, img, kind) {
    ctx.clearRect(0, 0, n, n); ctx.save();
    var mask = kind === 'maskable', r = mask ? 0 : o.shape === 'circle' ? n / 2 : o.shape === 'rounded' ? n * 0.22 : 0;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(0, 0, n, n, r); else ctx.rect(0, 0, n, n);
    var bg = o.bg === 'transparent' && mask ? '#ffffff' : o.bg;
    if (bg !== 'transparent') { if (o.bg2 && ctx.createLinearGradient) { var g = ctx.createLinearGradient(0, 0, n, n); g.addColorStop(0, bg); g.addColorStop(1, o.bg2); ctx.fillStyle = g; } else ctx.fillStyle = bg; ctx.fill(); }
    ctx.clip();
    if (o.ring && !mask) { ctx.lineWidth = n * 0.06; ctx.strokeStyle = o.ring; ctx.beginPath(); var q = n * 0.03; if (ctx.roundRect) ctx.roundRect(q, q, n - 2 * q, n - 2 * q, Math.max(0, r - q)); else ctx.rect(q, q, n - 2 * q, n - 2 * q); ctx.stroke(); }
    if (mask) { var z = safeZone(n); ctx.translate(z.offset, z.offset); n = z.size; }
    if (img) { var s = n * (o.scale || 1), ratio = img.width / img.height || 1, w = ratio >= 1 ? s : s * ratio, h = ratio >= 1 ? s / ratio : s; ctx.drawImage(img, (n - w) / 2, (n - h) / 2, w, h); }
    else { ctx.fillStyle = o.fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = (o.bold === false ? '400 ' : '700 ') + Math.round(n * 0.62 * (o.scale || 1)) + 'px system-ui, "Segoe UI", Roboto, "Noto Sans", "Apple Color Emoji", "Segoe UI Emoji", Arial, sans-serif'; ctx.fillText(o.text || '', n / 2, n / 2 + n * 0.04); }
    ctx.restore();
  }
  /** Android crops maskable icons to a circle: keep the art inside the middle 80%. */
  function safeZone(n) { var size = Math.round(n * 0.8); return { size: size, offset: Math.round((n - size) / 2) }; }
  var PALETTES = [
    { name: 'Night blue', bg: '#0b1f33', fg: '#74d3f4' }, { name: 'Sky', bg: '#1e9fe6', bg2: '#0b5fa5', fg: '#ffffff' }, { name: 'Desert', bg: '#e9c46a', bg2: '#f4a261', fg: '#264653' },
    { name: 'Palm', bg: '#2a9d8f', fg: '#ffffff' }, { name: 'Rose', bg: '#e63946', bg2: '#9d0208', fg: '#ffffff' }, { name: 'Paper', bg: '#ffffff', fg: '#111111', ring: '#111111' }
  ];
  return { safeZone: safeZone, PALETTES: PALETTES, SIZES: SIZES, ico: ico, zip: zip, crc32: crc32, svg: svg, manifest: manifest, html: html, fileName: fileName, draw: draw };
});
