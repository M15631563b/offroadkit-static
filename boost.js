/* آفرودکیت: پس‌زمینهٔ مکعب سه‌بعدی، فونت درشت‌تر و خبرنامهٔ واقعی (فقط با یک خط در index.html وصل می‌شود) */
(function () {
  // ===== ۱) پس‌زمینهٔ مکعب‌های رنگی =====
  function cube(cx, cy, r, c) {
    var k = 0.866 * r;
    var P = function (a) { return a[0].toFixed(1) + ',' + a[1].toFixed(1); };
    var f = function (p, col) { return '<polygon points="' + p.map(P).join(' ') + '" fill="' + col + '" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/>'; };
    return f([[cx, cy - r], [cx + k, cy - r / 2], [cx, cy], [cx - k, cy - r / 2]], c[0]) +
           f([[cx + k, cy - r / 2], [cx + k, cy + r / 2], [cx, cy + r], [cx, cy]], c[1]) +
           f([[cx - k, cy - r / 2], [cx, cy], [cx, cy + r], [cx - k, cy + r / 2]], c[2]);
  }
  var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="104" height="120" viewBox="0 0 104 120" opacity="0.06">' +
    cube(26, 30, 26, ['#ffb74d', '#e67e22', '#f5a04a']) +
    cube(78, 90, 26, ['#64b5f6', '#1e6fa8', '#3a8fd4']) +
    cube(78, 30, 13, ['#f06292', '#c2185b', '#e0497f']) +
    cube(26, 90, 13, ['#81c784', '#2e7d32', '#4caf50']) + '</svg>';
  var st = document.createElement('style');
  st.textContent =
    'body::before{content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;background:url("data:image/svg+xml,' + encodeURIComponent(svg) + '") repeat}' +
    '.nav-menu > li > a[href="/cart.html"]{background:#1D4ED8 !important;color:#fff !important;font-weight:800 !important}';
  document.head.appendChild(st);

  // ===== ۲) فونت‌های ریز درشت‌تر می‌شوند =====
  function bump() {
    var els = document.body.querySelectorAll('*');
    for (var i = 0; i < els.length; i++) {
      var e = els[i], t = e.tagName;
      if (t === 'SCRIPT' || t === 'STYLE' || e.getAttribute('data-fb')) continue;
      var hasText = false;
      for (var j = 0; j < e.childNodes.length; j++) { var n = e.childNodes[j]; if (n.nodeType === 3 && n.nodeValue.trim()) { hasText = true; break; } }
      if (!hasText) continue;
      var fs = parseFloat(getComputedStyle(e).fontSize);
      e.setAttribute('data-fb', '1');
      if (fs < 16) e.style.fontSize = Math.max(16, fs + 2) + 'px';
    }
  }

  // ===== ۳) خبرنامهٔ واقعی =====
  function newsletter() {
    var f = document.querySelector('.newsletter-form');
    if (!f) return;
    f.removeAttribute('onsubmit'); f.onsubmit = null;
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@4/dist/email.min.js';
    s.onload = function () { try { emailjs.init({ publicKey: 'nT5yvsTHaseAj6IF1' }); } catch (e) {} };
    document.head.appendChild(s);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopImmediatePropagation();
      var inp = f.querySelector('input'), btn = f.querySelector('button'), em = (inp.value || '').trim();
      if (!em || !window.emailjs) { if (!window.emailjs) alert('چند ثانیه بعد دوباره تلاش کنید.'); return; }
      var old = btn.textContent; btn.disabled = true; btn.textContent = 'در حال ثبت...';
      var msg = 'از این پس از تمام به‌روزرسانی‌های شرکت آفرودکیت، محصولات جدید، جشنواره‌ها و تخفیفات باخبر می‌شوید.';
      emailjs.send('service_ggvoryq', 'template_4vbjbcz', { to_email: em, to_name: 'عضو عزیز', subject: 'عضویت شما در خبرنامه آفرودکیت', invoice_text: msg, order_items: msg, order_total: '-' })
        .then(function () { inp.value = ''; alert('✅ عضویت شما ثبت شد. از این پس از به‌روزرسانی‌ها، محصولات جدید، جشنواره‌ها و تخفیفات آفرودکیت باخبر می‌شوید. ایمیل تایید برایتان ارسال شد.'); },
              function () { alert('ثبت انجام نشد؛ لطفاً دوباره تلاش کنید.'); })
        .then(function () { btn.disabled = false; btn.textContent = old; });
    }, true);
  }

  function init() { newsletter(); bump(); setTimeout(bump, 1200); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();