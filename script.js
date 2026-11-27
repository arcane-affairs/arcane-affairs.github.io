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

    var total = formatTotal(currentPrice());
    totalEl.textContent = 'Total Due: ' + total;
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
    subjectInput.value = 'Requisition ' + order + ' (' + totalInput.value + ')';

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
