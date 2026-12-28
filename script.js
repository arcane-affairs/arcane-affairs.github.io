(function () {
  // =====================================================================
  //  Prices, stock status, the sale and all codes now live in the Supabase
  //  database (tables: products, settings, promo_codes, referrers, unlock_codes).
  //  The values below are only fallbacks used until the database answers.
  // =====================================================================
  var SUPABASE_URL = 'https://kxraoamserastokrokxj.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_N_hVRIvbXj1mg4GsaiL_4A_3v2-VQzl';   // public key, safe to publish
  var LIST_PRICE = 29;
  var CUSTOM_PRICE = 33;
  var SALE = { active: true, amount: 5 };
  var REFERRAL_DISCOUNT = 5;
  var VENMO_USER = 'arcane-affairs';

  // Catalog artwork. Status and price here are overridden by the database.
  // img: the artwork in assets/ (shield + wordmark; its own lettering is covered).
  // lines: the department lettering, drawn with the lettering rules below (*of* = italic connector).
  // lead: extra line spacing, where the tail of the f would sit on an A like an accent.
  var PRODUCTS = [
    { code: 'REQ-CUSTOM', name: 'Custom Departmental Designation', img: 'assets/1795815723521_image.png', custom: true, lines: ['[CUSTOM DESIGNATION', 'HERE]'] },
    { code: 'REQ-01', name: 'Institute of Advanced Hippopotamus Studies', img: 'assets/1795815590243_image.png', lines: ['INSTITUTE *of* ADVANCED', 'HIPPOPOTAMUS STUDIES'] },
    { code: 'REQ-02', name: 'Office of Hyperspace Exploration', img: 'assets/1795817457095_image.png', status: 'soldout', lines: ['OFFICE *of* HYPERSPACE', 'EXPLORATION'] },
    { code: 'REQ-03', name: 'Institute of Parmesan & Grating Sciences', img: 'assets/1795815579103_image.png', lines: ['INSTITUTE *of* PARMESAN', '& GRATING SCIENCES'] },
    { code: 'REQ-04', name: 'Department of Feline Psychology', img: 'assets/1795815590243_image.png', status: 'low', lines: ['DEPARTMENT *of* FELINE', 'PSYCHOLOGY'] },
    { code: 'REQ-05', name: 'Interdimensional Studies', img: 'assets/1795817511330_image.png', lines: ['INTERDIMENSIONAL', 'STUDIES'] },
    { code: 'REQ-06', name: 'Office of Non-Euclidean Banana Affairs', img: 'assets/1795815599060_image.png', lines: ['OFFICE *of* NON-EUCLIDEAN', 'BANANA AFFAIRS'] },
    { code: 'REQ-07', name: 'Office of Undergraduate AI Detection', img: 'assets/1795817435198_image.png', lines: ['OFFICE *of* UNDERGRADUATE', 'AI DETECTION'] },
    { code: 'REQ-08', name: 'Center for Advanced Potato Development', img: 'assets/1795815639127_image.png', lines: ['CENTER *for* ADVANCED', 'POTATO DEVELOPMENT'] },
    { code: 'REQ-09', name: 'Dept. of Intergalactic Affairs', img: 'assets/1795817441300_image.png', lines: ['DEPT. *of* INTERGALACTIC', 'AFFAIRS'] },
    { code: 'REQ-10', name: 'Center for Neonatal Geroscience', img: 'assets/1795817376975_image.png', lines: ['CENTER *for* NEONATAL', 'GEROSCIENCE'] },
    { code: 'REQ-11', name: 'Center for Undivided Awareness', img: 'assets/1795817376975_image.png', lines: ['CENTER *for* UNDIVIDED', 'AWARENESS'] },
    { code: 'REQ-12', name: 'Division of Zazazazazaza', img: 'assets/1795817376975_image.png', lead: 1.1, lines: ['DIVISION *of*', 'ZAZAZAZAZAZA'] },
    { code: 'REQ-13', name: 'Institute of Applied Looksmaxxing', img: 'assets/1795817376975_image.png', lead: 1.1, lines: ['INSTITUTE *of* APPLIED', 'LOOKSMAXXING'] },
    { code: 'REQ-14', name: 'Office of AI Slop Prevention', img: 'assets/1795817376975_image.png', lines: ['OFFICE *of* AI SLOP', 'PREVENTION'] },
    // Featured item: shown in its own section above the catalog (img is a full mockup, no lettering overlay)
    { code: 'REQ-04-SW', name: 'Department of Feline Psychology Crewneck', price: 51, featured: true, garment: 'sweatshirt',
      // pictures in the viewer; for each, the first file that exists is used (zoom: sharper file if there is one)
      views: [
        { label: 'Front & back', w: 2660, h: 1320, bg: '#D2D2D2',
          imgs: ['assets/feline-crewneck.jpg', 'assets/feline-crewneck-photo-hires.png'],
          zoomImgs: ['assets/feline-crewneck-zoom.jpg', 'assets/feline-crewneck-photo-hires.png'] },
        { label: 'Back design', w: 2240, h: 1919, bg: '#FFFFFF', imgs: ['assets/feline-back-design.png'] }
      ],
      desc: 'Heather grey crewneck sweatshirt. Front: the department crest. Back: a session in progress.' },
    { code: 'REQ-09-SW', name: 'Department of Intergalactic Affairs Crewneck', price: 51, featured: true, garment: 'sweatshirt',
      views: [
        { label: 'Front & back', w: 2660, h: 1320, bg: '#D2D2D2', imgs: ['assets/intergalactic-crewneck.jpg'], zoomImgs: ['assets/intergalactic-crewneck-zoom.jpg'] },
        { label: 'Back design', w: 2400, h: 2036, bg: '#FFFFFF', imgs: ['assets/intergalactic-back-design.png'] }
      ],
      desc: 'Heather grey crewneck sweatshirt. Front: the department crest. Back: a strategy meeting.' }
  ];

  // =====================================================================

  // ---------- database ----------
  function api(path, body) {
    var opts = { headers: { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' } };
    if (body !== undefined) { opts.method = 'POST'; opts.body = JSON.stringify(body); }
    return fetch(SUPABASE_URL + '/rest/v1/' + path, opts).then(function (res) {
      return res.json().catch(function () { return null; }).then(function (data) {
        if (!res.ok) { var err = new Error((data && data.message) || 'request failed'); err.data = data; throw err; }
        return data;
      });
    });
  }
  function rpc(fn, args) { return api('rpc/' + fn, args); }

  var LETTERING = 'assets/lettering.svg?v=2';   // glyph outlines; bump v when lettering.svg changes
  // Advances, kerning (font units) and the lettering spec, generated by build_web.py from the print fonts.
  var METRICS = {"upemR":1000,"upemI":1000,"capRatio":0.65,"R":{"names":{"A":"A","B":"B","C":"C","D":"D","E":"E","F":"F","G":"G","H":"H","I":"I","J":"J","K":"K","L":"L","M":"M","N":"N","O":"O","P":"P","Q":"Q","R":"R","S":"S","T":"T","U":"U","V":"V","W":"W","X":"X","Y":"Y","Z":"Z","0":"zero","1":"one","2":"two","3":"three","4":"four","5":"five","6":"six","7":"seven","8":"eight","9":"nine"," ":"space","&":"ampersand",".":"period",",":"comma","'":"quotesingle","’":"quoteright","-":"hyphen",":":"colon","/":"slash","(":"parenleft",")":"parenright","?":"question","!":"exclam","[":"bracketleft","]":"bracketright"},"adv":{"A":702,"B":601,"C":710,"D":758,"E":568,"F":524,"G":726,"H":807,"I":348,"J":350,"K":710,"L":585,"M":907,"N":798,"O":762,"P":571,"Q":762,"R":730,"S":475,"T":679,"U":740,"V":684,"W":953,"X":722,"Y":605,"Z":601,"0":497,"1":497,"2":497,"3":497,"4":497,"5":497,"6":497,"7":497,"8":497,"9":497," ":213,"&":771,".":236,",":236,"'":213,"’":241,"-":289,":":260,"/":401,"(":311,")":311,"?":383,"!":264,"[":340,"]":340},"kern":{"AB":-4,"AC":-27,"AD":-4,"AE":-4,"AF":-4,"AG":-27,"AH":-4,"AI":-4,"AK":-4,"AL":-4,"AN":-4,"AO":-27,"AP":-4,"AQ":-27,"AR":-4,"AT":-95,"AU":-14,"AV":-134,"AW":-134,"AY":-75,"A’":-107,"BA":-6,"BJ":-7,"BT":-14,"BV":-29,"BW":-29,"BX":-13,"BY":-23,"CA":-3,"CX":-4,"CY":-7,"DA":-34,"DC":7,"DG":7,"DJ":-4,"DO":7,"DQ":7,"DT":-20,"DV":-38,"DW":-38,"DX":-38,"DY":-24,"D.":-29,"D,":-29,"D/":-32,"D)":-6,"D]":-6,"FA":-76,"F.":-29,"F,":-29,"F/":-13,"GJ":-7,"GT":-7,"GV":-10,"GW":-10,"GX":-6,"GY":-6,"KC":-17,"KG":-17,"KO":-17,"KQ":-17,"KT":-7,"LT":-117,"LV":-26,"LW":-26,"LY":-26,"L’":-55,"NA":-4,"N.":-9,"N,":-9,"OA":-34,"OC":7,"OG":7,"OJ":-4,"OO":7,"OQ":7,"OT":-20,"OV":-38,"OW":-38,"OX":-38,"OY":-24,"O.":-29,"O,":-29,"O/":-32,"O)":-6,"O]":-6,"PA":-87,"PX":-6,"P&":-18,"P.":-82,"P,":-82,"P/":-20,"QA":-34,"QC":7,"QG":7,"QJ":-4,"QO":7,"QQ":7,"QT":-20,"QV":-38,"QW":-38,"QX":-38,"QY":-24,"Q.":-29,"Q,":-29,"Q/":-32,"Q)":-6,"Q]":-6,"RA":28,"RC":-10,"RG":-10,"RO":-10,"RQ":-10,"RT":-100,"RU":-6,"RV":-115,"RW":-115,"RY":-80,"R)":-10,"R]":-10,"TA":-85,"TC":-20,"TG":-20,"TO":-20,"TQ":-20,"TV":40,"TW":40,"TY":4,"T&":-39,"T.":-91,"T,":-91,"T-":-61,"T:":-75,"T/":-77,"UA":-22,"UJ":-6,"VA":-133,"VC":-38,"VG":-38,"VO":-38,"VQ":-38,"VS":-29,"V&":-86,"V.":-114,"V,":-114,"V-":-66,"V:":-100,"V/":-115,"WA":-133,"WC":-38,"WG":-38,"WO":-38,"WQ":-38,"WS":-29,"W&":-86,"W.":-114,"W,":-114,"W-":-66,"W:":-100,"W/":-115,"XC":-38,"XG":-38,"XO":-38,"XQ":-38,"X-":-45,"YA":-62,"YC":-24,"YG":-24,"YO":-24,"YQ":-24,"YS":-4,"YT":28,"Y&":-16,"Y.":-83,"Y,":-83,"Y-":-63,"Y:":-80,"Y/":-56,"&T":-69,"&V":-73,"&W":-73,"&Y":-76,".C":-29,".G":-29,".O":-29,".Q":-29,".T":-91,".V":-114,".W":-114,".Y":-97,",C":-29,",G":-29,",O":-29,",Q":-29,",T":-91,",V":-114,",W":-114,",Y":-97,"’A":-130,"-T":-61,"-V":-66,"-W":-66,"-X":-45,"-Y":-63,":T":-75,":V":-100,":W":-100,":Y":-80,"/A":-110,"(C":-6,"(G":-6,"(J":26,"(O":-6,"(Q":-6}},"I":{"names":{"o":"o","f":"f","r":"r"},"adv":{"o":380,"f":321,"r":379},"kern":{}},"spec":{"sx":0.94,"sz":84.05,"ls":3.6437,"isz":92.0,"ipad0":10.125,"ipad1":16.875,"y0":671.9375,"pitch":88.5625,"x":602},"fillW":1040,"capMax":68};
  var CUSTOM_WARN = 'Long designation: your lettering will print smaller than on our standard designs. Shorter titles print larger.';
  var CUSTOM_BLOCK = 'This designation is too long to print legibly. Please shorten it.';
  var CUSTOM_BAD = 'This designation contains language we can\u2019t print. Please revise it.';
  var CAP_WARN = 50, CAP_BLOCK = 40;   // capital height on the 1200-px design
  var MAX = 45;
  var $ = function (id) { return document.getElementById(id); };

  var form = $('req-form'), designation = $('designation'), customField = $('custom-field');
  var customInput = $('custom_title'), counter = $('counter'), totalEl = $('total');
  var totalInput = $('total-input'), errorEl = $('form-error'), submitBtn = $('submit-btn');
  var formBox = $('form-box'), confirmation = $('confirmation');
  var orderInput = $('order-input'), subjectInput = $('subject-input');
  var confirmOrder = $('confirm-order');
  var promoInput = $('promo'), promoBtn = $('promo-btn'), promoMsg = $('promo-msg');
  var unlockField = $('unlock-field'), unlockInput = $('unlock'), unlockBtn = $('unlock-btn'), unlockMsg = $('unlock-msg');
  var catalog = $('catalog'), sizeSel = $('size'), addBtn = $('add-btn');
  var cartBox = $('cart'), cartList = $('cart-list'), cartAlso = $('cart-also');
  var cart = [], MAX_ITEMS = 10;   // shirts already added: { code, size, title }
  var code = { type: '', name: '', pct: 0, discount: 0 };
  var unlocked = {}, unlockCodeUsed = '';

  // ---------- pricing ----------
  function cents(n) { return Math.round(n * 100) / 100; }
  function money(n, forceCents) { return (forceCents || n % 1 !== 0) ? '$' + n.toFixed(2) : '$' + n; }
  function listPrice(p) { return p.price != null ? p.price : (p.custom ? CUSTOM_PRICE : LIST_PRICE); }
  // Returns { kind: 'sale'|'promo'|'referral'|'', off: dollars } — the single biggest discount
  function bestDiscount(p) {
    var lp = listPrice(p), best = { kind: '', off: 0 };
    function consider(kind, off) { if (off > best.off) best = { kind: kind, off: cents(off) }; }
    if (SALE.active) consider('sale', SALE.amount);
    if (code.type === 'promo') {
      // a stacking code (e.g. BRIAN10) takes its % off the sale price; others compete with the sale
      var saleOff = SALE.active ? SALE.amount : 0;
      if (code.stacks) consider('sale+promo', saleOff + Math.round((lp - saleOff) * code.pct * 100) / 100);
      else consider('promo', lp * code.pct);
    }
    if (code.type === 'referral') consider('referral', code.discount || REFERRAL_DISCOUNT);
    return best;
  }
  function finalPrice(p) { return cents(listPrice(p) - bestDiscount(p).off); }
  function discounted(p) { return finalPrice(p) < listPrice(p); }
  function priceHTML(p, forceCents) {
    var lp = listPrice(p), fp = finalPrice(p);
    if (fp >= lp) return money(lp, forceCents);
    return '<span class="price-old">' + money(lp, forceCents) + '</span><span class="price-new">' + money(fp, forceCents) + '</span>';
  }
  function isAvailable(p) { return p.status !== 'soldout' || unlocked[p.code]; }

  // ---------- catalog ----------
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function ribbon(p) {
    if (p.status === 'soldout' && !unlocked[p.code]) return '<span class="ribbon ribbon-soldout">SOLD OUT</span>';
    if (p.status === 'low') return '<span class="ribbon ribbon-low">LOW STOCK</span>';
    return '';
  }
  // ---------- lettering (same rules as the print generator, gen_text.py) ----------
  // Glyph outlines live in assets/lettering.svg; METRICS holds advances, kerning and the spec.
  var L_CONNECT = { of: 1, 'for': 1 };
  function lNormalize(title) {
    return title.trim().split(/\s+/).filter(Boolean).map(function (w) {
      return L_CONNECT[w.toLowerCase()] ? '*' + w.toLowerCase() + '*' : w.toUpperCase();
    });
  }
  function lRun(face, text) {          // shaped run: [char, advance incl. kerning] in font units
    var out = [];
    for (var i = 0; i < text.length; i++) {
      var c = text[i], k = i + 1 < text.length ? (face.kern[c + text[i + 1]] || 0) : 0;
      out.push([c, face.adv[c] + k]);
    }
    return out;
  }
  function lItems(line, P) {
    var M = METRICS, items = [], x = 0;
    var space = M.R.adv[' '] * (P.sz / M.upemR) * P.sx + P.ls;
    line.split(/(\*[^*]+\*)/).filter(Boolean).forEach(function (pt) {
      var ital = pt.charAt(0) === '*', txt = ital ? pt.slice(1, -1) : pt;
      var lead = txt.length - txt.replace(/^ +/, '').length, trail = txt.length - txt.replace(/ +$/, '').length;
      txt = txt.trim();
      var face = ital ? M.I : M.R, s = (ital ? P.isz / M.upemI : P.sz / M.upemR), track = ital ? 0 : P.ls, hs = s * P.sx;
      x += lead * space + (ital ? P.ipad0 : 0);
      var run = lRun(face, txt);
      run.forEach(function (g, k) {
        items.push({ id: (ital ? 'i' : 'r') + face.names[g[0]], x: x, s: s });
        x += g[1] * hs + (k < run.length - 1 ? track : 0);
      });
      x += (ital ? P.ipad1 : 0) + trail * space;
    });
    return { items: items, w: x };
  }
  function lFit(lines) {               // option B: longest line = fillW, capitals at most capMax
    var M = METRICS, base = M.spec, P = {}, key, KEYS = ['sz', 'ls', 'isz', 'ipad0', 'ipad1', 'pitch'];
    for (key in base) P[key] = base[key];
    function widest() { return Math.max.apply(null, lines.map(function (l) { return lItems(l, P).w; })); }
    function scale(k) { KEYS.forEach(function (q) { P[q] = base[q] * k; }); }
    var k = M.fillW / widest();
    for (var i = 0; i < 3; i++) { scale(k); k *= M.fillW / widest(); }
    k = Math.min(k, M.capMax / (M.capRatio * base.sz));
    scale(k);
    P.y0 = (base.y0 - M.capRatio * base.sz) + M.capRatio * P.sz;
    return { P: P, cap: M.capRatio * P.sz };
  }
  function lAuto(title) {              // one or two lines, biggest letters; of/for never start or end a line
    var w = lNormalize(title), cands = [[w.join(' ')]], best = null;
    for (var i = 1; i < w.length; i++) {
      if (w[i].charAt(0) === '*' || w[i - 1].charAt(0) === '*') continue;
      cands.push([w.slice(0, i).join(' '), w.slice(i).join(' ')]);
    }
    cands.forEach(function (c) {
      var f = lFit(c);
      if (!best || f.cap > best.cap + 0.5) best = { lines: c, cap: f.cap, P: f.P };
    });
    return best;
  }
  function lSVG(lines, P) {            // inline SVG covering the artwork's own lettering
    var uses = '';
    lines.forEach(function (ln, li) {
      var L = lItems(ln, P), x0 = P.x - L.w / 2, base = P.y0 + li * P.pitch;
      L.items.forEach(function (it) {
        uses += '<use href="' + LETTERING + '#' + it.id + '" transform="matrix(' + (it.s * P.sx).toFixed(5) +
          ' 0 0 ' + (-it.s).toFixed(5) + ' ' + (x0 + it.x).toFixed(2) + ' ' + base.toFixed(2) + ')"/>';
      });
    });
    return '<svg viewBox="0 0 1200 896" aria-hidden="true"><rect x="0" y="597" width="1200" height="299" fill="#FFFFFF"/>' +
      shieldSVG() + '<g fill="#07183E">' + uses + '</g></svg>';
  }
  // Shield drawn 5% smaller than in the artwork images, shrunk about its bottom tip (same as the print files):
  // cover the image's shield, then redraw it from the image, scaled.
  var SHIELD_IMG = 'assets/1795815590243_image.png', SHIELD = 0.95, shieldN = 0;
  function shieldSVG() {
    var id = 'wsShield' + (shieldN++);
    return '<defs><clipPath id="' + id + '"><rect x="440" y="80" width="320" height="325"/></clipPath></defs>' +
      '<rect x="440" y="80" width="320" height="325" fill="#FFFFFF"/>' +
      '<g transform="translate(600 382.33) scale(' + SHIELD + ') translate(-600 -382.33)">' +
      '<image href="' + SHIELD_IMG + '" width="1200" height="896" clip-path="url(#' + id + ')"/></g>';
  }

  var artCache = {};
  function fitFor(p) { var P = lFit(p.lines).P; P.pitch *= p.lead || 1; return P; }
  function artFor(p) {
    if (!artCache[p.code]) artCache[p.code] = lSVG(p.lines, fitFor(p));
    return artCache[p.code];
  }
  // ---------- featured item: photo viewer with front/back views and hover (or tap) zoom ----------
  function firstLoadable(list, cb) {           // calls cb(src) with the first image that loads
    var k = 0;
    (function next() {
      if (k >= list.length) return;
      var im = new Image(), src = list[k++];
      im.onload = function () { cb(src); }; im.onerror = next; im.src = src;
    })();
  }
  var ZOOM = 2.5;
  function viewer(box, p) {
    var stage = box.querySelector('.gal-stage'), thumbs = box.querySelectorAll('[data-view]');
    var st = { v: -1, z: 1, fx: 0.5, fy: 0.5 };
    function paint() {
      if (st.v < 0) return;
      var v = p.views[st.v], r = stage.getBoundingClientRect(), Sw = r.width, Sh = r.height;
      var Dw = Sw * st.z, Dh = Dw * v.h / v.w;
      stage.style.backgroundImage = 'url("' + (st.z > 1 && v.zsrc ? v.zsrc : v.src) + '")';
      stage.style.backgroundSize = Dw + 'px ' + Dh + 'px';
      stage.style.backgroundPosition = -(st.fx * Dw - st.fx * Sw) + 'px ' + -(st.fy * Dh - st.fy * Sh) + 'px';
      stage.style.backgroundColor = v.bg;
    }
    function setView(i) {
      st.v = i; st.z = 1; var v = p.views[i];
      stage.style.setProperty('--ar', (v.w / v.h).toFixed(4));
      stage.setAttribute('aria-label', p.name + ': ' + v.label.toLowerCase());
      thumbs.forEach(function (t) { var on = Number(t.dataset.view) === i; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); });
      paint();
    }
    function focus(cx, cy) {
      var r = stage.getBoundingClientRect();
      st.fx = Math.min(1, Math.max(0, (cx - r.left) / r.width)); st.fy = Math.min(1, Math.max(0, (cy - r.top) / r.height));
    }
    function loadZoom() {
      var v = p.views[st.v];
      if (v && v.zoomImgs && !v.zsrc && !v.zloading) { v.zloading = true; firstLoadable(v.zoomImgs, function (src) { v.zsrc = src; paint(); }); }
    }
    function zoomAt(cx, cy) { loadZoom(); st.z = ZOOM; focus(cx, cy); paint(); }
    thumbs.forEach(function (t) { t.addEventListener('click', function () { setView(Number(t.dataset.view)); }); });
    stage.addEventListener('mousemove', function (e) { zoomAt(e.clientX, e.clientY); });
    stage.addEventListener('mouseleave', function () { st.z = 1; paint(); });
    // touch: tap to zoom in at that spot, drag to pan, tap again to zoom out
    var moved = false;
    stage.addEventListener('touchstart', function () { moved = false; }, { passive: true });
    stage.addEventListener('touchmove', function (e) {
      if (st.z === 1) return;
      e.preventDefault(); moved = true; var t = e.touches[0]; focus(t.clientX, t.clientY); paint();
    }, { passive: false });
    stage.addEventListener('touchend', function (e) {
      if (moved) return;
      e.preventDefault(); var t = e.changedTouches[0];
      if (st.z === 1) zoomAt(t.clientX, t.clientY); else { st.z = 1; paint(); }
    });
    window.addEventListener('resize', paint);
    // each picture appears once its file loads; the first one to load becomes the main view
    p.views.forEach(function (v, k) {
      firstLoadable(v.imgs, function (src) {
        v.src = src; box.querySelector('[data-view="' + k + '"]').hidden = false;
        var pic = box.querySelector('[data-view="' + k + '"] .gal-pic'); pic.style.backgroundImage = 'url("' + src + '")';
        if (st.v < 0 || k === 0) { $('featured-section').hidden = false; $('featured-jump').hidden = false; setView(k); }
      });
    });
  }
  // ---------- example garment under the form: shows the shirt being ordered ----------
  // The blank tee photo is 900x900; the design (1200x896 card space) sits on the chest at these spots (measured from the old photo).
  var EX = { blank: null, left: 28.83, top: 18.09, width: 40.97 };
  firstLoadable(['assets/tee-blank.png'], function (src) { EX.blank = src; updateExample(); });
  function updateExample() {
    var photo = $('ex-photo'), art = $('ex-art');
    if (!photo || !EX.blank) return;                       // until the blank tee is uploaded, the old photo stays
    var p = selectedProduct() || (cart.length ? productBy(cart[0].code) : null) || productBy('REQ-03');
    if (p.featured) {                                     // the crewneck: show its own photo
      var v = p.views[0];
      if (v.src) { photo.src = v.src; art.hidden = true; photo.alt = 'Example: ' + p.name + ', front and back'; return; }
      p = productBy('REQ-03');
    }
    var lines = p.lines, P = null;
    if (p.custom) {
      var t = (customInput.value || '').trim();
      if (t && !titleBlocked(t)) { var best = lAuto(t); if (best.cap >= CAP_BLOCK) { lines = best.lines; P = best.P; } }
    }
    if (photo.getAttribute('src') !== EX.blank) photo.src = EX.blank;
    art.style.left = EX.left + '%'; art.style.top = EX.top + '%'; art.style.width = EX.width + '%';
    art.innerHTML = '<img src="' + p.img + '" alt="">' + lSVG(lines, P || fitFor(p));
    art.hidden = false;
    photo.alt = 'Example shirt: white crewneck tee printed with the ' + (p.custom ? 'custom' : p.name) + ' design';
  }
  function renderFeatured() {
    var box = $('featured'); if (!box) return;
    var items = [];
    PRODUCTS.forEach(function (q, k) { if (q.featured && q.live) items.push({ p: q, i: k }); });   // only once the database lists it
    if (!items.length) { box.innerHTML = ''; box.dataset.built = ''; $('featured-section').hidden = true; $('featured-jump').hidden = true; return; }
    var key = items.map(function (x) { return x.p.code; }).join();
    if (box.dataset.built !== key) {             // build the viewers once; later renders only refresh price and button
      box.dataset.built = key;
      box.innerHTML = items.map(function (x) { var p = x.p;
        return '<article class="feat" data-code="' + esc(p.code) + '"><div class="gal"><div class="gal-stage" role="img"></div>' +
        '<div class="gal-thumbs">' + p.views.map(function (v, k) {
          return '<button type="button" class="gal-thumb" data-view="' + k + '" hidden><span class="gal-pic" style="--ar:' + (v.w / v.h).toFixed(4) +
            ';background-color:' + v.bg + '"></span>' + esc(v.label) + '</button>';
        }).join('') + '</div><p class="gal-hint">' + (('ontouchstart' in window) ? 'Tap the picture to zoom; drag to look around.' : 'Hover over the picture to zoom.') + '</p></div>' +
        '<div class="feat-info"><p class="req">' + esc(p.code) + '</p><h3>' + esc(p.name) + '</h3>' +
        '<p class="feat-desc">' + esc(p.desc || '') + '</p><p class="price"></p><div class="feat-add"></div></div></article>';
      }).join('');
      items.forEach(function (x, n) { viewer(box.children[n], x.p); });
    }
    items.forEach(function (x, n) {
      var el = box.children[n];
      el.querySelector('.price').innerHTML = priceHTML(x.p);
      el.querySelector('.feat-add').innerHTML = isAvailable(x.p) ? '<button type="button" class="card-add" data-add="' + x.i + '">ADD TO CART</button>' : '';
    });
  }
  function renderCatalog() {
    renderFeatured();
    catalog.innerHTML = PRODUCTS.map(function (p, i) {
      if (p.featured) return '';
      var faded = p.status === 'soldout' && !unlocked[p.code];
      var art = '<div class="tee' + (faded ? ' faded' : '') + '" role="img" aria-label="' + esc('White T-shirt with the ' + p.name + ' design') + '">' +
        '<img class="tee-img" src="assets/tee-close.svg" alt=""><div class="tee-art"><img src="' + p.img + '" alt="">' + (p.lines ? artFor(p) : '') + '</div></div>';
      var notify = (p.status === 'soldout' && !unlocked[p.code])
        ? '<div class="notify"><button type="button" class="notify-toggle" data-i="' + i + '">Notify me when restocked</button>' +
          '<form class="notify-form" data-i="' + i + '" hidden novalidate>' +
          '<input type="email" placeholder="Email address" required aria-label="Email address for restock alert">' +
          '<button type="submit">NOTIFY ME</button><p class="notify-msg" role="status" hidden></p></form></div>'
        : '';
      return '<article class="card' + (p.status === 'soldout' && !unlocked[p.code] ? ' is-soldout' : '') + '">' +
        '<div class="card-art">' + art + ribbon(p) + '</div>' +
        '<p class="req">' + esc(p.code) + '</p><h3>' + esc(p.name) + '</h3>' +
        '<p class="price">' + priceHTML(p) + '</p>' + notify +
        (isAvailable(p) ? '<button type="button" class="card-add" data-add="' + i + '">ADD TO CART</button>' : '') + '</article>';
    }).join('');
  }

  // ---------- dropdown ----------
  function renderOptions() {
    var current = designation.value;
    var html = '<option value="" disabled' + (current ? '' : ' selected') + '>— Select designation —</option>';
    PRODUCTS.forEach(function (p) {
      if (p.featured && !p.live) return;
      var label = p.custom ? 'REQ-CUSTOM: Custom Institutional Title' : p.code + ': ' + p.name;
      var avail = isAvailable(p);
      var suffix = !avail ? ' (SOLD OUT)' : ' (' + money(finalPrice(p), true) + ')' + (p.status === 'low' ? ' (Low stock)' : '');
      html += '<option value="' + esc(p.code) + '"' + (avail ? '' : ' disabled') + '>' + esc(label + suffix) + '</option>';
    });
    html += '<option value="__unlock">Enter an access code…</option>';
    designation.innerHTML = html;
    if (current && designation.querySelector('option[value="' + current + '"]:not([disabled])')) designation.value = current;
  }
  function selectedProduct() {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].code === designation.value) return PRODUCTS[i];
    return null;
  }

  // ---------- totals ----------
  function productBy(c) { for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].code === c) return PRODUCTS[i]; return null; }
  function update() {
    var p = selectedProduct();
    unlockField.hidden = designation.value !== '__unlock';
    var custom = !!(p && p.custom);
    customField.hidden = !custom; customInput.required = custom;
    $('size-helper').textContent = p && p.garment === 'sweatshirt' ? 'Unisex heather grey crewneck sweatshirt.' : 'Standard unisex heavyweight cotton crewneck tee.';
    if (!custom) customInput.value = '';
    updatePreview(); updateCounter();
    // with shirts in the cart, the shirt fields can be left empty
    var need = !cart.length || !!p;
    designation.required = need; sizeSel.required = need;
    renderCart();
    var list = cart.map(function (it) { return productBy(it.code); }).concat(p ? [p] : []);
    if (!list.length) list = [PRODUCTS[1]];
    var lp = 0, fp = 0;
    list.forEach(function (q) { lp += listPrice(q); fp += finalPrice(q); });
    lp = cents(lp); fp = cents(fp);
    totalEl.innerHTML = 'Total Due: ' + (fp < lp ? '<span class="price-old">' + money(lp, true) + '</span><span class="price-new">' + money(fp, true) + '</span>' : money(lp, true));
    totalInput.value = money(fp, true);
    updateExample();
  }
  function renderCart() {
    cartBox.hidden = !cart.length;
    cartAlso.hidden = !(cart.length && selectedProduct());
    cartList.innerHTML = cart.map(function (it, i) {
      var p = productBy(it.code);
      return '<li><span class="ci-name"><b>' + esc(p.code) + '</b> ' + esc(p.custom ? '\u201C' + it.title + '\u201D' : p.name) +
        ' \u00B7 ' + esc(it.size) + '</span><span class="ci-price">' + money(finalPrice(p), true) + '</span>' +
        '<button type="button" class="cart-rm" data-rm="' + i + '">Remove</button></li>';
    }).join('');
  }
  // the shirt currently filled in on the form, if it is complete
  function formItem() {
    var p = selectedProduct();
    if (!p || !isAvailable(p) || !sizeSel.value) return null;
    if (p.custom && (!customInput.value.trim() || !customInput.validity.valid)) return null;
    return { code: p.code, size: sizeSel.value, title: p.custom ? customInput.value.trim() : null };
  }
  function clearShirtFields() { designation.value = ''; sizeSel.value = ''; customInput.value = ''; update(); }
  function addToCart() {
    errorEl.hidden = true;
    var it = formItem();
    if (!it) {
      if (!selectedProduct()) designation.reportValidity(); else if (!sizeSel.value) sizeSel.reportValidity(); else customInput.reportValidity();
      return false;
    }
    if (cart.length >= MAX_ITEMS) { showError('Orders are limited to ' + MAX_ITEMS + ' shirts.'); return false; }
    cart.push(it); clearShirtFields(); return true;
  }
  function updateCounter() { counter.textContent = customInput.value.length + ' / ' + MAX + ' characters'; }

  // ---------- custom title: live preview + size check ----------
  var preview = $('custom-preview'), previewArt = $('custom-preview-art'), customWarn = $('custom-warn');
  var ALLOWED = /[^A-Za-z0-9 &.,'\u2019\-:\/()?!\[\]]/g;   // characters the lettering can draw
// ---- language filter (generated by filter/gen.py; the database runs the same rules) ----
  var BAD_SUB = new RegExp("(?:f+u+c+k+|f+c+k+|f+v+c+k+|p+h+u+c+k+|s+h+i+t+|b+i+t+c+h+|b+t+c+h+|b+i+a+t+c+h+|b+i+o+t+c+h+|c+u+n+t+|n+i+g{2,}|f+a+g{2,}o+t+|p+e+n+i+s+|v+a+g+i+n+a+|p+u+s{2,}y+|w+h+o+r+e+|s+l+u+t+|a+s{2,}h+o+l+e+|a+s{2,}w+i+p+e+|a+s{2,}h+a+t+|a+s{2,}f+a+c+e+|d+i+l+d+o+|p+o+r+n+|j+i+z{2,}|d+o+u+c+h+e+)"), BAD_WHOLE = new RegExp("^(?:a+s{2,}|a+r+s+e+|d+u+m+b+a+s{2,}|j+a+c+k+a+s{2,}|s+m+a+r+t+a+s{2,}|b+a+d+a+s{2,}|k+i+c+k+a+s{2,}|f+a+t+a+s{2,}|l+a+r+d+a+s{2,}|h+a+r+d+a+s{2,}|h+a+l+f+a+s{2,}|h+a+l+f+a+s{2,}e+d+|d+i+c+k+|c+o+c+k+|t+i+t+|t+i+t{2,}y+|t+i+t{2,}i+e+s+|b+o{2,}b+|t+w+a+t+|w+a+n+k+|w+a+n+k+e+r+|w+a+n+k+i+n+g+|p+i+s{2,}|p+i+s{2,}e+d+|p+i+s{2,}i+n+g+|b+a+s+t+a+r+d+|b+o+l{2,}o+c+k+s+|f+u+k+|f+u+k+i+n+|f+u+k+i+n+g+|f+u+k{2,}e+r+|p+h+u+k+|a+n+u+s+|c+l+i+t+|c+l+i+t+o+r+i+s+|s+c+r+o+t+u+m+|t+e+s+t+i+c+l+e+|b+o+n+e+r+|s+e+m+e+n+|f+a+g+|r+e+t+a+r+d+|r+e+t+a+r+d+e+d+|k+i+k+e+|s+p+i+c+|c+h+i+n+k+|g+o{2,}k+|w+e+t+b+a+c+k+|t+r+a+n{2,}y+|d+y+k+e+|c+o{2,}n+|n+e+g+r+o+|r+a+g+h+e+a+d+|b+e+a+n+e+r+)(?:e?s)?$"), BAD_EXC = new RegExp("^(?:scunthorpe|snigger|sniggers|sniggered|sniggering|niggle|niggles|niggled|niggling|penistone)$");
  function lTr(s, from, to) { return s.replace(/./g, function (c) { var i = from.indexOf(c); return i < 0 ? c : (to.charAt(i) || ''); }); }
  function titleBlocked(t) {
    var base = lTr(String(t).toLowerCase().replace(/['\u2019]/g, ''), "0345@$7+89", "oeasasttbg");
    return [['1!|', 'iii'], ['1!|', 'lll'], ['1!|', '']].some(function (v) {
      var toks = lTr(base, v[0], v[1]).split(/[^a-z]+/).filter(Boolean), out = [], run = '';
      toks.forEach(function (w) { if (w.length === 1) run += w; else { if (run) out.push(run); run = ''; out.push(w); } });
      if (run) out.push(run);
      return out.some(function (w) { return (BAD_SUB.test(w) && !BAD_EXC.test(w)) || BAD_WHOLE.test(w); });
    });
  }
  function updatePreview() {
    var v = customInput.value;
    if (ALLOWED.test(v)) {                       // drop anything we cannot print
      var pos = customInput.selectionStart, clean = v.replace(ALLOWED, '');
      customInput.value = clean;
      try { customInput.setSelectionRange(pos - (v.length - clean.length), pos - (v.length - clean.length)); } catch (e) {}
      v = clean;
    }
    ALLOWED.lastIndex = 0;
    var t = v.trim(), msg = '';
    if (!t) { preview.hidden = true; customWarn.hidden = true; customInput.setCustomValidity(''); return; }
    if (titleBlocked(t)) {                        // no preview of blocked words
      preview.hidden = true; customWarn.textContent = CUSTOM_BAD; customWarn.hidden = false;
      customWarn.classList.add('is-block'); customInput.setCustomValidity(CUSTOM_BAD); return;
    }
    var best = lAuto(t);
    previewArt.innerHTML = lSVG(best.lines, best.P);
    preview.hidden = false;
    if (best.cap < CAP_BLOCK) msg = CUSTOM_BLOCK; else if (best.cap < CAP_WARN) msg = CUSTOM_WARN;
    customWarn.textContent = msg; customWarn.hidden = !msg;
    customWarn.classList.toggle('is-block', best.cap < CAP_BLOCK);
    customInput.setCustomValidity(best.cap < CAP_BLOCK ? CUSTOM_BLOCK : '');
  }
  function rerender() { renderCatalog(); renderOptions(); update(); }

  // ---------- promo / referral codes ----------
  function applyCode() {
    var c = promoInput.value.trim().toUpperCase();
    if (!c) return;
    promoBtn.disabled = true;
    rpc('check_code', { p_code: c }).then(function (r) {
      if (r && r.type === 'promo') {
        code = { type: 'promo', name: r.code, pct: Number(r.pct), discount: 0, stacks: !!r.stacks };
        promoMsg.textContent = 'Discount code ' + r.code + ' authorized: ' + Math.round(code.pct * 100) + '% off' + (code.stacks && SALE.active ? ', on top of the sale' : '');
      } else if (r && r.type === 'referral') {
        code = { type: 'referral', name: r.code, pct: 0, discount: Number(r.discount) };
        promoMsg.textContent = 'Discount code ' + r.code + ' authorized: ' + money(code.discount) + ' off';
      } else {
        code = { type: '', name: '', pct: 0, discount: 0 };
        promoMsg.textContent = 'Code not recognized by the Office.'; promoMsg.className = 'promo-msg bad'; promoMsg.hidden = false;
        rerender(); return;
      }
      promoMsg.className = 'promo-msg ok'; promoMsg.hidden = false;
      rerender();
    }).catch(function () {
      promoMsg.textContent = 'Code not recognized by the Office.'; promoMsg.className = 'promo-msg bad'; promoMsg.hidden = false;
    }).then(function () { promoBtn.disabled = false; });
  }
  promoBtn.addEventListener('click', applyCode);
  promoInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });

  // ---------- access codes ----------
  function applyUnlock() {
    var c = unlockInput.value.trim().toUpperCase();
    if (!c) return;
    unlockBtn.disabled = true;
    rpc('check_unlock', { p_code: c }).then(function (r) {
      var codes = (r && r.products) || [];
      if (codes.length) {
        codes.forEach(function (k) { unlocked[k] = true; });
        unlockCodeUsed = c;
        renderCatalog(); renderOptions();
        designation.value = codes[0];
        unlockMsg.textContent = 'Access code accepted: ' + codes.join(', ') + ' unlocked.';
        unlockMsg.className = 'promo-msg ok'; unlockMsg.hidden = false;
        update(); unlockField.hidden = false;
      } else {
        unlockMsg.textContent = 'Access code not recognized.';
        unlockMsg.className = 'promo-msg bad'; unlockMsg.hidden = false;
      }
    }).catch(function () {
      unlockMsg.textContent = 'Access code not recognized.'; unlockMsg.className = 'promo-msg bad'; unlockMsg.hidden = false;
    }).then(function () { unlockBtn.disabled = false; });
  }
  unlockBtn.addEventListener('click', applyUnlock);
  unlockInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyUnlock(); } });

  // ---------- restock alerts ----------
  catalog.addEventListener('click', function (e) {
    var t = e.target.closest('.notify-toggle'); if (!t) return;
    var f = catalog.querySelector('.notify-form[data-i="' + t.dataset.i + '"]');
    f.hidden = !f.hidden; if (!f.hidden) f.querySelector('input').focus();
  });
  catalog.addEventListener('submit', function (e) {
    var f = e.target.closest('.notify-form'); if (!f) return;
    e.preventDefault();
    var p = PRODUCTS[Number(f.dataset.i)], input = f.querySelector('input'), msg = f.querySelector('.notify-msg'), btn = f.querySelector('button');
    if (!input.checkValidity()) { input.reportValidity(); return; }
    btn.disabled = true;
    rpc('restock_signup', { p_email: input.value.trim(), p_product: p.code })
      .then(function () {
        msg.textContent = 'You will be notified when this designation is restocked.';
        msg.className = 'notify-msg ok'; msg.hidden = false; input.disabled = true;
      })
      .catch(function () {
        msg.textContent = 'Could not submit. Please try again.'; msg.className = 'notify-msg bad'; msg.hidden = false; btn.disabled = false;
      });
  });

  // ---------- order number ----------
  function showError(msg) { errorEl.textContent = msg; errorEl.hidden = false; }

  designation.addEventListener('change', update);
  addBtn.addEventListener('click', function () { if (addToCart()) designation.focus(); });
  cartList.addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]'); if (!b) return;
    cart.splice(Number(b.dataset.rm), 1); update();
  });
  // "Add to cart" on a design: a finished shirt on the form goes into the cart, then the form is filled with this design
  function onAddClick(e) {
    var b = e.target.closest('[data-add]'); if (!b) return;
    var p = PRODUCTS[Number(b.dataset.add)];
    if (formItem() && cart.length < MAX_ITEMS) { cart.push(formItem()); }
    designation.value = p.code; sizeSel.value = ''; customInput.value = ''; update();
    $('requisition').scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(function () { (p.custom ? customInput : sizeSel).focus({ preventScroll: true }); }, 400);
  }
  catalog.addEventListener('click', onAddClick);
  $('featured').addEventListener('click', onAddClick);
  $('featured-jump').addEventListener('click', function (e) {
    e.preventDefault(); $('featured-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  customInput.addEventListener('input', function () { updatePreview(); updateCounter(); updateExample(); });

  // ---------- submit ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorEl.hidden = true;
    var items = cart.slice(), p = selectedProduct(), it = formItem();
    if (p && it) items.push(it);
    if (!form.checkValidity() || !items.length || (p && !it)) {
      showError('Order incomplete. All required fields must be completed prior to submission.');
      form.reportValidity(); return;
    }
    if (items.length > MAX_ITEMS) { showError('Orders are limited to ' + MAX_ITEMS + ' shirts.'); return; }
    submitBtn.disabled = true; submitBtn.textContent = 'PROCESSING…';
    breakdown = items.map(function (x) {                       // what each shirt costs and why, for the payment screen
      var p = PRODUCTS.filter(function (q) { return q.code === x.code; })[0];
      if (!p) return null;
      var d = bestDiscount(p);
      return { name: x.title ? '\u201C' + x.title + '\u201D' : p.name, size: x.size, list: listPrice(p), off: d.off, kind: d.kind, price: finalPrice(p) };
    });
    rpc('place_cart', {
      p_email: $('email').value.trim(),
      p_items: items.map(function (x) { return { product: x.code, size: x.size, custom_title: x.title }; }),
      p_code: code.name || null,
      p_unlock: items.some(function (x) { return unlocked[x.code]; }) ? unlockCodeUsed : null,
      p_location: $('location').value
    })
      .then(function (r) {
        confirmOrder.textContent = r.order_number;
        showPayment(r);
        formBox.hidden = true; confirmation.hidden = false;
        confirmation.scrollIntoView({ block: 'start' });
      })
      .catch(function (err) {
        showError(/not allowed/.test(err.message) ? CUSTOM_BAD : 'Order could not be transmitted. Please try again.');
        submitBtn.disabled = false; submitBtn.textContent = 'SUBMIT ORDER';
      });
  });

  // ---------- payment instructions ----------
  var isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
                (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  var orderNumber = '', breakdown = [];
  var SHORT_SIZE = { 'Small (S)': 'S', 'Medium (M)': 'M', 'Large (L)': 'L', 'X-Large (XL)': 'XL', '2X-Large (2XL)': '2XL' };
  function discountName(kind) {
    if (kind === 'sale+promo') return 'sale + ' + code.name;
    if (kind === 'promo') return code.name;
    if (kind === 'referral') return 'referral code ' + code.name;
    return kind;
  }
  // Shows "list − discount = price" for each shirt and the total saved, so buyers see why the Venmo amount is lower.
  function showBreakdown(total) {
    var box = $('pay-breakdown');
    var lines = breakdown.filter(Boolean), saved = cents(lines.reduce(function (a, x) { return a + x.off; }, 0));
    var sum = cents(lines.reduce(function (a, x) { return a + x.price; }, 0));
    if (!lines.length || lines.length !== breakdown.length || !(saved > 0) || Math.abs(sum - total) > 0.005) { box.hidden = true; return; }
    box.innerHTML = '<ul>' + lines.map(function (x) {
      var label = esc(x.name) + ', ' + esc(SHORT_SIZE[x.size] || x.size) + ': ';
      return '<li>' + label + (x.off > 0
        ? '<span class="was">' + money(x.list, true) + ' \u2212 ' + money(x.off, true) + ' ' + esc(discountName(x.kind)) + ' =</span> <strong>' + money(x.price, true) + '</strong>'
        : '<strong>' + money(x.price, true) + '</strong>') + '</li>';
    }).join('') + '</ul><p class="saved">You\u2019re saving ' + money(saved, true) + '.</p>';
    box.hidden = false;
  }

  function showPayment(r) {
    orderNumber = String(r.order_number || '');
    var total = Number(r.total);
    $('pay-order').textContent = orderNumber || '—';
    if (total > 0) $('pay-total').textContent = money(total, true);
    showBreakdown(total);
    // On phones, open the Venmo app with recipient, amount and note filled in.
    $('venmo-link').href = 'venmo://paycharge?txn=pay&recipients=' + encodeURIComponent(VENMO_USER) +
      (total > 0 ? '&amount=' + total.toFixed(2) : '') + '&note=' + encodeURIComponent(orderNumber);
    $('pay-apps').hidden = !isPhone;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } finally { document.body.removeChild(ta); }
    return Promise.resolve();
  }
  confirmation.addEventListener('click', function (e) {
    var btn = e.target.closest('.copy-btn'); if (!btn) return;
    var label = btn.textContent;
    copyText(orderNumber).then(function () {
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = label; }, 1500);
    });
  });

  // ---------- parody notice (every visit) ----------
  (function () {
    var box = $('parody-notice'), ok = $('parody-ok');
    if (!box || !ok) return;
    box.hidden = false; ok.focus();
    ok.addEventListener('click', function () { box.hidden = true; });
  })();

  // ---------- load live prices, stock and sale from the database ----------
  function loadLive() {
    Promise.all([
      api('products?select=code,list_price,status,is_custom'),
      api('settings?select=sale_active,sale_amount,referral_discount&id=eq.1')
    ]).then(function (res) {
      var byCode = {};
      (res[0] || []).forEach(function (row) { byCode[row.code] = row; });
      PRODUCTS.forEach(function (p) {
        var row = byCode[p.code]; if (!row) return;
        p.status = row.status; p.price = Number(row.list_price); p.live = true;
      });
      var st = (res[1] || [])[0];
      if (st) { SALE = { active: !!st.sale_active, amount: Number(st.sale_amount) }; REFERRAL_DISCOUNT = Number(st.referral_discount); }
      rerender();
    }).catch(function () { /* keep fallbacks */ });
  }

  rerender();
  loadLive();
})();
