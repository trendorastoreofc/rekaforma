/* Chapter 2 frames, live in the browser.
   The three builders (Kenang, Purnama, Sudut) are copied unchanged from the "Rekaforma Photo Strip Frames"
   design file, so what people turn on the site is the model that gets printed. Units are millimetres.
   Needs three.js r128 loaded first. */
(function () {
'use strict';
if (!window.THREE) return;
var DEG = Math.PI/180;
var BASE = (document.currentScript && document.currentScript.src || '').replace(/js\/frames3d\.js.*$/, '');
var loader = new THREE.TextureLoader();
var logoTex = loader.load(BASE + 'img/frames/engrave.png'); logoTex.anisotropy = 8;

function paperTex(src, cb){ var t = loader.load(src, cb); t.encoding = THREE.sRGBEncoding; t.anisotropy = 16; return t; }
/* every strip in a model shares one of two paper materials, so a visitor's own strip shows up everywhere at once */
var paper = null, stripCount = 0;
function newPaper(){
  var mk = function(){ return new THREE.MeshStandardMaterial({roughness:0.38, metalness:0, side:THREE.DoubleSide, envMapIntensity:0.42}); };
  return {a:mk(), b:mk()};
}
function stripMesh(){
  var m = new THREE.Mesh(new THREE.PlaneGeometry(51, 152), stripCount++ % 6 < 3 ? paper.a : paper.b);
  m.receiveShadow = true; m.castShadow = true; return m;
}

/* ---------- from the design file ---------- */
function rr(x, y, w, h, r){
  var s = new THREE.Shape();
  r = Math.min(r, w/2, h/2);
  s.moveTo(x+r, y); s.lineTo(x+w-r, y);
  s.absarc(x+w-r, y+r, r, -Math.PI/2, 0, false);
  s.lineTo(x+w, y+h-r);
  s.absarc(x+w-r, y+h-r, r, 0, Math.PI/2, false);
  s.lineTo(x+r, y+h);
  s.absarc(x+r, y+h-r, r, Math.PI/2, Math.PI, false);
  s.lineTo(x, y+r);
  s.absarc(x+r, y+r, r, Math.PI, 1.5*Math.PI, false);
  return s;
}
function rectHole(x0, y0, x1, y1){
  var p = new THREE.Path();
  p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.closePath();
  return p;
}
function shadowed(m){ m.castShadow = true; m.receiveShadow = true; return m; }
function ext(shape, depth, bevel, z0, mat){
  var geo = new THREE.ExtrudeGeometry(shape, {
    depth: depth - 2*bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 2, curveSegments: 28
  });
  geo.translate(0, 0, z0 + bevel);
  return shadowed(new THREE.Mesh(geo, mat));
}
function slab(shape, height, bevel, y0, mat){
  var geo = new THREE.ExtrudeGeometry(shape, {
    depth: height - 2*bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelOffset: -bevel, bevelSegments: 3, curveSegments: 40
  });
  geo.translate(0, 0, bevel);
  geo.rotateX(-Math.PI/2);
  geo.translate(0, y0, 0);
  return shadowed(new THREE.Mesh(geo, mat));
}
function box(w, h, d, x, y, z, mat){
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return shadowed(m);
}
function setColour(m, hex, o){
  m.body.metalness = o && o.metal ? o.metal : 0;
  m.body.roughness = o && o.rough ? o.rough : 0.78;
  var c = new THREE.Color(hex).convertSRGBToLinear();
  m.body.color.copy(c);
  var lum = 0.299*c.r + 0.587*c.g + 0.114*c.b;
  var d = c.clone();
  if (lum < 0.08) d.lerp(new THREE.Color(0xffffff), 0.1); else d.multiplyScalar(0.5);
  m.line.color.copy(d); m.mark.color.copy(d);
  if (m.frame){
    var fc = new THREE.Color(o && o.frame ? o.frame : hex).convertSRGBToLinear(); m.frame.color.copy(fc);
    var fl = 0.299*fc.r + 0.587*fc.g + 0.114*fc.b, fd = fc.clone(); if (fl < 0.08) fd.lerp(new THREE.Color(0xffffff), 0.25); else fd.multiplyScalar(0.55);
    m.fmark.color.copy(fd);
  }
  if (m.slot && m.frame) m.slot.color.copy(m.frame.color).multiplyScalar(0.3);
  if (m.tint) m.tint.forEach(function(t){ t.color.copy(d); });
}
function buildPurnama(M){
  if (!M.frame){
    M.frame = new THREE.MeshStandardMaterial({color:0xae835b, roughness:0.8, metalness:0});
    M.fmark = new THREE.MeshBasicMaterial({color:0x444444, transparent:true, depthWrite:false, map:logoTex});
  }
  var root = new THREE.Group(), body = new THREE.Group(), one = new THREE.Group(), i, j;
  var W = 122, D = 72, RBK = 17, RFR = 36, H = 14, FLR = 1.8, T = 5.6, ZB = -D/2, ZF = D/2;      /* tray size, back and front corners, rim height, photo wall thickness */
  var foot = function(n){                                                /* outline inset by n, always the same number of points */
    var o = [], c = function(cx, cz, r, a0, a1, m){ for (var k = 0; k <= m; k++){ var q = a0 + (a1 - a0)*k/m; o.push([cx + r*Math.cos(q), cz + r*Math.sin(q)]); } }, w = W/2;
    c(w - RFR, ZF - RFR, RFR - n, Math.PI/2, 0, 28); c(w - RBK, ZB + RBK, Math.max(0.2, RBK - n), 0, -Math.PI/2, 20);
    c(-w + RBK, ZB + RBK, Math.max(0.2, RBK - n), -Math.PI/2, -Math.PI, 20); c(-w + RFR, ZF - RFR, RFR - n, Math.PI, Math.PI/2, 28); return o;
  };
  /* tray profile: [inset, height], from the underside, over the round rim, down a soft cove to the floor */
  var pr = [[3, 0], [1.6, 1.4], [0.5, 3.2], [0, 5]], RM = T/2;
  for (i = 0; i <= 12; i++){ var t = Math.PI - Math.PI*i/12; pr.push([RM + RM*Math.cos(t), H - RM + RM*Math.sin(t)]); }
  for (i = 0; i <= 10; i++){ var u = Math.PI/2*i/10; pr.push([T + 8.5 - 8.5*Math.cos(u), FLR + 8.5 - 8.5*Math.sin(u)]); }
  var vs = [], ix = [], N = foot(0).length;
  pr.forEach(function(q){ foot(q[0]).forEach(function(c){ vs.push(c[0], q[1], c[1]); }); });
  for (j = 0; j < pr.length - 1; j++) for (i = 0; i < N; i++){ var i2 = (i + 1) % N, A = j*N + i, B = j*N + i2; ix.push(A, B, A + N, B, B + N, A + N); }
  var cap = function(row, y, up){ var c = vs.length/3; vs.push(0, y, 0); for (var k = 0; k < N; k++){ var k2 = (k + 1) % N; if (up) ix.push(c, row*N + k, row*N + k2); else ix.push(c, row*N + k2, row*N + k); } };
  cap(pr.length - 1, FLR, true); cap(0, 0, false);
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); g.setIndex(ix);
  var vol = 0; for (i = 0; i < ix.length; i += 3){ var a = ix[i]*3, b = ix[i+1]*3, c = ix[i+2]*3; vol += vs[a]*(vs[b+1]*vs[c+2] - vs[b+2]*vs[c+1]) - vs[a+1]*(vs[b]*vs[c+2] - vs[b+2]*vs[c]) + vs[a+2]*(vs[b]*vs[c+1] - vs[b+1]*vs[c]); }
  if (vol < 0){ for (i = 0; i < ix.length; i += 3){ var tm = ix[i+1]; ix[i+1] = ix[i+2]; ix[i+2] = tm; } g.setIndex(ix); }
  g.computeVertexNormals(); one.add(shadowed(new THREE.Mesh(g, M.body)));
  /* photo wall: straight on the left, a long soft slope on the right that runs down into the rim */
  var XL = -W/2 + RBK - 1.5, PW = 63, XR = XL + PW, XC = XL + PW/2, HP = 176, SF = 17, RT = 14, XE = 43, y0 = 6;
  var wall = function(e){ var f = new THREE.Shape();                     /* e = inset, used for the pocket faces */
    f.moveTo(XL + e, y0); f.lineTo(XE, y0); f.lineTo(XE, H - 0.1); f.bezierCurveTo(25, H - 0.1, XR - e, 30, XR - e, 78); f.lineTo(XR - e, HP - RT);
    f.absarc(XR - RT, HP - RT, RT - e, 0, Math.PI/2, false); f.lineTo(XL + RT, HP - e); f.absarc(XL + RT, HP - RT, RT - e, Math.PI/2, Math.PI, false); f.closePath(); return f; };
  var win = function(){ return rr(XC - 22, SF + 4, 44, 144, 10); };
  var soft = function(shape, depth, bev, z0){ var q = new THREE.ExtrudeGeometry(shape, {depth:depth - 2*bev, bevelEnabled:true, bevelThickness:bev, bevelSize:bev, bevelOffset:-bev, bevelSegments:7, curveSegments:36}); q.translate(0, 0, z0 + bev); return shadowed(new THREE.Mesh(q, M.body)); };
  var full = wall(0); full.holes.push(win()); one.add(soft(full, T, 1.9, ZB));
  var zs = ZB + T - 2.3;                                                 /* strip sits 2.3 mm behind the front face */
  var edge = box(PW - 2*RT + 6, 0.2, 0.9, XC, HP - 0.06, zs, M.line); one.add(edge);
  var st = stripMesh(false); st.position.set(XC, SF + 76, zs); one.add(st);
  var lg = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.1), M.fmark); lg.position.set(0, 7.9, ZF + 0.06); one.add(lg);
  /* props for scale: two rings and a key lying in the tray */
  var gold = new THREE.MeshStandardMaterial({color:0xd9b45f, roughness:0.28, metalness:0.35}), steel = new THREE.MeshStandardMaterial({color:0xb9bcc0, roughness:0.35, metalness:0.4}), rings = new THREE.Group();
  [[10.6, 31, 9, 1.0, 0], [9.4, 40, -2, 1.9, 0.12]].forEach(function(q){ var rg = shadowed(new THREE.Mesh(new THREE.TorusGeometry(q[0], 1, 14, 72), gold)); rg.rotation.set(Math.PI/2 + q[4], 0, 0); rg.position.set(q[1], FLR + q[3], q[2]); rings.add(rg); });
  var key = new THREE.Group(), kb = shadowed(new THREE.Mesh(new THREE.TorusGeometry(6.2, 1.5, 12, 48), steel)); kb.rotation.x = Math.PI/2; key.add(kb);
  key.add(box(26, 1.8, 3, 19.5, 0, 0, steel)); key.add(box(2.6, 1.8, 5, 27, 0, 3.2, steel)); key.add(box(2.6, 1.8, 3.6, 31, 0, 2.6, steel));
  key.position.set(-34, FLR + 1.5, 6); key.rotation.y = -0.32;
  body.add(one); body.add(rings); body.add(key); root.add(body); root.updateMatrixWorld(true);
  var bb = new THREE.Box3().setFromObject(one);
  root.userData.size = [Math.round(bb.max.x - bb.min.x), Math.round(HP), Math.round(D)];
  return {root:root, parts:{one:one}, strips:[st],
    apply:function(e){ st.position.y = SF + 76 + 122*e; },
    explode:function(e){}};
}
function buildSudut2(M){
  var root = new THREE.Group(), body = new THREE.Group();
  var AL = 55*DEG, SA = Math.sin(AL), CA = Math.cos(AL);              /* same 110 degree corner as v1 */
  var RI = 14, T = 6.4, RO = RI + T, H = 168, LW = 61, PF = 10;        /* inner corner radius; wall = 1.2 back + 2 sleeve + 1.2 middle + 0.8 pocket + 1.2 cover */
  var i, a, r, seg = 120;
  /* corner: ribs on the inside between the photos, and round the back */
  var nose = new THREE.Shape(), A0 = -AL, A1 = -Math.PI + AL;          /* angles in (x, z), pointing away from the viewer */
  for (i = 0; i <= seg; i++){ a = A0 + (A1 - A0)*i/seg; r = RO - 0.1 + 1.3*Math.abs(Math.sin(Math.PI*7*i/seg)); if (i) nose.lineTo(r*Math.cos(a), -r*Math.sin(a)); else nose.moveTo(r*Math.cos(a), -r*Math.sin(a)); }
  for (i = seg; i >= 0; i--){ a = A0 + (A1 - A0)*i/seg; r = RI + 0.1 - 1.3*Math.abs(Math.sin(Math.PI*5*i/seg)); nose.lineTo(r*Math.cos(a), -r*Math.sin(a)); }
  nose.closePath(); body.add(slab(nose, H, 0, 0, M.body));
  /* foot: the ribs flare out behind the corner into a scalloped half moon, about 12 mm further back; hidden from the front */
  var FR = 33, FT = 2.2, FH = 17, FA = 35*DEG, FM = 85*DEG, fr = [], nf = 340, rows = [], fi, fj;
  var r0 = function(f){ var q = Math.abs(f); return q < FA ? RO : RO/Math.cos(q - FA); };
  for (fi = 0; fi <= 5; fi++) rows.push([FT*fi/5, 1 - 0.035*(1 - Math.sqrt(1 - Math.pow(1 - fi/5, 2)))]);
  for (fi = 1; fi <= 26; fi++){ var ft = fi/26; rows.push([FT + (FH - FT)*ft, Math.pow(1 - ft, 2.6)]); }
  var fv = [], fx2 = [], NF = 2*(nf + 1);
  rows.forEach(function(w){
    for (fj = 0; fj <= nf; fj++){ var f = -FM + 2*FM*fj/nf, b = r0(f), rib = 1.3*Math.abs(Math.sin(Math.PI*(f + FA)/(10*DEG)))*(Math.abs(f) < FA ? 1 : w[1]), q = b - 0.15 + Math.max(0, FR - b)*w[1] + rib; fv.push(q*Math.sin(f), w[0], -q*Math.cos(f)); }
    for (fj = nf; fj >= 0; fj--){ var f2 = -FM + 2*FM*fj/nf, q2 = r0(f2) - 2.5; fv.push(q2*Math.sin(f2), w[0], -q2*Math.cos(f2)); }
  });
  for (fi = 0; fi < rows.length - 1; fi++) for (fj = 0; fj < NF; fj++){ var fk = (fj + 1) % NF, A = fi*NF + fj, B = fi*NF + fk; fx2.push(A, A + NF, B, B, A + NF, B + NF); }
  [0, rows.length - 1].forEach(function(ro, up){ for (fj = 0; fj < nf; fj++){ var a1 = ro*NF + fj, a2 = a1 + 1, b1 = ro*NF + NF - 1 - fj, b2 = b1 - 1; if (up) fx2.push(a1, b1, a2, a2, b1, b2); else fx2.push(a1, a2, b1, a2, b2, b1); } });
  var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3)); fg.setIndex(fx2); fg.computeVertexNormals();
  body.add(shadowed(new THREE.Mesh(fg, M.body)));
  var LE = LW - 2.6;                                                      /* the sleeve stops short of the open edge, so it does not show from the front */
  var strips = [], stacks = [], paper = new THREE.MeshStandardMaterial({color:0xf4f1ea, roughness:0.6});
  /* wings, built flat: x along the wing, y up, z from the back towards the photo side */
  [1, -1].forEach(function(sd){
    var w = new THREE.Group(), mx = function(x){ return sd > 0 ? x : LW - x; };              /* x measured from the corner */
    var low = function(x0, x1){                                         /* back sleeve: full height at the corner, sweeping down to the open edge */
      var f = new THREE.Shape(), n = 40, k, P = [], q = function(t){ var u = 1 - t; return [3*u*u*t*8 + 3*u*t*t*20 + t*t*t*LE, u*u*u*H + 3*u*u*t*H + 3*u*t*t*70 + t*t*t*64]; };
      for (k = 0; k <= n; k++){ var c = q(k/n); if (c[0] >= x0 - 0.01 && c[0] <= x1 + 0.01) P.push(c); }
      if (P[0][0] > x0 + 0.01) P.unshift([x0, P[0][1]]); if (P[P.length-1][0] < x1 - 0.01) P.push([x1, P[P.length-1][1]]);
      f.moveTo(mx(x0), 0); P.forEach(function(c){ f.lineTo(mx(c[0]), c[1]); }); f.lineTo(mx(x1), 0); f.closePath(); return f; };
    w.add(ext(low(0, LE), 1.2, 0, 0, M.body));                          /* back wall */
    w.add(ext(low(0, 4), 2.02, 0, 1.19, M.body)); w.add(ext(low(LW - 4, LE), 2.02, 0, 1.19, M.body));      /* sleeve sides */
    w.add(box(53, PF, 2.02, LW/2, PF/2, 2.2, M.body));                 /* sleeve floor */
    w.add(box(LW, H, 1.2, LW/2, H/2, 3.8, M.body));                    /* middle wall */
    w.add(box(4, H, 0.82, 2, H/2, 4.8, M.body)); w.add(box(4, H, 0.82, LW - 2, H/2, 4.8, M.body)); w.add(box(53, PF, 0.82, LW/2, PF/2, 4.8, M.body));   /* photo pocket */
    var c = rr(0, 0, LW, H, 0.4); c.holes.push(rr(LW/2 - 22, PF + 4, 44, 144, 5));
    w.add(ext(c, 1.2, 0.3, 5.2, M.body));                               /* cover */
    w.add(box(53, 0.2, 0.8, LW/2, H + 0.02, 4.8, M.line));
    var fx = mx(LW), hi = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, H, 24), M.body)); hi.position.set(fx, H/2, 4.8); w.add(hi);   /* rounded open edge */
    if (sd > 0){ var lg = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.1), M.fmark); lg.position.set(LW/2, 7, T + 0.04); w.add(lg); }
    var st = stripMesh(false); st.position.set(LW/2, PF + 76, 4.75); w.add(st); strips.push(st);
    for (i = 0; i < 2; i++){                                            /* the spares: four behind, one that lifts out in the storage view */
      var sk = new THREE.Group(); sk.add(box(51, 152, i ? 0.3 : 1.1, 0, 0, 0, paper));
      var s2 = stripMesh(false); s2.position.z = i ? -0.22 : -0.62; s2.rotation.y = Math.PI; sk.add(s2);
      sk.position.set(LW/2, PF + 76, i ? 1.42 : 2.55); w.add(sk); strips.push(sk); if (i) stacks.push(sk);
    }
    if (sd > 0){ w.position.set(RO*CA, 0, -RO*SA); w.rotation.y = -(Math.PI/2 - AL); }
    else { w.position.set(-RO*CA - LW*SA, 0, -RO*SA + LW*CA); w.rotation.y = Math.PI/2 - AL; }
    body.add(w);
  });
  var b0 = new THREE.Box3().setFromObject(body); body.position.z = -(b0.min.z + b0.max.z)/2;
  root.add(body); root.updateMatrixWorld(true);
  var bb = new THREE.Box3().setFromObject(root);
  root.userData.size = [Math.round(bb.max.x - bb.min.x), H, Math.round(bb.max.z - bb.min.z)];
  return {root:root, parts:{body:body}, strips:strips,
    apply:function(e){ strips[0].position.y = strips[3].position.y = PF + 76 + 172*e; },
    explode:function(e){ root.rotation.y = Math.PI*e; stacks[0].position.y = PF + 76 + 60*Math.max(0, 2*e - 1); }};
}
function buildTegak(M){
  if (!M.frame){
    M.frame = new THREE.MeshStandardMaterial({color:0xae835b, roughness:0.8, metalness:0});
    M.fmark = new THREE.MeshBasicMaterial({color:0x444444, transparent:true, depthWrite:false, map:logoTex});
  }
  var root = new THREE.Group(), block = new THREE.Group(), frame = new THREE.Group(), lean = new THREE.Group();
  var BH = 18, SD = 10, LEAN = 6*DEG, SZ = -1;                       /* block height, slot depth, lean, slot centre */
  var T = 3.0, zs = T/2 - 1.2 - 0.4, HW = 31.5, FH = 173, RT = 15;   /* frame: 1.2 front, 0.8 pocket, 1.0 back */
  var WX = 22, WY0 = 20, WY1 = 164, WR = 6;                          /* back window 44 x 144 */
  var FX = 24, FY1 = 165.5;                                          /* front window 48 wide, so almost none of the photo is hidden */
  var clean = function(pts){ var o = []; pts.forEach(function(q){ var l = o[o.length - 1]; if (!l || l.distanceTo(q) > 0.05) o.push(q); });
    if (o[0].distanceTo(o[o.length - 1]) < 0.05) o.pop(); return o; };

  /* block: a stadium. Front and back: a smooth label panel in the middle, reeded grooves either side, plain round ends.
     The logo is engraved on the front panel: a standing wall when printed, so it comes out crisp. */
  var R = 17.5, A = 1.3, PX = 15, L2 = 29, P = (L2 - PX)/5, fp = [], i;
  var edge = function(x){ var u = Math.abs(x); return u <= PX ? R : R - A*(1 - Math.abs(Math.cos(Math.PI*(u - PX)/P))); };
  for (i = 0; i <= 140; i++){ var x = -L2 + 2*L2*i/140; fp.push(new THREE.Vector2(x, -edge(x))); }
  for (i = 1; i < 28; i++){ var a1 = -Math.PI/2 + Math.PI*i/28; fp.push(new THREE.Vector2(L2 + R*Math.cos(a1), R*Math.sin(a1))); }
  for (i = 0; i <= 140; i++){ var x2 = L2 - 2*L2*i/140; fp.push(new THREE.Vector2(x2, edge(x2))); }
  for (i = 1; i < 28; i++){ var a2 = Math.PI/2 + Math.PI*i/28; fp.push(new THREE.Vector2(-L2 + R*Math.cos(a2), R*Math.sin(a2))); }
  block.add(slab(new THREE.Shape(clean(fp)), BH, 0.6, 0, M.frame));
  block.add(box(2*HW + 0.4, 0.2, T + 0.4, 0, BH + 0.02, SZ, M.line));   /* slot shadow line */
  var lg = new THREE.Mesh(new THREE.PlaneGeometry(24, 4.1), M.fmark);    /* engraved on the front panel */
  lg.position.set(0, BH/2 - 0.3, R + 0.05); block.add(lg);

  /* frame: plain plate, square bottom for the slot, round top corners */
  var body = new THREE.Shape();
  body.moveTo(-HW, 0); body.lineTo(HW, 0); body.lineTo(HW, FH - RT);
  body.absarc(HW - RT, FH - RT, RT, 0, Math.PI/2, false); body.lineTo(-HW + RT, FH);
  body.absarc(-HW + RT, FH - RT, RT, Math.PI/2, Math.PI, false); body.closePath();
  var back = body.clone(), mid = body.clone();
  body.holes.push(rr(-FX, WY0, 2*FX, FY1 - WY0, WR)); back.holes.push(rr(-WX, WY0, 2*WX, WY1 - WY0, WR)); mid.holes.push(rr(-26, 15.5, 52, 154, 3));
  frame.add(ext(body, 1.2, 0.3, 0.3, M.body)); frame.add(ext(mid, 0.82, 0, -0.51, M.body)); frame.add(ext(back, 1.0, 0.3, -T/2, M.body));
  /* three soft lines on BOTH faces: up one side, over the top, down the other, running straight
     down to just above the block (they stop 0.6 mm clear of the slot, so the plain bottom still slides in) */
  var YEND = 10.6;
  if (!M.lmark) M.lmark = new THREE.MeshBasicMaterial({color:0x6f6a62, transparent:true, opacity:0.9, depthWrite:false, map:logoTex});
  [[1.3, 1], [3.75, 1], [6.2, 1], [1.6, -1], [4.7, -1], [7.8, -1]].forEach(function(q0){
    var o = q0[0], fr = q0[1] > 0, wx = fr ? FX : WX, RIB = fr ? 1.05 : 1.25, r = WR + o, cx = wx - WR, cy = (fr ? FY1 : WY1) - WR, xs = wx + o, pts = [], k;
    for (k = 0; k <= 30; k++) pts.push([-xs, YEND + (cy - YEND)*k/30]);
    for (k = 1; k <= 16; k++){ var a1 = Math.PI - Math.PI/2*k/16; pts.push([-cx + r*Math.cos(a1), cy + r*Math.sin(a1)]); }
    for (k = 1; k < 12; k++) pts.push([-cx + 2*cx*k/12, cy + r]);
    for (k = 0; k <= 16; k++){ var a2 = Math.PI/2 - Math.PI/2*k/16; pts.push([cx + r*Math.cos(a2), cy + r*Math.sin(a2)]); }
    for (k = 1; k <= 30; k++) pts.push([xs, cy - (cy - YEND)*k/30]);
    [q0[1]].forEach(function(side){
      var z = side*(T/2 - (fr ? 0.1 : 0.25));
      var curve = new THREE.CatmullRomCurve3(pts.map(function(q){ return new THREE.Vector3(q[0], q[1], z); }), false, 'centripetal');
      frame.add(shadowed(new THREE.Mesh(new THREE.TubeGeometry(curve, 480, RIB, 12, false), M.body)));
      [-xs, xs].forEach(function(x){                                   /* flat ends, square to the block */
        var cap = new THREE.Mesh(new THREE.CircleGeometry(RIB, 16), M.body);
        cap.position.set(x, YEND, z); cap.rotation.x = Math.PI/2; frame.add(cap);
      });
    });
  });
  var strip = stripMesh(false);
  strip.position.set(0, (WY0 + WY1)/2, zs); frame.add(strip);
  lean.add(frame); lean.rotation.x = -LEAN; lean.position.set(0, BH - SD, SZ);
  root.add(block); root.add(lean);
  root.updateMatrixWorld(true);
  var bb = new THREE.Box3().setFromObject(root);
  root.userData.size = [Math.round(bb.max.x - bb.min.x), Math.round(bb.max.y - bb.min.y), Math.round(bb.max.z - bb.min.z)];
  var sHome = strip.position.clone();
  return {root:root, parts:{frame:frame, block:block}, strips:[strip],
    apply:function(e){ strip.position.copy(sHome); strip.position.y += 92*e; },
    explode:function(e){ frame.position.y = 46*e; }};
}
/* ---------- end of the design file ---------- */

