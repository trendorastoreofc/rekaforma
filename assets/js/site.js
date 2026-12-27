/* Rekaforma storefront, shared behaviour: catalogue, cart, drawer, small interactions.
   No framework, no build step. Prices are in sen (RM 15.00 = 1500). The server
   (functions/api/checkout.js) holds its own copy of the prices and never trusts these. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var RF = window.RF = window.RF || {};
  RF.CATALOG = {
    'flower-sun': { flower: 'sun', meaning: 'Turns towards the light.', name: 'Flower Clicker, Sunflower', short: 'Sunflower', price: 1500, tint: '#dcd6cb', dot: '#f2b61c', line: 'Yellow petals, brown seed head, green band' },
    'flower-sak': { flower: 'sak', meaning: 'Here briefly, remembered long.', name: 'Flower Clicker, Sakura', short: 'Sakura', price: 1500, tint: '#dcd6cb', dot: '#f4b6c8', line: 'Blush petals, deep pink centre, white band' },
    'flower-dai': { flower: 'dai', meaning: 'For new beginnings.', name: 'Flower Clicker, Daisy', short: 'Daisy', price: 1500, tint: '#dcd6cb', dot: '#f4f1e8', line: 'White petals, yellow centre, green band' }
  };
  /* Chapter 2. price is in sen; null shows "Price soon" and keeps the frame out of the bag.
     colours: key, name, frame colour, block colour (two-colour sets only), backdrop on the frames page */
  RF.FRAMES = {
    kenang: { name: 'Kenang', price: null, holds: 'Holds one strip', line: 'To remember, fondly.', size: '93 × 180 × 39 mm', colours: [
      { key: 'putih-kayu', name: 'Putih dan kayu', hex: '#f1eee6', base: '#ae835b', field: '#93382f' },
      { key: 'terakota-coklat', name: 'Terakota dan coklat', hex: '#b15533', base: '#4d3324', field: '#7d3a22' },
      { key: 'beige-zaitun', name: 'Beige dan zaitun', hex: '#e8dbb7', base: '#68724d', field: '#525b3a' },
      { key: 'putih-burgundy', name: 'Putih dan burgundy', hex: '#f1eee6', base: '#9d2235', field: '#6d1c29' },
      { key: 'latte', name: 'Latte', hex: '#d3b7a7', base: null, field: '#a4806c' },
      { key: 'ivory', name: 'Ivory', hex: '#f1eee6', base: null, field: '#93382f' },
      { key: 'zaitun', name: 'Zaitun', hex: '#68724d', base: null, field: '#525b3a' },
      { key: 'koko', name: 'Koko', hex: '#6f5034', base: null, field: '#4a3423' },
      { key: 'butter', name: 'Butter', hex: '#f3e2a0', base: null, field: '#cfae58' } ] },
    purnama: { name: 'Purnama', price: null, holds: 'Holds one strip, with a tray', line: 'The full moon.', size: '122 × 176 × 72 mm', colours: [
      { key: 'butter', name: 'Butter', hex: '#f3e2a0', base: null, field: '#cfae58' },
      { key: 'putih', name: 'Putih', hex: '#f1eee6', base: null, field: '#93382f' },
      { key: 'kelabu', name: 'Kelabu muda', hex: '#d1d3d5', base: null, field: '#878d93' },
      { key: 'terakota', name: 'Terakota', hex: '#b15533', base: null, field: '#7d3a22' },
      { key: 'koko', name: 'Koko', hex: '#6f5034', base: null, field: '#4a3423' } ] },
    sudut: { name: 'Sudut', price: null, holds: 'Holds two strips', line: 'A corner of your own.', size: '122 × 168 × 59 mm', colours: [
      { key: 'zaitun', name: 'Zaitun', hex: '#68724d', base: null, field: '#525b3a' },
      { key: 'latte', name: 'Latte', hex: '#d3b7a7', base: null, field: '#a4806c' },
      { key: 'ivory', name: 'Ivory', hex: '#f1eee6', base: null, field: '#93382f' },
      { key: 'koko', name: 'Koko', hex: '#6f5034', base: null, field: '#4a3423' },
      { key: 'butter', name: 'Butter', hex: '#f3e2a0', base: null, field: '#cfae58' } ] }
  };
  /* every frame colour is its own line in the bag, with an id like "kenang:putih-kayu" */
  Object.keys(RF.FRAMES).forEach(function (k) {
    var f = RF.FRAMES[k];
    f.colours.forEach(function (c) { RF.CATALOG[k + ':' + c.key] = { frame: k, colour: c.key, name: f.name + ', ' + c.name, short: f.name, price: f.price, tint: '#efe3cd', dot: c.hex }; });
  });
  /* display copies of shop-config.json; the server recalculates delivery itself */
  RF.FREE_OVER = 4500;
  RF.SHIP = { west: 700, east: 1500, eastOver: 800 };
  RF.framePrice = function (k) { var p = RF.FRAMES[k].price; return p == null ? 'Price soon' : 'RM' + (p / 100).toFixed(p % 100 ? 2 : 0); };
  RF.idFor = function (f) { return 'flower-' + f; };
  RF.img = function (id, view) {
    var p = RF.CATALOG[id]; if (p.frame) return 'assets/img/frames/' + p.frame + '_' + p.colour + '.webp';
    return 'assets/img/flower/' + RF.CATALOG[id].flower + '_' + (view || 'top') + '.webp';
  };
  RF.rm = function (sen) { return 'RM' + (sen / 100).toFixed(sen % 100 ? 2 : 0); };

  /* storage that survives private mode */
  function load(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ---------- cart ---------- */
  var cart = (load('rf-cart') || []).filter(function (l) { return RF.CATALOG[l.id] && RF.CATALOG[l.id].price != null && l.qty > 0; });
  var listeners = [];
  RF.cart = {
    items: function () { return cart.slice(); },
    count: function () { return cart.reduce(function (n, l) { return n + l.qty; }, 0); },
    subtotal: function () { return cart.reduce(function (s, l) { return s + l.qty * RF.CATALOG[l.id].price; }, 0); },
    add: function (id, qty) {
      if (!RF.CATALOG[id] || RF.CATALOG[id].price == null) return;
      var l = cart.find(function (x) { return x.id === id; });
      if (l) l.qty = Math.min(50, l.qty + qty); else cart.push({ id: id, qty: qty });
      commit();
    },
    set: function (id, qty) {
      cart = qty > 0 ? cart.map(function (l) { return l.id === id ? { id: id, qty: Math.min(50, qty) } : l; }) : cart.filter(function (l) { return l.id !== id; });
      commit();
    },
    clear: function () { cart = []; commit(); },
    on: function (fn) { listeners.push(fn); }
  };
  function commit() { save('rf-cart', cart); paint(); listeners.forEach(function (fn) { fn(); }); }

  /* ---------- drawer ---------- */
  var drawer, scrim, body, foot;
  function buildDrawer() {
    scrim = document.createElement('div'); scrim.className = 'scrim';
    drawer = document.createElement('aside'); drawer.className = 'drawer'; drawer.setAttribute('aria-label', 'Your bag'); drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML =
      '<div class="drawer-head"><h2>Your bag</h2>' +
      '<button class="icon-btn" type="button" data-close aria-label="Close bag"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="drawer-body"></div><div class="drawer-foot"></div>';
    document.body.appendChild(scrim); document.body.appendChild(drawer);
    body = $('.drawer-body', drawer); foot = $('.drawer-foot', drawer);
    scrim.addEventListener('click', RF.closeBag);
    $('[data-close]', drawer).addEventListener('click', RF.closeBag);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('on')) RF.closeBag(); });
  }
  RF.lineHTML = function (l, editable) {
    var p = RF.CATALOG[l.id];
    return '<div class="line" style="--tint:' + p.tint + '">' +
      '<img src="' + RF.img(l.id) + '" alt="" width="76" height="76">' +
      '<div><h3>' + p.name + '</h3><div class="unit">' + RF.rm(p.price) + '</div></div>' +
      '<div class="end"><span class="amt">' + RF.rm(p.price * l.qty) + '</span>' +
      (editable
        ? '<span class="stepper"><button type="button" data-dec="' + l.id + '" aria-label="One fewer ' + p.short + '">−</button><output>' + l.qty + '</output><button type="button" data-inc="' + l.id + '" aria-label="One more ' + p.short + '">+</button></span>'
        : '<span class="unit">× ' + l.qty + '</span>') +
      '</div></div>';
  };
  function renderDrawer() {
    if (!drawer) return;
    var items = RF.cart.items();
    if (!items.length) {
      body.innerHTML = '<div class="empty"><p>Your bag is empty.</p><a class="link" href="frames.html">See the photo strip frames</a></div>';
      foot.innerHTML = '';
      return;
    }
    body.innerHTML = items.map(function (l) { return RF.lineHTML(l, true); }).join('');
    var sub = RF.cart.subtotal(), left = RF.FREE_OVER - sub, pct = Math.min(100, Math.round(sub / RF.FREE_OVER * 100));
    foot.innerHTML =
      '<div class="progress" role="status"><p>' + (left > 0 ? 'Add <b>' + RF.rm(left) + '</b> more for free delivery in Peninsular Malaysia.' : 'Free delivery in Peninsular Malaysia. RM8 to Sabah, Sarawak and Labuan.') + '</p>' +
      '<span class="bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></div>' +
      '<dl class="totals"><dt>Subtotal</dt><dd>' + RF.rm(sub) + '</dd><dt class="small">Delivery</dt><dd class="small">' + (left > 0 ? 'From ' + RF.rm(RF.SHIP.west) + ', at checkout' : 'Free or RM8, at checkout') + '</dd></dl>' +
      '<a class="btn block" href="checkout.html">Checkout · ' + RF.rm(RF.cart.subtotal()) + '</a>' +
      '<div class="pays" aria-label="Payment methods"><span>FPX</span><span>Visa</span><span>Mastercard</span><span>GrabPay</span></div>';
    if (sub < RF.FREE_OVER) {
      var ups = Object.keys(RF.CATALOG).filter(function (id) { return RF.CATALOG[id].flower && !items.some(function (l) { return l.id === id; }); });
      if (ups.length) body.insertAdjacentHTML('beforeend', '<div class="upsell"><span class="label">From Chapter 1</span>' + ups.map(function (id) {
        var p = RF.CATALOG[id];
        return '<button type="button" class="up" data-inc-new="' + id + '"><img src="' + RF.img(id) + '" alt=""><span>' + p.short + '<br><small>' + RF.rm(p.price) + '</small></span><b aria-hidden="true">+</b><span class="sr">Add ' + p.name + '</span></button>';
      }).join('') + '</div>');
    }
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-inc],[data-dec],[data-open-bag],[data-inc-new]');
    if (!t) return;
    if (t.hasAttribute('data-inc-new')) { RF.cart.add(t.dataset.incNew, 1); return; }
    if (t.hasAttribute('data-open-bag')) { e.preventDefault(); RF.openBag(); return; }
    var id = t.dataset.inc || t.dataset.dec, l = cart.find(function (x) { return x.id === id; });
    if (l) RF.cart.set(id, l.qty + (t.dataset.inc ? 1 : -1));
  });
  var lastFocus;
  RF.openBag = function () {
    if (!drawer) buildDrawer();
    renderDrawer(); lastFocus = document.activeElement;
    scrim.classList.add('on'); drawer.classList.add('on'); drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('[data-close]', drawer).focus(); }, 50);
  };
  RF.closeBag = function () {
    scrim.classList.remove('on'); drawer.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  };

  function paint() {
    var n = RF.cart.count();
    $$('.bag-count').forEach(function (el) { el.textContent = n; el.dataset.n = n; });
    renderDrawer();
  }
  paint();

  RF.addToBag = function (id, qty) {
    RF.cart.add(id, qty);
    RF.openBag();
  };

  /* ---------- toast ---------- */
  var toastEl, toastT;
  RF.toast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on'); clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove('on'); }, 2800);
  };

  /* ---------- mechanical click, synthesised ---------- */
  var actx = null;
  RF.click = function (down) {
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var len = Math.floor(actx.sampleRate * 0.028), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 6);
      var src = actx.createBufferSource(); src.buffer = buf;
      var f = actx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = down ? 3300 : 2400; f.Q.value = 1.1;
      var g = actx.createGain(); g.gain.value = down ? 0.9 : 0.45;
      src.connect(f); f.connect(g); g.connect(actx.destination); src.start();
    } catch (e) {}
  };

  /* ---------- header ---------- */
  var header = $('.header');
  if (header) {
    var onScroll = function () { header.classList.toggle('scrolled', window.scrollY > 8); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }
  var menuBtn = $('.menu-btn'), nav = $('.nav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open')); });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { nav.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); }); });
  }

  /* ---------- quick add buttons on cards ---------- */
  $$('[data-add]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); RF.addToBag(b.dataset.add, 1); });
  });

  var yr = $('[data-year]'); if (yr) yr.textContent = new Date().getFullYear();
  RF.still = still;
})();
