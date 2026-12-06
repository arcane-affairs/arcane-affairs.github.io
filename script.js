(function () {
  // =====================================================================
  //  SETTINGS — edit these to change prices, stock, sale and codes
  // =====================================================================
  var LIST_PRICE = 28;          // standard designs, before any discount
  var CUSTOM_PRICE = 32;        // custom designation, before any discount
  var SALE = { active: true, amount: 5 };   // sitewide sale: $ off every shirt (banner text lives in index.html)

  // Catalog. status: 'ok' | 'low' | 'soldout'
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

  // ONE discount per order: the biggest of (sale, promo code, referral code) is applied.
  // Promo codes: % off the list price
  var PROMO_CODES = { 'CPCR': 0.20, 'PENIS': 0.50 };

  // Referral codes: buyer gets REFERRAL_DISCOUNT $ off; the referrer is ALWAYS credited
  // REFERRAL_PAYOUT_PCT of what the buyer pays (even when the sale is the bigger discount)
  var REFERRAL_DISCOUNT = 5;
  var REFERRAL_PAYOUT_PCT = 0.10;
  var REFERRAL_CODES = {
    'EXAMPLE': { referrer: 'Example Referrer' }
  };

  // Access codes that unlock sold-out designs
  var UNLOCK_CODES = { 'STARGATE': ['REQ-02'] };
  // =====================================================================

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
  var hidden = {};
  ['promo_code', 'code_type', 'code_discount', 'referrer', 'referral_payout', 'unlock_code',
   'list_price', 'sale_discount', 'designation_code', 'sheet_row'].forEach(function (n) {
    var el = document.createElement('input'); el.type = 'hidden'; el.name = n; form.appendChild(el); hidden[n] = el;
  });

  var code = { type: '', name: '', pct: 0, amount: 0, referrer: '' };
  var unlocked = {}, unlockCodeUsed = '';

  // ---------- pricing ----------
  function cents(n) { return Math.round(n * 100) / 100; }
  function money(n, forceCents) { return (forceCents || n % 1 !== 0) ? '$' + n.toFixed(2) : '$' + n; }
  function listPrice(p) { return p.custom ? CUSTOM_PRICE : LIST_PRICE; }
  // Returns { kind: 'sale'|'promo'|'referral'|'', off: dollars } — the single biggest discount
  function bestDiscount(p) {
    var lp = listPrice(p), best = { kind: '', off: 0 };
    function consider(kind, off) { if (off > best.off) best = { kind: kind, off: cents(off) }; }
    if (SALE.active) consider('sale', SALE.amount);
    if (code.type === 'promo') consider('promo', lp * code.pct);
    if (code.type === 'referral') consider('referral', REFERRAL_DISCOUNT);
    return best;
  }
  function finalPrice(p) { return cents(listPrice(p) - bestDiscount(p).off); }
  function referralPayout(p) { return code.type === 'referral' ? cents(finalPrice(p) * REFERRAL_PAYOUT_PCT) : 0; }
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
    if (Object.prototype.hasOwnProperty.call(PROMO_CODES, c)) {
      code = { type: 'promo', name: c, pct: PROMO_CODES[c], amount: 0, referrer: '' };
    } else if (Object.prototype.hasOwnProperty.call(REFERRAL_CODES, c)) {
      code = { type: 'referral', name: c, pct: 0, amount: REFERRAL_DISCOUNT, referrer: REFERRAL_CODES[c].referrer };
    } else {
      code = { type: '', name: '', pct: 0, amount: 0, referrer: '' };
      promoMsg.textContent = 'Code not recognized by the Office.'; promoMsg.className = 'promo-msg bad'; promoMsg.hidden = false;
      rerender(); return;
    }
    promoMsg.textContent = 'Discount code ' + c + ' authorized: ' + (code.type === 'referral' ? '$' + REFERRAL_DISCOUNT : Math.round(code.pct * 100) + '%') + ' off';
    promoMsg.className = 'promo-msg ok'; promoMsg.hidden = false;
    rerender();
  }
  promoBtn.addEventListener('click', applyCode);
  promoInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); applyCode(); } });

  // ---------- access codes ----------
  function applyUnlock() {
    var c = unlockInput.value.trim().toUpperCase();
    if (!c) return;
    if (Object.prototype.hasOwnProperty.call(UNLOCK_CODES, c)) {
      var codes = UNLOCK_CODES[c];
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
    var date = new Date().toISOString().slice(0, 10);
    var fd = new FormData();
    fd.append('form_type', 'Restock alert');
    fd.append('email', input.value.trim());
    fd.append('designation_code', p.code);
    fd.append('designation', p.name);
    fd.append('sheet_row', [date, input.value.trim(), p.code, p.name].join(' | '));
    fd.append('_subject', 'Restock alert: ' + p.code + ' ' + p.name);
    btn.disabled = true;
    fetch(form.getAttribute('action'), { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error();
        msg.textContent = 'You will be notified when this designation is restocked.';
        msg.className = 'notify-msg ok'; msg.hidden = false; input.disabled = true;
      })
      .catch(function () {
        msg.textContent = 'Could not submit. Please try again.'; msg.className = 'notify-msg bad'; msg.hidden = false; btn.disabled = false;
      });
  });

  // ---------- order number ----------
  function makeOrderNumber() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', buf = new Uint32Array(6), out = '';
    window.crypto.getRandomValues(buf);
    for (var i = 0; i < buf.length; i++) out += chars[buf[i] % chars.length];
    return 'R-' + out;
  }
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
    var order = makeOrderNumber(), total = finalPrice(p), date = new Date().toISOString().slice(0, 10);
    orderInput.value = order;
    totalInput.value = money(total, true);
    hidden.designation_code.value = p.code;
    hidden.list_price.value = listPrice(p).toFixed(2);
    var bd = bestDiscount(p), payout = referralPayout(p);
    hidden.sale_discount.value = bd.kind;                       // which discount was applied
    hidden.promo_code.value = code.name;
    hidden.code_type.value = code.type;
    hidden.code_discount.value = bd.off ? bd.off.toFixed(2) : '';  // $ off actually applied
    hidden.referrer.value = code.referrer;
    hidden.referral_payout.value = payout ? payout.toFixed(2) : '';
    hidden.unlock_code.value = unlocked[p.code] ? unlockCodeUsed : '';
    hidden.sheet_row.value = [date, order, $('email').value.trim(), p.code, p.name, customInput.value.trim(),
      $('size').value, listPrice(p).toFixed(2), bd.kind, code.name, code.type,
      hidden.code_discount.value, total.toFixed(2), code.referrer, hidden.referral_payout.value, hidden.unlock_code.value
    ].join(' | ');
    subjectInput.value = 'Requisition ' + order + ' (' + money(total, true) + (code.name ? ', code ' + code.name : '') + ')';

    submitBtn.disabled = true; submitBtn.textContent = 'PROCESSING…';
    var fd = new FormData(form);
    fd.set('designation', p.custom ? 'REQ-CUSTOM: Custom Institutional Title' : p.code + ': ' + p.name);
    fetch(form.getAttribute('action'), { method: 'POST', body: fd, headers: { 'Accept': 'application/json' } })
      .then(function (res) {
        if (!res.ok) throw new Error('Submission failed');
        confirmTotal.textContent = money(total, true);
        confirmOrder.textContent = order; confirmOrder2.textContent = order;
        formBox.hidden = true; confirmation.hidden = false;
        confirmation.scrollIntoView({ block: 'start' });
      })
      .catch(function () {
        showError('Requisition could not be transmitted. Please try again.');
        submitBtn.disabled = false; submitBtn.textContent = 'SUBMIT REQUISITION';
      });
  });

  rerender();
})();