var BUILD = {kenang:buildTegak, purnama:buildPurnama, sudut:buildSudut2};
var VIEW = {                       /* camera target height, how much to fit, resting angle */
  kenang:{y:92, h:212, w:150, th:-0.42, ph:1.36}, purnama:{y:80, h:214, w:178, th:-0.36, ph:1.24}, sudut:{y:84, h:206, w:176, th:0.12, ph:1.32}
};
function materials(){
  var std = function(){ return new THREE.MeshStandardMaterial({color:0x888888, roughness:0.82, metalness:0, envMapIntensity:0.42}); };
  var mark = function(){ return new THREE.MeshBasicMaterial({color:0x444444, transparent:true, depthWrite:false, map:logoTex}); };
  return {body:std(), frame:std(), line:new THREE.MeshStandardMaterial({color:0x444444, roughness:0.95}), mark:mark(), fmark:mark(), lmark:mark()};
}
function build(name){
  paper = newPaper(); stripCount = 0;
  var M = materials(), m = BUILD[name](M); m.M = M; m.paper = paper; m.name = name;
  /* the rings and key in the tray are props: keep them a soft brass and steel instead of blown-out white */
  m.root.traverse(function(o){ var t = o.material; if (t && t.metalness > 0.2 && !t.tamed){ t.tamed = true; t.color.convertSRGBToLinear(); t.metalness = 0.75; t.envMapIntensity = 0.7; } });
  return m;
}
function colour(m, c){ setColour(m.M, c.hex, {frame:c.base || c.hex, rough:0.82}); }

