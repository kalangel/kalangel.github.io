/* ==========================================================================
   mindmap.js — "Organismus" im Bereich Kenntnisse.
   Canvas zeichnet Orbits, Kanten und Knoten; die HTML-Labels (.mnode) werden
   per transform an ihre Knoten geheftet. Knotenreihenfolge im Markup:
   Kern (0), fünf Gruppen (1–5), vierzehn Blätter (6–19).
   ========================================================================== */
(function () {
  'use strict';

  var cv = document.getElementById('mind-canvas');
  if (!cv) return;

  var ctx = cv.getContext('2d');
  var stage = cv.parentElement;
  var chips = Array.prototype.slice.call(stage.querySelectorAll('.mnode'));
  var reduce =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TAU = Math.PI * 2;

  var seed = 90210;
  function rnd() { return (seed = (seed * 16807) % 2147483647) / 2147483647; }

  // Äste: Winkel der Gruppe + ihre Blätter
  var branches = [
    { ang: 216, leaves: [0, 1, 2] },
    { ang: 144, leaves: [3, 4, 5] },
    { ang: 288, leaves: [6, 7] },
    { ang: 0, leaves: [8, 9] },
    { ang: 72, leaves: [10, 11, 12, 13] }
  ];

  var N = [{ r: 13, ring: 0, ang: 0, parent: -1, kind: 'root' }];
  branches.forEach(function (br, gi) {
    N.push({ r: 8.5, ring: 1, ang: br.ang, parent: 0, kind: 'group', branch: gi });
  });
  branches.forEach(function (br, gi) {
    var n = br.leaves.length;
    br.leaves.forEach(function (_, k) {
      var spread = n === 1 ? 0 : (k / (n - 1) - 0.5) * (n > 3 ? 50 : 36);
      N.push({ r: 5, ring: 2, ang: br.ang + spread, parent: gi + 1, kind: 'leaf', branch: gi });
    });
  });
  N.forEach(function (n, i) {
    n.i = i; n.x = 0; n.y = 0; n.vx = 0; n.vy = 0;
    n.ph = rnd() * TAU; n.sp = 0.18 + rnd() * 0.3; n.amp = 0.012 + rnd() * 0.02;
    n.chip = chips[i] || null;
  });

  var W = 0, H = 0, cx = 0, cy = 0, rx = 0, ry = 0, dpr = 1;

  function layout() {
    N.forEach(function (n) {
      var f = n.ring === 0 ? 0 : n.ring === 1 ? 0.46 : 1;
      var wob = 1 + n.amp * 4;
      var rad = (n.ang * Math.PI) / 180;
      n.tx = cx + Math.cos(rad) * rx * f * wob;
      n.ty = cy + Math.sin(rad) * ry * f * wob;
      n.side = n.kind === 'root' ? 0 : n.tx < cx - 4 ? -1 : 1;
      if (n.x === 0 && n.y === 0) { n.x = n.tx; n.y = n.ty; }
    });
  }

  function fit() {
    var r = cv.getBoundingClientRect();
    if (!r.width) return;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = W * 0.5; cy = H * 0.5;
    rx = Math.min(W * 0.29, H * 0.8); ry = H * 0.38;
    layout();
    if (W) draw(performance.now());
  }

  var visible = true;
  var mx = null, my = null, inf = 0, want = 0, chipHov = -1, hitHov = -1;
  function hv() { return chipHov >= 0 ? chipHov : hitHov; }

  stage.addEventListener('pointermove', function (e) {
    var r = cv.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top; want = 1;
    var best = -1, bd = 1e9;
    N.forEach(function (n) {
      var d = Math.hypot(n.x - mx, n.y - my);
      if (d < n.r + 14 && d < bd) { bd = d; best = n.i; }
    });
    hitHov = best;
  });
  stage.addEventListener('pointerleave', function () {
    want = 0; chipHov = -1; hitHov = -1;
  });
  chips.forEach(function (el, i) {
    el.addEventListener('pointerenter', function () { chipHov = i; });
    el.addEventListener('pointerleave', function () { if (chipHov === i) chipHov = -1; });
  });

  // Hervorhebung: Knoten, sein Ast und die Verbindungen
  function lit(n) {
    var hov = hv();
    if (hov < 0) return 1;
    var h = N[hov];
    if (n.i === hov || n.i === h.parent || h.parent === n.i) return 1;
    if (h.kind === 'group' && n.branch === h.branch) return 1;
    if (h.kind === 'leaf' && n.kind === 'group' && n.branch === h.branch) return 1;
    if (n.kind === 'root') return 1;
    return 0.22;
  }

  function draw(now) {
    if (!W) { fit(); return; }
    var t = now / 1000;
    inf += (want - inf) * 0.08;
    ctx.clearRect(0, 0, W, H);
    ctx.lineCap = 'round';

    // Orbits
    [0.46, 1].forEach(function (f, k) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx * f, ry * f, 0, 0, TAU);
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(13,15,7,' + (k ? 0.2 : 0.28) + ')';
      ctx.stroke();
    });

    // Physik: Drift + Feder zur Sollposition + sanfter Zug zum Cursor
    N.forEach(function (n) {
      var dx0 = n.tx + Math.sin(t * n.sp + n.ph) * H * n.amp - n.x;
      var dy0 = n.ty + Math.cos(t * n.sp * 0.8 + n.ph) * H * n.amp - n.y;
      n.vx += dx0 * 0.045; n.vy += dy0 * 0.045;
      var hovi = hv();
      if (inf > 0.02 && mx !== null && n.kind !== 'root' && (n.i === hovi || n.parent === hovi)) {
        var dx = mx - n.x, dy = my - n.y, d = Math.hypot(dx, dy) || 1;
        var pull = Math.min(d, 10) * 0.06 * inf * (n.i === hovi ? 1 : 0.35);
        n.vx += (dx / d) * pull; n.vy += (dy / d) * pull;
      }
      n.vx *= 0.9; n.vy *= 0.9;
      n.x += n.vx; n.y += n.vy;
    });

    // Kanten
    N.forEach(function (n) {
      if (n.parent < 0) return;
      var pn = N[n.parent];
      var hov = hv();
      var on = hov >= 0 && (n.i === hov || n.parent === hov || (N[hov].kind === 'leaf' && N[hov].parent === n.i));
      var k = Math.min(lit(n), lit(pn));
      ctx.beginPath();
      ctx.moveTo(pn.x, pn.y);
      ctx.lineTo(n.x, n.y);
      ctx.lineWidth = on ? 2.2 : n.kind === 'group' ? 1.6 : 1;
      ctx.strokeStyle = on ? 'rgba(236,48,19,.95)' : 'rgba(13,15,7,' + 0.62 * k + ')';
      ctx.stroke();
    });

    // Knoten
    N.forEach(function (n) {
      var k = lit(n);
      var on = n.i === hv();
      ctx.beginPath();
      ctx.arc(n.x, n.y, n.r * (on ? 1.25 : 1), 0, TAU);
      if (n.kind === 'leaf') {
        ctx.fillStyle = 'rgba(141,157,42,1)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = on ? '#ec3013' : 'rgba(13,15,7,' + 0.85 * k + ')';
        ctx.stroke();
      } else {
        ctx.fillStyle = n.kind === 'root' ? '#ec3013' : 'rgba(13,15,7,' + 0.92 * k + ')';
        ctx.fill();
      }
    });

    // Labels folgen den Knoten
    N.forEach(function (n) {
      if (!n.chip) return;
      var side = n.side;
      var off = n.r + 9;
      var tx = n.kind === 'root' ? n.x : n.x + side * off;
      var ty = n.kind === 'root' ? n.y - n.r - 16 : n.y;
      var px = n.kind === 'root' ? '-50%' : side < 0 ? '-100%' : '0';
      n.chip.style.transform =
        'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) translate(' + px + ',-50%)';
      var o = lit(n);
      if (n._o !== o) { n.chip.style.opacity = o < 1 ? '0.35' : '1'; n._o = o; }
    });
  }

  fit();
  if (window.ResizeObserver) new ResizeObserver(fit).observe(cv);
  else window.addEventListener('resize', fit);

  if (window.IntersectionObserver) {
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { rootMargin: '80px' })
      .observe(cv);
  }

  var t0 = 0;
  function frame(now) {
    if (!reduce) requestAnimationFrame(frame);
    if (now - t0 < 33 || !visible) return;
    t0 = now;
    draw(now);
  }
  requestAnimationFrame(frame);
})();
