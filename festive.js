/* Seasonal decorations: garland, peppermints, falling snow.
   To remove after the holidays, delete the <script src="festive.js"> line in index.html. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  // ---------- peppermint candy (pinwheel) ----------
  function peppermint(parent, cx, cy, r, rot) {
    var g = el('g', { transform: 'translate(' + cx + ',' + cy + ') rotate(' + (rot || 0) + ')' }, parent);
    el('circle', { r: r, fill: '#FFFFFF', stroke: '#D9DDE3', 'stroke-width': Math.max(0.6, r * 0.06) }, g);
    for (var i = 0; i < 6; i++) {
      var a0 = (i / 6) * Math.PI * 2, a1 = a0 + Math.PI / 6;
      var x0 = Math.cos(a0) * r * 0.92, y0 = Math.sin(a0) * r * 0.92;
      var x1 = Math.cos(a1) * r * 0.92, y1 = Math.sin(a1) * r * 0.92;
      // curved wedge = pinwheel swirl
      var c = Math.cos(a0 + 0.9) * r * 0.55, d = Math.sin(a0 + 0.9) * r * 0.55;
      el('path', { d: 'M0,0 Q' + c + ',' + d + ' ' + x0 + ',' + y0 + ' A' + r * 0.92 + ',' + r * 0.92 + ' 0 0 1 ' + x1 + ',' + y1 + ' Q' + c * 0.6 + ',' + d * 0.6 + ' 0,0Z', fill: '#C8102E' }, g);
    }
    el('circle', { r: r * 0.16, fill: '#FFFFFF' }, g);
    // little cellophane twists
    el('path', { d: 'M' + (-r) + ',0 l' + (-r * 0.55) + ',' + (-r * 0.45) + ' l0,' + (r * 0.9) + 'Z', fill: '#EEF2F6', stroke: '#D9DDE3', 'stroke-width': 0.6 }, g);
    el('path', { d: 'M' + r + ',0 l' + (r * 0.55) + ',' + (-r * 0.45) + ' l0,' + (r * 0.9) + 'Z', fill: '#EEF2F6', stroke: '#D9DDE3', 'stroke-width': 0.6 }, g);
    return g;
  }

  // deterministic pseudo-random so the garland looks the same on every load
  var seed = 7;
  function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }

  // ---------- garland under the sale banner ----------
  function drawGarland(host) {
    var W = host.clientWidth || window.innerWidth, H = 56, swag = 200;
    seed = 7;
    host.innerHTML = '';
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, host);
    var greens = ['#1E5631', '#2E6B3A', '#3D7A45', '#16472A'];
    var n = Math.max(2, Math.round(W / swag)), step = W / n;
    var dips = [];
    for (var s = 0; s < n; s++) {
      var x0 = s * step, x1 = x0 + step, sag = 22;
      // needles along a drooping curve
      for (var t = 0; t <= 1.0001; t += 0.012) {
        var x = x0 + (x1 - x0) * t;
        var y = 6 + sag * 4 * t * (1 - t);
        for (var k = 0; k < 3; k++) {
          var ang = (rnd() * 2 - 1) * 1.3 + (k - 1) * 0.9, len = 6 + rnd() * 6;
          el('line', { x1: x, y1: y, x2: x + Math.cos(ang) * len, y2: y + Math.sin(ang) * len * 0.9,
            stroke: greens[Math.floor(rnd() * greens.length)], 'stroke-width': 1.6, 'stroke-linecap': 'round' }, svg);
        }
      }
      dips.push({ x: x0 + step / 2, y: 6 + sag });
      // red berry cluster at each swag peak (joins)
      for (var b = 0; b < 4; b++) {
        el('circle', { cx: x0 + (rnd() * 8 - 4), cy: 8 + (rnd() * 8 - 4), r: 2.6, fill: '#B3001B' }, svg);
      }
    }
    // peppermints hung at the low point of every other swag
    dips.forEach(function (d, i) { if (i % 2 === 0) peppermint(svg, d.x, d.y + 8, 9, i * 23); });
  }

  // ---------- banner peppermints ----------
  function decorateBanner(banner) {
    ['left', 'right'].forEach(function (side, i) {
      var s = document.createElementNS(NS, 'svg');
      s.setAttribute('width', '22'); s.setAttribute('height', '22'); s.setAttribute('viewBox', '-14 -11 28 22');
      s.setAttribute('aria-hidden', 'true'); s.setAttribute('class', 'mint mint-' + side);
      peppermint(s, 0, 0, 8, i * 40);
      if (side === 'left') banner.insertBefore(s, banner.firstChild); else banner.appendChild(s);
    });
  }

  // ---------- snow ----------
  function startSnow() {
    var c = document.createElement('canvas');
    c.className = 'snow'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), flakes = [], W, H, dpr = window.devicePixelRatio || 1;
    function size() {
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.min(140, Math.round(W / 10));
      while (flakes.length < target) flakes.push(newFlake(true));
      flakes.length = target;
    }
    function newFlake(anywhere) {
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -10, r: 1 + Math.random() * 2.6,
        v: 0.35 + Math.random() * 0.9, sway: Math.random() * Math.PI * 2, swaySpeed: 0.005 + Math.random() * 0.015,
        a: 0.45 + Math.random() * 0.45 };
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i];
        f.y += f.v; f.sway += f.swaySpeed; f.x += Math.sin(f.sway) * 0.4;
        if (f.y > H + 10) { flakes[i] = newFlake(false); continue; }
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(155,178,208,' + f.a + ')';   // pale blue so it shows on white
        ctx.fill();
      }
      if (!reduceMotion) requestAnimationFrame(frame);
    }
    size(); window.addEventListener('resize', size); frame();
  }

  function init() {
    var banner = document.querySelector('.sale-banner');
    if (banner) {
      decorateBanner(banner);
      var g = document.createElement('div'); g.className = 'garland';
      banner.parentNode.insertBefore(g, banner.nextSibling);
      drawGarland(g);
      var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { drawGarland(g); }, 150); });
    }
    startSnow();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
