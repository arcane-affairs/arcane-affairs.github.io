(function () {
  var form = document.getElementById('req-form');
  var designation = document.getElementById('designation');
  var customField = document.getElementById('custom-field');
  var customInput = document.getElementById('custom_title');
  var counter = document.getElementById('counter');
  var totalEl = document.getElementById('total');
  var totalInput = document.getElementById('total-input');
  var errorEl = document.getElementById('form-error');
  var submitBtn = document.getElementById('submit-btn');
  var formBox = document.getElementById('form-box');
  var confirmation = document.getElementById('confirmation');
  var confirmTotal = document.getElementById('confirm-total');
  var orderInput = document.getElementById('order-input');
  var subjectInput = document.getElementById('subject-input');
  var confirmOrder = document.getElementById('confirm-order');
  var confirmOrder2 = document.getElementById('confirm-order-2');

  function makeOrderNumber() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var buf = new Uint32Array(6);
    window.crypto.getRandomValues(buf);
    var out = '';
    for (var i = 0; i < buf.length; i++) out += chars[buf[i] % chars.length];
    return 'R-' + out;
  }

  var MAX = 45;

  // ---- Promo codes ----
  var CODES = { 'CPCR': 0.20, 'PENIS': 0.50 };
  var discount = 0, activeCode = '';
  var promoInput = document.getElementById('promo');
  var promoBtn = document.getElementById('promo-btn');
  var promoMsg = document.getElementById('promo-msg');
  var promoCodeInput = document.getElementById('promo-code-input');
  var discountInput = document.getElementById('discount-input');

  function money(n, forceCents) {
    return (forceCents || n % 1 !== 0) ? '$' + n.toFixed(2) : '$' + n;
  }
  function discounted(n) { return Math.round(n * (1 - discount) * 100) / 100; }

  // remember list prices on catalog cards and dropdown options
  var priceEls = Array.prototype.slice.call(document.querySelectorAll('.card .price'));
  priceEls.forEach(function (el) {
    var m = el.textContent.match(/^(.*?)\$(\d+(?:\.\d+)?)\s*$/);
    if (!m) return;
    el.dataset.label = m[1]; el.dataset.base = m[2];
  });
  var optEls = Array.prototype.slice.call(designation.options).filter(function (o) { return o.dataset.price; });
  optEls.forEach(function (o) { o.dataset.text = o.textContent; });

  function renderPrices() {
    priceEls.forEach(function (el) {
      if (!el.dataset.base) return;
      var base = Number(el.dataset.base);
      el.innerHTML = '';
      el.appendChild(document.createTextNode(el.dataset.label));
      if (discount) {
        var old = document.createElement('span'); old.className = 'price-old'; old.textContent = money(base);
        var neu = document.createElement('span'); neu.className = 'price-new'; neu.textContent = money(discounted(base));
        el.appendChild(old); el.appendChild(neu);
      } else {
        el.appendChild(document.createTextNode(money(base)));
      }
    });
    optEls.forEach(function (o) {
      var base = Number(o.dataset.price);
      o.textContent = discount ? o.dataset.text.replace(/\(\$[\d.]+\)\s*$/, '(' + money(discounted(base), true) + ')') : o.dataset.text;
    });
  }

  function applyCode() {
    var code = promoInput.value.trim().toUpperCase();
    if (!code) return;
    if (Object.prototype.hasOwnProperty.call(CODES, code)) {
      discount = CODES[code]; activeCode = code;
      promoMsg.textContent = 'Discount code ' + code + ' authorized: ' + Math.round(discount * 100) + '% off';
      promoMsg.className = 'promo-msg ok';
    } else {
      discount = 0; activeCode = '';
      promoMsg.textContent = 'Code not recognized by the Office.';
      promoMsg.className = 'promo-msg bad';
    }
    promoMsg.hidden = false;
    promoCodeInput.value = activeCode;
    discountInput.value = discount ? Math.round(discount * 100) + '%' : '';
    renderPrices();
    update();
  }
  promoBtn.addEventListener('click', applyCode);
  promoInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); applyCode(); }
  });

  function currentPrice() {
    var opt = designation.options[designation.selectedIndex];
    return opt && opt.dataset.price ? Number(opt.dataset.price) : 25;
  }

  function isCustom() {
    var opt = designation.options[designation.selectedIndex];
    return !!(opt && opt.dataset.custom === 'true');
  }

  function formatTotal(n) {
    return '$' + n.toFixed(2);
  }

  function update() {
    var custom = isCustom();
    customField.hidden = !custom;
    customInput.required = custom;
    if (!custom) customInput.value = '';
    updateCounter();

    var base = currentPrice();
    var total = formatTotal(discount ? discounted(base) : base);
    totalEl.innerHTML = '';
    totalEl.appendChild(document.createTextNode('Total Due: '));
    if (discount) {
      var old = document.createElement('span'); old.className = 'price-old'; old.textContent = formatTotal(base);
      var neu = document.createElement('span'); neu.className = 'price-new'; neu.textContent = total;
      totalEl.appendChild(old); totalEl.appendChild(neu);
    } else {
      totalEl.appendChild(document.createTextNode(total));
    }
    totalInput.value = total;
  }

  function updateCounter() {
    counter.textContent = customInput.value.length + ' / ' + MAX + ' characters';
  }

  function showError(msg) {
    errorEl.textContent = msg;
    errorEl.hidden = false;
  }

  designation.addEventListener('change', update);
  customInput.addEventListener('input', updateCounter);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    errorEl.hidden = true;

    if (!form.checkValidity()) {
      showError('Requisition incomplete. All required fields must be completed prior to submission.');
      form.reportValidity();
      return;
    }

    var endpoint = form.getAttribute('action');
    if (endpoint.indexOf('YOUR_FORM_ID') !== -1) {
      showError('Requisition intake is not yet configured. Please try again later.');
      return;
    }

    var order = makeOrderNumber();
    orderInput.value = order;
    subjectInput.value = 'Requisition ' + order + ' (' + totalInput.value + (activeCode ? ', code ' + activeCode : '') + ')';

    submitBtn.disabled = true;
    submitBtn.textContent = 'PROCESSING…';

    fetch(endpoint, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'Accept': 'application/json' }
    })
      .then(function (res) {
        if (!res.ok) throw new Error('Submission failed');
        confirmTotal.textContent = totalInput.value;
        confirmOrder.textContent = order;
        confirmOrder2.textContent = order;
        formBox.hidden = true;
        confirmation.hidden = false;
        confirmation.scrollIntoView({ block: 'start' });
      })
      .catch(function () {
        showError('Requisition could not be transmitted. Please try again.');
        submitBtn.disabled = false;
        submitBtn.textContent = 'SUBMIT REQUISITION';
      });
  });

  update();
})();
