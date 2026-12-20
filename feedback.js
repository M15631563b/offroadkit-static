/* فرم انتقاد و پیشنهاد آخر صفحه؛ به ایمیل شما می‌رسد */
(function () {
  // روش ۱ (پیشنهادی): در سایت web3forms.com ایمیل خود را بدهید، کلید (Access Key) را اینجا بگذارید. پیام‌ها مستقیم به ایمیل شما می‌رسد.
  // روش ۲: اگر کلید خالی باشد، با زدن «ارسال» برنامهٔ ایمیل مشتری با متن آماده باز می‌شود.
  var KEY = '';
  var TO = 'info@offroadkit.ir';

  var host = document.querySelector('[data-okfeedback]');
  var foot = document.querySelector('footer');
  if (!host) { host = document.createElement('section'); if (foot && foot.parentNode) foot.parentNode.insertBefore(host, foot); else document.body.appendChild(host); }

  var s = document.createElement('style');
  s.textContent = '.okf{position:relative;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;max-width:720px;margin:36px auto;padding:20px 18px;background:#fff;border:1px solid #d5dce2;border-radius:12px;color:#1a252f;line-height:1.9;font-size:15px}' +
    '.okf h2{font-size:19px;margin:0 0 6px}.okf p{margin:0 0 10px;color:#5d6d7e;font-size:14px}.okf label{display:grid;gap:3px;font-weight:700;font-size:13.5px;margin-bottom:10px}' +
    '.okf input,.okf textarea{font:inherit;width:100%;padding:9px 10px;border:1px solid #b9c3cc;border-radius:8px}.okf textarea{min-height:110px;resize:vertical}' +
    '.okf button{font:inherit;font-weight:700;border:0;border-radius:8px;padding:11px 20px;background:#2c3e50;color:#fff;cursor:pointer}.okf button:disabled{background:#c9cfd4}' +
    '.okf .m{margin-top:8px;font-size:14px;min-height:22px}.okf .m.ok{color:#1e8449}.okf .m.er{color:#c0392b}.okf .hp{position:absolute;top:0;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;opacity:0;pointer-events:none}' +
    '.okf :focus-visible{outline:3px solid #f39c12;outline-offset:2px}';
  document.head.appendChild(s);

  host.innerHTML = '<div class="okf"><h2>انتقاد و پیشنهاد</h2><p>لطفاً انتقادات و پیشنهاد خود را برای بهبود سایت بنویسید.</p>' +
    '<form novalidate><div class="hp"><input name="botcheck" tabindex="-1" autocomplete="off"></div>' +
    '<label>نام (اختیاری)<input name="name" autocomplete="name"></label>' +
    '<label>شماره موبایل یا ایمیل (اختیاری، اگر می‌خواهید پاسخ بگیرید)<input name="contact" autocomplete="off"></label>' +
    '<label>انتقاد یا پیشنهاد شما<textarea name="message" required></textarea></label>' +
    '<button type="submit">ارسال</button><div class="m" role="status" aria-live="polite"></div></form></div>';

  var f = host.querySelector('form'), m = host.querySelector('.m'), btn = f.querySelector('button');
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    m.className = 'm'; m.textContent = '';
    var v = function (n) { return f.elements[n].value.trim(); };
    if (f.elements.botcheck.value) return;
    if (!v('message')) { m.className = 'm er'; m.textContent = 'متن پیام را بنویسید.'; f.elements.message.focus(); return; }
    var page = location.href;
    if (!KEY) {
      var body = v('message') + '\n\nنام: ' + v('name') + '\nتماس: ' + v('contact') + '\nصفحه: ' + page;
      location.href = 'mailto:' + TO + '?subject=' + encodeURIComponent('انتقاد و پیشنهاد سایت آفرودکیت') + '&body=' + encodeURIComponent(body);
      m.className = 'm ok'; m.textContent = 'برنامهٔ ایمیل شما باز شد. پیام را از همان‌جا ارسال کنید.';
      return;
    }
    btn.disabled = true;
    fetch('https://api.web3forms.com/submit', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: KEY, subject: 'انتقاد و پیشنهاد سایت آفرودکیت', from_name: v('name') || 'بازدیدکننده', name: v('name'), contact: v('contact'), message: v('message'), page: page }) })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (!d.success) throw new Error('x'); f.reset(); btn.disabled = false; m.className = 'm ok'; m.textContent = 'ممنون، پیام شما ارسال شد.'; })
      .catch(function () { btn.disabled = false; m.className = 'm er'; m.textContent = 'ارسال نشد. دوباره تلاش کنید یا به ' + TO + ' ایمیل بزنید.'; });
  });
})();
