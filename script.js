(function () {
  // =====================================================================
  //  Prices, stock status, the sale and all codes now live in the Supabase
  //  database (tables: products, settings, promo_codes, referrers, unlock_codes).
  //  The values below are only fallbacks used until the database answers.
  // =====================================================================
  var SUPABASE_URL = 'https://kxraoamserastokrokxj.supabase.co';
  var SUPABASE_KEY = 'sb_publishable_N_hVRIvbXj1mg4GsaiL_4A_3v2-VQzl';   // public key, safe to publish
  var LIST_PRICE = 28;
  var CUSTOM_PRICE = 32;
  var SALE = { active: true, amount: 5 };
  var REFERRAL_DISCOUNT = 5;
  var VENMO_USER = '';        // set in the database (settings.venmo_username)
  var WALLET = '';            // set in the database (settings.wallet_address); Option B stays hidden until set
  var PYUSD_MINT = '2b1kV6DkPAnxd5ixfnxCpjxmKwqjjaYmCZfHsFu24GXo';   // PayPal USD on Solana

  // Catalog artwork. Status and price here are overridden by the database.
  // img: an image in assets/, OR text: two lines drawn over the shared crest
  //      (*word* = italic connector), e.g. ['DEPARTMENT *of* FELINE', 'PSYCHOLOGY']
  var PRODUCTS = [
    { code: 'REQ-CUSTOM', name: 'Custom Departmental Designation', img: 'assets/1795815723521_image.png', custom: true },
    { code: 'REQ-01', name: 'Institute of Advanced Hippopotamus Studies', img: 'assets/1795815590243_image.png' },
    { code: 'REQ-02', name: 'Office of Intergalactic Affairs', img: 'assets/1795817441300_image.png', status: 'soldout' },
    { code: 'REQ-03', name: 'Center for Advanced Potato Development', img: 'assets/1795815639127_image.png' },
    { code: 'REQ-04', name: 'Institute of Parmesan & Grating Sciences', img: 'assets/1795815579103_image.png' },
    { code: 'REQ-05', name: 'Department of Feline Psychology', text: ['DEPARTMENT *of* FELINE', 'PSYCHOLOGY'], status: 'low' },
    { code: 'REQ-06', name: 'Office of Undergraduate ChatGPT Detection', img: 'assets/1795817435198_image.png' },
    { code: 'REQ-07', name: 'Institute of Global Pathogen Dissemination', img: 'assets/1795815628636_image.png' },
    { code: 'REQ-08', name: 'Office of Non-Euclidean Banana Affairs', img: 'assets/1795815599060_image.png' },
    { code: 'REQ-09', name: 'Interdimensional Studies', img: 'assets/1795817511330_image.png' },
    { code: 'REQ-10', name: 'Center for Neonatal Geroscience', img: 'assets/1795817376975_image.png' },
    { code: 'REQ-11', name: 'Department of Hyperspace Exploration', img: 'assets/1795817457095_image.png' }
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

  var CREST_IMG = 'assets/1795815590243_image.png';   // crest + wordmark reused for text designs
  var MAX = 45;
  var $ = function (id) { return document.getElementById(id); };

  var form = $('req-form'), designation = $('designation'), customField = $('custom-field');
  var customInput = $('custom_title'), counter = $('counter'), totalEl = $('total');
  var totalInput = $('total-input'), errorEl = $('form-error'), submitBtn = $('submit-btn');
  var formBox = $('form-box'), confirmation = $('confirmation'), confirmTotal = $('confirm-total');
  var orderInput = $('order-input'), subjectInput = $('subject-input');
  var confirmOrder = $('confirm-order'), confirmOrder2 = $('confirm-order-2');
  var promoInput = $('promo'), promoBtn = $('promo-btn'), promoMsg = $('promo-msg');
  var unlockField = $('unlock-field'), unlockInput = $('unlock'), unlockBtn = $('unlock-btn'), unlockMsg = $('unlock-msg');
  var catalog = $('catalog');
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
    if (code.type === 'promo') consider('promo', lp * code.pct);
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
  function textArt(lines) {
    var y = [671, 760], out = '';
    lines.forEach(function (ln, i) {
      var parts = ln.split(/(\*[^*]+\*)/).filter(Boolean), t = '';
      parts.forEach(function (pt, k) {
        if (pt.charAt(0) === '*') t += '<tspan font-style="italic" font-weight="400" font-size="101.4" letter-spacing="0">' + esc(pt.slice(1, -1)) + '</tspan>';
        else t += (k > 0 && parts[k - 1].charAt(0) === '*') ? '<tspan dx="10">' + esc(pt) + '</tspan>' : esc(pt);
      });
      out += '<text x="600" y="' + y[i] + '">' + t + '</text>';
    });
    return '<svg viewBox="0 0 1200 896" aria-hidden="true"><rect x="0" y="597" width="1200" height="299" fill="#FFFFFF"/>' +
      '<g fill="#051A44" font-family="\'EB Garamond\', Garamond, serif" font-weight="500" font-size="83.1" letter-spacing="3.3" text-anchor="middle">' + out + '</g></svg>';
  }
  function ribbon(p) {
    if (p.status === 'soldout' && !unlocked[p.code]) return '<span class="ribbon ribbon-soldout">SOLD OUT</span>';
    if (p.status === 'low') return '<span class="ribbon ribbon-low">LOW STOCK</span>';
    return '';
  }
  function renderCatalog() {
    catalog.innerHTML = PRODUCTS.map(function (p, i) {
      var art = p.text
        ? '<img src="' + CREST_IMG + '" alt="' + esc(p.code + ' design: ' + p.name) + '">' + textArt(p.text)
        : '<img src="' + p.img + '" alt="' + esc(p.code + ' design: ' + p.name) + '">';
      var notify = (p.status === 'soldout' && !unlocked[p.code])
        ? '<div class="notify"><button type="button" class="notify-toggle" data-i="' + i + '">Notify me when restocked</button>' +
          '<form class="notify-form" data-i="' + i + '" hidden novalidate>' +
          '<input type="email" placeholder="Email address" required aria-label="Email address for restock alert">' +
          '<button type="submit">NOTIFY ME</button><p class="notify-msg" role="status" hidden></p></form></div>'
        : '';
      return '<article class="card' + (p.status === 'soldout' && !unlocked[p.code] ? ' is-soldout' : '') + '">' +
        '<div class="card-art">' + art + ribbon(p) + '</div>' +
        '<p class="req">' + esc(p.code) + '</p><h3>' + esc(p.name) + '</h3>' +
        '<p class="price">' + priceHTML(p) + '</p>' + notify + '</article>';
    }).join('');
  }

  // ---------- dropdown ----------
  function renderOptions() {
    var current = designation.value;
    var html = '<option value="" disabled' + (current ? '' : ' selected') + '>— Select designation —</option>';
    PRODUCTS.forEach(function (p) {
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
  function update() {
    var p = selectedProduct();
    unlockField.hidden = designation.value !== '__unlock';
    var custom = !!(p && p.custom);
    customField.hidden = !custom; customInput.required = custom;
    if (!custom) customInput.value = '';
    updateCounter();
    var ref = p || PRODUCTS[1];
    totalEl.innerHTML = 'Total Due: ' + priceHTML(ref, true);
    totalInput.value = money(finalPrice(ref), true);
  }
  function updateCounter() { counter.textContent = customInput.value.length + ' / ' + MAX + ' characters'; }
  function rerender() { renderCatalog(); renderOptions(); update(); }

  // ---------- promo / referral codes ----------
  function applyCode() {
    var c = promoInput.value.trim().toUpperCase();
    if (!c) return;
    promoBtn.disabled = true;
    rpc('check_code', { p_code: c }).then(function (r) {
      if (r && r.type === 'promo') {
        code = { type: 'promo', name: r.code, pct: Number(r.pct), discount: 0 };
        promoMsg.textContent = 'Discount code ' + r.code + ' authorized: ' + Math.round(code.pct * 100) + '% off';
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
  customInput.addEventListener('input', updateCounter);

  // ---------- submit ----------
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorEl.hidden = true;
    var p = selectedProduct();
    if (!form.checkValidity() || !p || !isAvailable(p)) {
      showError('Requisition incomplete. All required fields must be completed prior to submission.');
      form.reportValidity(); return;
    }
    submitBtn.disabled = true; submitBtn.textContent = 'PROCESSING…';
    rpc('place_order', {
      p_email: $('email').value.trim(),
      p_product: p.code,
      p_size: $('size').value,
      p_custom_title: p.custom ? customInput.value.trim() : null,
      p_code: code.name || null,
      p_unlock: unlocked[p.code] ? unlockCodeUsed : null
    })
      .then(function (r) {
        var total = Number(r.total);
        confirmTotal.textContent = money(total, true);
        confirmOrder.textContent = r.order_number; confirmOrder2.textContent = r.order_number;
        showPayment(r);
        formBox.hidden = true; confirmation.hidden = false;
        confirmation.scrollIntoView({ block: 'start' });
      })
      .catch(function (err) {
        showError('Requisition could not be transmitted. Please try again.');
        submitBtn.disabled = false; submitBtn.textContent = 'SUBMIT REQUISITION';
      });
  });

  // ---------- payment instructions ----------
  var isPhone = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
                (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
  var cryptoAmount = '';

  function showPayment(r) {
    if (VENMO_USER) $('venmo-user').textContent = '@' + VENMO_USER.replace(/^@/, '');
    var amt = r.crypto_amount != null ? Number(r.crypto_amount) : NaN;
    if (!(amt > 0)) { $('pay-crypto').hidden = true; return; }
    cryptoAmount = amt.toFixed(2);
    document.querySelectorAll('.crypto-amt').forEach(function (el) { el.textContent = cryptoAmount; });
    // No wallet saved yet: show the option with a TBD placeholder (like Venmo's @TBD), without the address tools.
    $('wallet-addr').textContent = WALLET || 'TBD';
    document.querySelector('.copy-btn[data-copy="address"]').hidden = !WALLET;
    $('wallet-link').hidden = !WALLET;
    if (WALLET) $('wallet-link').href = 'solana:' + WALLET + '?amount=' + cryptoAmount + '&spl-token=' + PYUSD_MINT;
    $('pay-apps').hidden = !isPhone;
    if (!isPhone && WALLET) showQR(WALLET);
    $('pay-crypto').hidden = false;
  }

  function showQR(text) {
    var box = $('pay-qr');
    function draw() {
      box.innerHTML = '';
      new window.QRCode(box, { text: text, width: 264, height: 264, correctLevel: window.QRCode.CorrectLevel.M });
      box.hidden = false;
    }
    if (window.QRCode) return draw();
    var s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js';
    s.onload = draw;
    document.head.appendChild(s);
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
    copyText(btn.dataset.copy === 'address' ? WALLET : cryptoAmount).then(function () {
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = label; }, 1500);
    });
  });

  // ---------- load live prices, stock and sale from the database ----------
  function loadLive() {
    Promise.all([
      api('products?select=code,list_price,status,is_custom'),
      api('settings?select=sale_active,sale_amount,referral_discount,venmo_username,wallet_address&id=eq.1')
    ]).then(function (res) {
      var byCode = {};
      (res[0] || []).forEach(function (row) { byCode[row.code] = row; });
      PRODUCTS.forEach(function (p) {
        var row = byCode[p.code]; if (!row) return;
        p.status = row.status; p.price = Number(row.list_price);
      });
      var st = (res[1] || [])[0];
      if (st) { SALE = { active: !!st.sale_active, amount: Number(st.sale_amount) }; REFERRAL_DISCOUNT = Number(st.referral_discount);
        VENMO_USER = (st.venmo_username || '').trim(); WALLET = (st.wallet_address || '').trim(); }
      rerender();
    }).catch(function () { /* keep fallbacks */ });
  }

  rerender();
  loadLive();
})();
