/* A visitor's own photo strip. It is cropped here in the browser to 2 x 6 in and kept in this tab only:
   nothing is uploaded anywhere. */
(function () {
  'use strict';
  var RF = window.RF = window.RF || {}, KEY = 'rf-strip', W = 510, H = 1520;
  RF.strip = {
    saved: function () { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
    read: function (file) {
      return new Promise(function (ok, no) {
        if (!file || !/^image\//.test(file.type)) return no(new Error('That file is not a photo. Choose a JPG or PNG.'));
        var u = URL.createObjectURL(file), im = new Image();
        im.onerror = function () { URL.revokeObjectURL(u); no(new Error('Your browser cannot open that photo. Try a JPG or PNG.')); };
        im.onload = function () {
          var c = document.createElement('canvas'), g = c.getContext('2d'), w = im.naturalWidth, h = im.naturalHeight, lying = w > h * 1.6;
          c.width = W; c.height = H;
          if (lying) { g.translate(W, 0); g.rotate(Math.PI / 2); }
          var bw = lying ? H : W, bh = lying ? W : H, k = Math.max(bw / w, bh / h);   /* cover, centred; a strip scanned sideways is turned upright */
          g.drawImage(im, (bw - w * k) / 2, (bh - h * k) / 2, w * k, h * k); URL.revokeObjectURL(u);
          var out = c.toDataURL('image/jpeg', 0.88); try { sessionStorage.setItem(KEY, out); } catch (e) {}
          ok(out);
        };
        im.src = u;
      });
    }
  };
})();