/* soft room: a warm white box with a big window on the left */
function room(renderer){
  var s = new THREE.Scene(), box = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({color:0x8d857c, side:THREE.BackSide})); s.add(box);
  [[-4.9, 1.5, 1, 0.1, 6, 7, 5.2], [1, 4.9, 0, 7, 0.1, 7, 3.4], [4.9, 1, 2, 0.1, 4, 4, 1.3]].forEach(function(p){
    var l = new THREE.Mesh(new THREE.BoxGeometry(p[3], p[4], p[5]), new THREE.MeshBasicMaterial({color:new THREE.Color(p[6], p[6]*0.97, p[6]*0.92)})); l.position.set(p[0], p[1], p[2]); s.add(l); });
  var g = new THREE.PMREMGenerator(renderer), t = g.fromScene(s, 0.05).texture; g.dispose(); return t;
}

function mount(canvas, opt){
  opt = opt || {};
  var renderer = new THREE.WebGLRenderer({canvas:canvas, antialias:true, alpha:true, preserveDrawingBuffer:!!opt.still});
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(opt.ratio || Math.min(window.devicePixelRatio || 1, 2));
  var scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 10, 4000);
  scene.environment = room(renderer);
  var key = new THREE.DirectionalLight(0xfff6ea, 0.68); key.position.set(-230, 330, 260); key.target.position.set(0, 70, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.5; key.shadow.radius = 5;
  var sc = key.shadow.camera; sc.left = -170; sc.right = 170; sc.top = 200; sc.bottom = -150; sc.near = 80; sc.far = 1000;
  scene.add(key, key.target);
  var rim = new THREE.DirectionalLight(0xffffff, 0.18); rim.position.set(260, 180, -200); scene.add(rim);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({color:new THREE.Color(opt.shadow || '#2b0d0a'), opacity:opt.shadowOpacity || 0.34}));
  ground.rotation.x = -Math.PI/2; ground.receiveShadow = true; scene.add(ground);

  var models = {}, cur = null, tex = {a:null, b:null}, orbit = {th:0, ph:1.3, zoom:1}, drop = 0, goal = 0, moved = false, need = true, seen = true, dead = false;
  function use(name){
    if (!models[name]){ models[name] = build(name); scene.add(models[name].root); }
    Object.keys(models).forEach(function(k){ models[k].root.visible = k === name; });
    cur = models[name]; cur.apply(drop); paint(); if (!moved){ orbit.th = VIEW[name].th; orbit.ph = VIEW[name].ph; } need = true; return cur;
  }
  function paint(){ if (!cur) return; ['a', 'b'].forEach(function(k){ var p = cur.paper[k]; if (tex[k] && p.map !== tex[k]){ p.map = tex[k]; p.needsUpdate = true; } }); need = true; }
  function camera(){
    var v = VIEW[cur.name], asp = canvas.clientWidth/Math.max(1, canvas.clientHeight), t = Math.tan(cam.fov*DEG/2), pad = opt.pad || 1.14;
    var d0 = (opt.shift || 0)*v.h, d = Math.max(v.h/(2*t), v.w/(2*t*asp))*pad*orbit.zoom, y = v.y - d0, s = Math.sin(orbit.ph);
    cam.position.set(d*s*Math.sin(orbit.th), y + d*Math.cos(orbit.ph), d*s*Math.cos(orbit.th)); cam.lookAt(0, y, 0);
  }
  function size(){
    var w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w/h; cam.updateProjectionMatrix(); need = true;
  }
  function draw(){ camera(); renderer.render(scene, cam); }
  var ease = function(k){ return k*k*(3 - 2*k); };
  function tick(){
    if (dead) return;
    requestAnimationFrame(tick);
    if (!seen || !cur || opt.still) return;
    if (Math.abs(goal - drop) > 0.001){ drop += (goal - drop)*0.075; if (Math.abs(goal - drop) < 0.002) drop = goal; cur.apply(drop); need = true; }
    if (need){ need = false; draw(); }
  }
  /* drag to turn; vertical swipes still scroll the page */
  if (opt.turn !== false && !opt.still){
    var px = null, py = 0; canvas.style.touchAction = 'pan-y'; canvas.style.cursor = 'grab';
    canvas.addEventListener('pointerdown', function(e){ px = e.clientX; py = e.clientY; canvas.style.cursor = 'grabbing'; try { canvas.setPointerCapture(e.pointerId); } catch (x) {} });
    canvas.addEventListener('pointermove', function(e){ if (px === null) return; orbit.th -= (e.clientX - px)*0.009; if (e.pointerType === 'mouse') orbit.ph = Math.min(1.52, Math.max(0.7, orbit.ph - (e.clientY - py)*0.005)); px = e.clientX; py = e.clientY; if (!moved){ moved = true; if (opt.onturn) opt.onturn(); } need = true; });
    var up = function(){ px = null; canvas.style.cursor = 'grab'; }; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', function(e){ var k = {ArrowLeft:-0.2, ArrowRight:0.2}[e.key]; if (k){ e.preventDefault(); orbit.th += k; moved = true; need = true; } });
  }
  if (window.ResizeObserver) new ResizeObserver(size).observe(canvas); else window.addEventListener('resize', size);
  if (window.IntersectionObserver && !opt.still) new IntersectionObserver(function(e){ seen = e[0].isIntersecting; need = true; }).observe(canvas);
  size();
  var api = {
    use:use, scene:scene, cam:cam, key:key, renderer:renderer, orbit:orbit, ground:ground, draw:draw,
    model:function(){ return cur; },
    colour:function(c){ colour(cur, c); need = true; },
    /* out = 1 lifts the strip clear of the frame, 0 puts it home */
    strip:function(out, now){ goal = out; if (now){ drop = out; cur.apply(out); } need = true; },
    paper:function(a, b, cb){ var n = 0, done = function(){ if (++n === (b ? 2 : 1)){ paint(); if (cb) cb(); } }; tex.a = paperTex(a, done); if (b) tex.b = paperTex(b, done); else tex.b = tex.a; },
    face:function(name){ moved = false; var v = VIEW[name || cur.name]; orbit.th = v.th; orbit.ph = v.ph; need = true; },
    stop:function(){ dead = true; renderer.dispose(); }
  };
  logoTex.onUpdate = function(){ need = true; };
  tick(); return api;
}
window.RF3D = {mount:mount, build:build, colour:colour, VIEW:VIEW,
  ok:(function(){ try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { return false; } })()};
})();
