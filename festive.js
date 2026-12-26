/* New Year's decorations: gold and silver bunting, sparkles on the banner, slow confetti.
   To remove after the holidays, delete the <script src="festive.js"> line in index.html.
   The Christmas version (garland, peppermints, snow) is in this file's history. */
(function () {
  var NS = 'http://www.w3.org/2000/svg';
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GOLD = '#D9A928', PALE = '#F0D584', SILVER = '#B9C2CF', NAVY = '#0B1F45';

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  // four-pointed sparkle
  function sparkle(parent, x, y, r, fill) {
    var q = r * 0.16;
    el('path', { d: 'M' + x + ',' + (y - r) + ' Q' + (x + q) + ',' + (y - q) + ' ' + (x + r) + ',' + y + ' Q' + (x + q) + ',' + (y + q) + ' ' + x + ',' + (y + r) +
      ' Q' + (x - q) + ',' + (y + q) + ' ' + (x - r) + ',' + y + ' Q' + (x - q) + ',' + (y - q) + ' ' + x + ',' + (y - r) + 'Z', fill: fill }, parent);
  }

  // ---------- bunting under the sale banner ----------
  function drawBunting(host) {
    var W = host.clientWidth || window.innerWidth, H = 56, n = Math.max(2, Math.round(W / 240)), step = W / n, sag = 16, flags = 8;
    var colors = [NAVY, GOLD, SILVER];
    host.innerHTML = '';
    var svg = el('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true' }, host);
    function y(t) { return 2 + sag * 4 * t * (1 - t); }
    for (var s = 0; s < n; s++) {
      var x0 = s * step, d = 'M' + x0 + ',2';
      for (var i = 0; i < flags; i++) {
        var a = (i + 0.08) / flags, b = (i + 0.92) / flags, m = (a + b) / 2;
        el('path', { d: 'M' + (x0 + a * step) + ',' + y(a) + ' L' + (x0 + b * step) + ',' + y(b) + ' L' + (x0 + m * step) + ',' + (y(m) + 24) + 'Z', fill: colors[(s * flags + i) % 3] }, svg);
      }
      for (var t = 0.05; t <= 1.001; t += 0.05) d += ' L' + (x0 + t * step) + ',' + y(t);
      el('path', { d: d, fill: 'none', stroke: NAVY, 'stroke-width': 1.5 }, svg);
    }
  }

  // ---------- sparkles either side of the banner text ----------
  function decorateBanner(banner) {
    ['left', 'right'].forEach(function (side) {
      var s = document.createElementNS(NS, 'svg');
      s.setAttribute('width', '26'); s.setAttribute('height', '22'); s.setAttribute('viewBox', '0 0 26 22'); s.setAttribute('aria-hidden', 'true');
      var L = side === 'left';
      sparkle(s, L ? 16 : 10, 11, 9, PALE); sparkle(s, L ? 4 : 22, 5, 4, GOLD);
      if (L) banner.insertBefore(s, banner.firstChild); else banner.appendChild(s);
    });
  }

  // ---------- confetti ----------
  function startConfetti() {
    if (reduceMotion) return;
    var c = document.createElement('canvas');
    c.className = 'snow'; c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    var ctx = c.getContext('2d'), bits = [], W, H, dpr = window.devicePixelRatio || 1, colors = [GOLD, PALE, SILVER, NAVY];
    function bit(anywhere) {
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : -12, w: 3 + Math.random() * 3, h: 6 + Math.random() * 4, v: 0.4 + Math.random() * 0.8,
        r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.05, flip: Math.random() * 6.28, vf: 0.02 + Math.random() * 0.04, c: colors[Math.floor(Math.random() * 4)] };
    }
    function size() {
      W = window.innerWidth; H = window.innerHeight;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var target = Math.min(60, Math.round(W / 22));
      while (bits.length < target) bits.push(bit(true));
      bits.length = target;
    }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < bits.length; i++) {
        var f = bits[i];
        f.y += f.v; f.r += f.vr; f.flip += f.vf; f.x += Math.sin(f.flip) * 0.35;
        if (f.y > H + 12) { bits[i] = bit(false); continue; }
        ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.scale(1, Math.cos(f.flip));
        ctx.globalAlpha = 0.7; ctx.fillStyle = f.c; ctx.fillRect(-f.w / 2, -f.h / 2, f.w, f.h); ctx.restore();
      }
      requestAnimationFrame(frame);
    }
    size(); window.addEventListener('resize', size); frame();
  }

  function init() {
    var banner = document.querySelector('.sale-banner');
    if (banner) {
      decorateBanner(banner);
      var g = document.createElement('div'); g.className = 'garland';
      banner.parentNode.insertBefore(g, banner.nextSibling);
      drawBunting(g);
      var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { drawBunting(g); }, 150); });
    }
    startConfetti();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
