(function () {
  'use strict';
  var F = window.Favicon, $ = function (id) { return document.getElementById(id); }, img = null, canvases = {};
  F.SIZES.forEach(function (s) {
    var fig = document.createElement('figure'), c = document.createElement('canvas'), cap = document.createElement('figcaption');
    c.width = c.height = s; var show = Math.min(s, 128); c.style.width = c.style.height = show + 'px'; c.setAttribute('aria-label', s + ' pixel icon');
    cap.textContent = s + '×' + s; fig.appendChild(c); fig.appendChild(cap); $('icons').appendChild(fig); canvases[s] = c;
  });
  function opts() { return { text: $('text').value, bg: $('transparent').checked ? 'transparent' : $('bg').value, fg: $('fg').value, shape: $('shape').value, bold: $('bold').checked, scale: Number($('scale').value) }; }
  function useImg() { return $('src').value === 'image' && img; }
  function render() {
    var o = opts();
    Object.keys(canvases).forEach(function (s) { var c = canvases[s], ctx = c.getContext && c.getContext('2d'); if (ctx) F.draw(ctx, Number(s), o, useImg()); });
    var t = $('tabIcon').getContext && $('tabIcon').getContext('2d'); if (t) F.draw(t, 16, o, useImg());
    $('tabName').textContent = $('name').value || 'My site';
    $('html').textContent = F.html(!useImg(), $('bg').value);
  }
  function blobOf(c) { return new Promise(function (res) { c.toBlob(function (b) { b.arrayBuffer().then(function (a) { res(new Uint8Array(a)); }); }, 'image/png'); }); }
  function pngs() { return Promise.all(F.SIZES.map(function (s) { return blobOf(canvases[s]).then(function (b) { return { size: s, bytes: b }; }); })); }
  function save(bytes, name, type) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes], { type: type })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000); }
  $('zip').onclick = function () {
    $('status').textContent = 'Building…';
    pngs().then(function (list) {
      var files = list.map(function (p) { return { name: F.fileName(p.size), data: p.bytes }; });
      files.push({ name: 'favicon.ico', data: F.ico(list.filter(function (p) { return p.size <= 48; })) });
      if (!useImg()) files.push({ name: 'favicon.svg', data: F.svg(opts()) });
      files.push({ name: 'site.webmanifest', data: F.manifest($('name').value, $('short').value, $('bg').value, $('transparent').checked ? '#ffffff' : $('bg').value) });
      files.push({ name: 'head-tags.html', data: F.html(!useImg(), $('bg').value) + '\n' });
      save(F.zip(files), 'favicons.zip', 'application/zip'); $('status').textContent = files.length + ' files in favicons.zip';
    });
  };
  $('ico').onclick = function () { pngs().then(function (list) { save(F.ico(list.filter(function (p) { return p.size <= 48; })), 'favicon.ico', 'image/x-icon'); }); };
  $('file').addEventListener('change', function () { var f = $('file').files[0]; if (!f) return; var i = new Image(); i.onload = function () { img = i; $('src').value = 'image'; render(); }; i.src = URL.createObjectURL(f); });
  $('copy').onclick = function () { if (navigator.clipboard) navigator.clipboard.writeText($('html').textContent); };
  ['src', 'text', 'shape', 'bg', 'transparent', 'fg', 'scale', 'bold', 'name', 'short'].forEach(function (k) { $(k).addEventListener('input', render); $(k).addEventListener('change', render); });
  render();
})();
