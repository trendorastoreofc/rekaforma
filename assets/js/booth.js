/* The photobooth. Four flashes, one 2 x 6 in strip, made entirely in the visitor's browser:
   the camera picture is never recorded or uploaded. RF.booth.open(function (dataURL) { ... }) */
(function () {
  'use strict';
  var RF = window.RF = window.RF || {}, CW = 440, CH = 344, WORDS = 'assets/img/frames/strip-b.webp';
  var d, el = {}, stream = null, run = 0, done = null, result = null;
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };

  function build() {
    d = document.createElement('dialog'); d.className = 'booth'; d.setAttribute('aria-label', 'Photobooth');
    d.innerHTML =
      '<button class="booth-x" type="button" aria-label="Leave the photobooth"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>' +
      '<div class="booth-in"><div class="mirror"><video playsinline muted></video><canvas class="demo" width="440" height="344" hidden></canvas><b class="count" aria-live="assertive"></b></div>' +
      '<div class="tray" aria-hidden="true"><canvas width="510" height="1520"></canvas></div></div>' +
      '<div class="booth-foot"><p class="say" role="status"></p><div class="acts" hidden><button class="btn red" type="button" data-keep>Put it in the frame</button><button class="btn line-w" type="button" data-again>Take it again</button><button class="btn line-w" type="button" data-save>Save my strip</button><button class="btn line-w" type="button" data-own hidden>Use my own photos</button></div></div>' +
      '<i class="flash" aria-hidden="true"></i><input class="sr" type="file" accept="image/*" multiple tabindex="-1" aria-label="Choose up to four photos">';
    document.body.appendChild(d);
    var q = function (s) { return d.querySelector(s); };
    el = { video: q('video'), demo: q('.demo'), count: q('.count'), tray: q('.tray canvas'), say: q('.say'), acts: q('.acts'), flash: q('.flash'), keep: q('[data-keep]'), again: q('[data-again]'), save: q('[data-save]'), own: q('[data-own]'), file: q('input') };
    q('.booth-x').onclick = function () { d.close(); };
    d.addEventListener('close', function () { run++; off(); document.body.style.overflow = ''; });
    el.again.onclick = start;
    el.keep.onclick = function () { RF.strip.keep(result); d.close(); if (done) done(result); };
    el.save.onclick = function () { RF.saveFile('my-strip.jpg', result); };
    el.own.onclick = function () { el.file.click(); };
    el.file.onchange = function () { var f = this.files; if (!f.length) return; RF.strip.many(f).then(function (s) { d.close(); if (done) done(s); }, function (e) { el.say.textContent = e.message; }); this.value = ''; };
  }
  function off() { if (stream) { stream.getTracks().forEach(function (t) { t.stop(); }); stream = null; } if (el.video) el.video.srcObject = null; }

  /* crop the mirror image to the strip window, black and white with a little extra contrast */
  function snap() {
    var v = el.video, c = document.createElement('canvas'), g = c.getContext('2d'), k = Math.max(CW / v.videoWidth, CH / v.videoHeight); c.width = CW; c.height = CH;
    g.translate(CW, 0); g.scale(-1, 1); g.drawImage(v, (CW - v.videoWidth * k) / 2, (CH - v.videoHeight * k) / 2, v.videoWidth * k, v.videoHeight * k);
    var im = g.getImageData(0, 0, CW, CH), p = im.data;
    for (var i = 0; i < p.length; i += 4) { var y = (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) / 255; y = y + (y * y * (3 - 2 * y) - y) * .7 + .03 + (Math.random() - .5) * .05; p[i] = y * 255; p[i + 1] = y * 250; p[i + 2] = y * 243; }
    g.putImageData(im, 0, 0); return c;
  }

  function start() {
    var me = ++run, live = function () { return me === run && d.open; }, cells = [], tray = el.tray.getContext('2d'), words = null;
    result = null; el.acts.hidden = true; d.classList.remove('ready'); el.count.textContent = ''; RF.strip.blank(tray); el.say.textContent = 'Waiting for your camera. You will be asked to allow it.';
    var ask = navigator.mediaDevices && navigator.mediaDevices.getUserMedia
      ? navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } } }) : Promise.reject(new Error('none'));
    ask.then(function (s) {
      if (!live()) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      stream = s; el.video.hidden = false; el.demo.hidden = true; el.video.srcObject = s; return el.video.play();
    }, function () {                                      /* no camera, or not allowed: our own word strip plays the part */
      el.video.hidden = true; el.demo.hidden = false;
      return new Promise(function (r) { words = new Image(); words.onload = r; words.src = WORDS; });
    }).then(function () { return live() && shoot(); });

    async function shoot() {
      for (var i = 0; i < 4; i++) {
        el.say.textContent = words ? 'No camera here, so we are posing for you.' : ['Get close.', 'Closer.', 'Pull a face.', 'Last one. Senyum.'][i];
        if (words) el.demo.getContext('2d').clearRect(0, 0, CW, CH);
        for (var n = i ? 2 : 3; n > 0; n--) { el.count.textContent = n; el.count.classList.remove('go'); void el.count.offsetWidth; el.count.classList.add('go'); await wait(780); if (!live()) return; }
        el.count.textContent = '';
        if (!RF.still) { el.flash.classList.remove('on'); void el.flash.offsetWidth; el.flash.classList.add('on'); }
        var c;
        if (words) { c = document.createElement('canvas'); c.width = CW; c.height = CH; c.getContext('2d').drawImage(words, 35, 35 + i * 368.75, 440, 343.75, 0, 0, CW, CH); el.demo.getContext('2d').drawImage(c, 0, 0); } else c = snap();
        cells.push(c); RF.strip.cell(tray, i, c); await wait(900); if (!live()) return;
      }
      off(); result = el.tray.toDataURL('image/jpeg', .9);
      d.classList.add('ready'); el.say.textContent = words ? 'That was ours. Yours will be better.' : 'Cantik. That one is a keeper.';
      el.own.hidden = !words; el.save.hidden = !!words; el.acts.hidden = false; (words ? el.own : el.keep).focus();
    }
  }
  RF.booth = { open: function (cb) { if (!d) build(); done = cb; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; start(); } };
  RF.saveFile = RF.saveFile || function (name, url) { var a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); };
})();
