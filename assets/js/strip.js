/* A visitor's own photo strip, 2 x 6 in, put together here in the browser and kept in this tab only:
   nothing is uploaded anywhere. */
(function () {
  'use strict';
  var RF = window.RF = window.RF || {}, KEY = 'rf-strip', W = 510, H = 1520, M = 35, CW = 440, CH = 343.75, STEP = 368.75;
  function open(file) {
    return new Promise(function (ok, no) {
      if (!file || !/^image\//.test(file.type)) return no(new Error('That file is not a photo. Choose a JPG or PNG.'));
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function () { URL.revokeObjectURL(u); ok(im); };
      im.onerror = function () { URL.revokeObjectURL(u); no(new Error('Your browser cannot open that photo. Try a JPG or PNG.')); };
      im.src = u;
    });
  }
  function cover(g, im, x, y, w, h, up) {                 /* fill the box, centred; "up" keeps faces near the top in view */
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, k = Math.max(w / iw, h / ih), s = w / k, t = h / k;
    g.drawImage(im, (iw - s) / 2, (ih - t) * (up == null ? .5 : up), s, t, x, y, w, h);
  }
  var S = RF.strip = {
    saved: function () { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
    keep: function (src) { try { sessionStorage.setItem(KEY, src); } catch (e) {} return src; },
    blank: function (g) { g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, W, H); g.fillStyle = '#d9d6d0'; for (var i = 0; i < 4; i++) g.fillRect(M, M + i * STEP, CW, CH); },
    cell: function (g, i, im) { cover(g, im, M, M + i * STEP, CW, CH, .32); },
    /* one photo of a real strip is used as it is; anything else fills the four windows */
    many: function (files) {
      return Promise.all(Array.prototype.slice.call(files, 0, 4).map(open)).then(function (ims) {
        var c = document.createElement('canvas'), g = c.getContext('2d'), a = ims[0], r = a.naturalHeight / a.naturalWidth; c.width = W; c.height = H;
        if (ims.length === 1 && r > 2.1) cover(g, a, 0, 0, W, H);
        else if (ims.length === 1 && r < 1 / 2.1) { g.translate(W, 0); g.rotate(Math.PI / 2); cover(g, a, 0, 0, H, W); }     /* scanned sideways */
        else { S.blank(g); for (var i = 0; i < 4; i++) S.cell(g, i, ims[i % ims.length]); }
        return S.keep(c.toDataURL('image/jpeg', 0.9));
      });
    }
  };
})();
