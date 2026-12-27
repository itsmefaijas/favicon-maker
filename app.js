(function () {
  'use strict';
  var F = window.Favicon, $ = function (id) { return document.getElementById(id); }, img = null, canvases = {};
  F.SIZES.forEach(function (s) {
    var fig = document.createElement('figure'), c = document.createElement('canvas'), cap = document.createElement('figcaption');
    c.width = c.height = s; var show = Math.min(s, 128); c.style.width = c.style.height = show + 'px'; c.setAttribute('aria-label', s + ' pixel icon');
    cap.textContent = s + '×' + s; fig.appendChild(c); fig.appendChild(cap); $('icons').appendChild(fig); canvases[s] = c;
  });
  function opts() { return { text: $('text').value, bg: $('transparent').checked ? 'transparent' : $('bg').value, bg2: $('useGrad').checked ? $('bg2').value : '', fg: $('fg').value, shape: $('shape').value, bold: $('bold').checked, scale: Number($('scale').value), ring: $('useRing').checked ? $('ring').value : '', darkBg: $('useDark').checked ? $('darkBg').value : '', darkFg: $('useDark').checked ? $('darkFg').value : '' }; }
  F.PALETTES.forEach(function (p) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pal'; b.title = p.name; b.setAttribute('aria-label', 'Use colours: ' + p.name);
    b.style.background = p.bg2 ? 'linear-gradient(135deg,' + p.bg + ',' + p.bg2 + ')' : p.bg; b.style.color = p.fg; b.textContent = 'Aa';
    b.onclick = function () { $('bg').value = p.bg; $('fg').value = p.fg; $('transparent').checked = false; $('useGrad').checked = !!p.bg2; if (p.bg2) $('bg2').value = p.bg2; $('useRing').checked = !!p.ring; if (p.ring) $('ring').value = p.ring; render(); };
    $('palettes').appendChild(b);
  });
  function useImg() { return $('src').value === 'image' && img; }
  function render() {
    var o = opts();
    Object.keys(canvases).forEach(function (s) { var c = canvases[s], ctx = c.getContext && c.getContext('2d'); if (ctx) F.draw(ctx, Number(s), o, useImg()); });
    var t = $('tabIcon').getContext && $('tabIcon').getContext('2d'); if (t) F.draw(t, 16, o, useImg());
    var t2 = $('tabIcon2').getContext && $('tabIcon2').getContext('2d'); if (t2) F.draw(t2, 16, o.darkBg ? Object.assign({}, o, { bg: o.bg === 'transparent' ? 'transparent' : o.darkBg, bg2: '', fg: o.darkFg || o.fg }) : o, useImg());
    var mk = $('maskable').getContext && $('maskable').getContext('2d');
    if (mk) { F.draw(mk, 512, o, useImg(), 'maskable'); mk.save(); mk.setLineDash && mk.setLineDash([12, 10]); mk.strokeStyle = 'rgba(255,0,0,.7)'; mk.lineWidth = 4; mk.beginPath(); mk.arc(256, 256, 205, 0, Math.PI * 2); mk.stroke(); mk.restore(); }
    $('tabName').textContent = $('tabName2').textContent = $('name').value || 'My site';
    $('html').textContent = F.html(!useImg(), $('bg').value);
  }
  function blobOf(c) { return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png'); }); }
  function pngs() { return Promise.all(F.SIZES.map(function (s) { return blobOf(canvases[s]).then(function (b) { return { size: s, bytes: b }; }); })); }
  function save(bytes, name, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: type })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  $('zip').onclick = function () {
    $('status').textContent = 'Building…';
    var maskBytes = null;
    pngs().then(function (list) {
      var c = document.createElement('canvas'); c.width = c.height = 512; var x = c.getContext && c.getContext('2d'); if (x) F.draw(x, 512, opts(), useImg(), 'maskable');
      return blobOf(c).then(function (b) { maskBytes = b; return list; });
    }).then(function (list) {
      var files = list.map(function (p) { return { name: F.fileName(p.size), data: p.bytes }; });
      files.push({ name: 'favicon.ico', data: F.ico(list.filter(function (p) { return p.size <= 48; })) });
      if (!useImg()) files.push({ name: 'favicon.svg', data: F.svg(opts()) });
      files.push({ name: F.fileName(512, 'maskable'), data: maskBytes });
      files.push({ name: 'site.webmanifest', data: F.manifest($('name').value, $('short').value, $('bg').value, $('transparent').checked ? '#ffffff' : $('bg').value, true) });
      files.push({ name: 'head-tags.html', data: F.html(!useImg(), $('bg').value) + '\n' });
      save(F.zip(files), 'favicons.zip', 'application/zip'); $('status').textContent = files.length + ' files in favicons.zip';
    });
  };
  $('ico').onclick = function () { pngs().then(function (list) { save(F.ico(list.filter(function (p) { return p.size <= 48; })), 'favicon.ico', 'image/x-icon'); }); };
  $('file').addEventListener('change', function () { var f = $('file').files[0]; if (!f) return; var i = new Image(); i.onload = function () { img = i; $('src').value = 'image'; render(); }; i.src = URL.createObjectURL(f); });
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($('html').textContent); };
  ['src', 'text', 'shape', 'bg', 'transparent', 'fg', 'scale', 'bold', 'name', 'short', 'useGrad', 'bg2', 'useRing', 'ring', 'useDark', 'darkBg', 'darkFg'].forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
  render();
})();
