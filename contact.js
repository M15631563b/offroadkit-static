/* دکمه‌های شناور تماس + چت راهنما (بدون سرور) */
(function () {
  // آیدی روبیکا را اینجا بنویسید (بدون @)، مثلاً: 'offroadkit'. خالی باشد دکمهٔ روبیکا نمایش داده نمی‌شود.
  var CFG = { phone: '09117421218', wa: '989117421218', rubika: 'Offroadkit', bale: 'Offroadkit' };

  var css = '\
.okc{position:fixed;left:14px;bottom:14px;z-index:9999;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl}\
.okc *{box-sizing:border-box}\
.okc-fab{display:flex;flex-direction:column-reverse;gap:10px;align-items:flex-start}\
.okc-main{position:relative;width:56px;height:56px;border-radius:50%;border:0;background:#1F2937;color:#fff;font-size:24px;line-height:56px;text-align:center;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.28);padding:0}\
.okc-main:focus-visible{outline:3px solid #C2410C;outline-offset:3px}\
.okc-main .okc-mb{position:absolute;top:-4px;right:-4px;background:#C2410C;color:#fff;border-radius:11px;min-width:22px;height:22px;padding:0 6px;font:700 12px/22px Vazirmatn,Tahoma,sans-serif}\
.okc-menu{display:none;flex-direction:column;gap:8px;align-items:stretch;background:#fff;border-radius:16px;padding:10px;box-shadow:0 10px 30px rgba(0,0,0,.22);min-width:200px}\
.okc-fab.menu-open .okc-menu{display:flex}\
.okc-menu .okc-b{justify-content:center;box-shadow:none}\
.okc-b{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:26px;padding:11px 16px;color:#fff;font:700 14px/1 Vazirmatn,Tahoma,sans-serif;text-decoration:none;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.25)}\
.okc-b:focus-visible,.okc-p button:focus-visible,.okc-p input:focus-visible{outline:3px solid #f39c12;outline-offset:2px}\
.okc-call{background:#1F2937}.okc-wa{background:#15803D}.okc-rb{background:#6D28D9}.okc-chat{background:#C2410C}.okc-cart{background:#1D4ED8}\
.okc-links{display:none;flex-direction:column;gap:7px;padding:2px 0 0}.okc-links.open{display:flex}.okc-links .okc-b{justify-content:center}.okc-sms{background:#475569}.okc-rb{background:#6D28D9}.okc-bale{background:#0369A1}\
.okc-cart.okc-pulse{animation:okcCartPulse 1.4s ease-in-out 2}\
@keyframes okcCartPulse{0%,100%{box-shadow:0 3px 10px rgba(0,0,0,.25);transform:scale(1)}50%{box-shadow:0 0 0 8px rgba(230,0,126,.35),0 3px 10px rgba(0,0,0,.25);transform:scale(1.08)}}\
.okc-badge{background:#fff;color:#1D4ED8;border-radius:10px;min-width:18px;height:18px;padding:0 5px;font:700 11px/18px Vazirmatn,Tahoma,sans-serif;text-align:center}\
.okc-p{display:none;position:absolute;left:0;bottom:calc(100% + 10px);width:min(340px,calc(100vw - 28px));max-height:min(520px,72vh);background:#fff;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.3);overflow:hidden;flex-direction:column}\
.okc.open .okc-p{display:flex}\
.okc-h{background:#2c3e50;color:#fff;padding:12px 14px;display:flex;justify-content:space-between;align-items:center;font-weight:700;font-size:15px}\
.okc-h button{background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1}\
.okc-m{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f4f6f8;min-height:140px}\
.okc-msg{max-width:88%;padding:9px 12px;border-radius:12px;font-size:14px;line-height:1.8;white-space:pre-wrap}\
.okc-bot{background:#fff;align-self:flex-start;border:1px solid #e1e5e8}\
.okc-me{background:#dff3e4;align-self:flex-end}\
.okc-c{display:flex;flex-wrap:wrap;gap:6px;padding:8px 12px;background:#f4f6f8;border-top:1px solid #e1e5e8}\
.okc-c:empty{display:none}\
.okc-c button{border:1px solid #2c3e50;background:#fff;color:#2c3e50;border-radius:18px;padding:7px 12px;font:600 13px Vazirmatn,Tahoma,sans-serif;cursor:pointer}\
.okc-c button.wa{background:#15803D;border-color:#15803D;color:#fff}\
.okc-c button.rb{background:#7b3fe4;border-color:#7b3fe4;color:#fff}\
.okc-i{display:flex;gap:6px;padding:10px 12px;border-top:1px solid #e1e5e8;background:#fff}\
.okc-i input{flex:1;border:1px solid #c9cfd4;border-radius:8px;padding:9px 10px;font:14px Vazirmatn,Tahoma,sans-serif;min-width:0}\
.okc-i button{border:0;background:#2c3e50;color:#fff;border-radius:8px;padding:0 14px;font:700 14px Vazirmatn,Tahoma,sans-serif;cursor:pointer}\
@media(max-width:600px){.okc-b{padding:11px 14px;font-size:14px}}\
body{padding-bottom:84px}';

  var st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  var root = document.createElement('div');
  root.className = 'okc';
  root.innerHTML =
    '<div class="okc-p" role="dialog" aria-label="گفتگو با آفرودکیت">' +
      '<div class="okc-h"><span>گفتگو با آفرودکیت</span><button type="button" aria-label="بستن">×</button></div>' +
      '<div class="okc-m" aria-live="polite"></div>' +
      '<div class="okc-c"></div>' +
      '<form class="okc-i"><input type="text" placeholder="پیام خود را بنویسید..." aria-label="پیام"><button type="submit">ارسال</button></form>' +
    '</div>' +
    '<div class="okc-fab">' +
      '<button type="button" class="okc-main" aria-expanded="false" aria-label="تماس، چت و سبد خرید">💬<span class="okc-mb" style="display:none"></span></button>' +
      '<div class="okc-menu">' +
      '<a class="okc-b okc-cart" href="/cart.html">🛒 سبد خرید<span class="okc-badge" style="display:none"></span></a>' +
      '<button type="button" class="okc-b okc-chat">🗨️ چت راهنما</button>' +
      '<button type="button" class="okc-b okc-call okc-contact-toggle" aria-expanded="false">راه‌های ارتباط با ما</button>' +
      '<div class="okc-links" aria-label="انتخاب راه ارتباط">' +
      '<a class="okc-b okc-call" href="tel:' + CFG.phone + '">📞 تماس تلفنی</a>' +
      '<a class="okc-b okc-sms" href="sms:' + CFG.phone + '">✉️ پیامک</a>' +
      '<a class="okc-b okc-wa" href="https://wa.me/' + CFG.wa + '" target="_blank" rel="noopener">واتساپ</a>' +
      '<a class="okc-b okc-rb" href="https://rubika.ir/Offroadkit" target="_blank" rel="noopener">روبیکا</a>' +
      '<a class="okc-b okc-bale" href="https://ble.ir/Offroadkit" target="_blank" rel="noopener">بله</a>' +
      '</div>' +
      '</div>' +
    '</div>';
  document.body.appendChild(root);
  [].forEach.call(document.querySelectorAll('.okc-float'), function (n) { n.remove(); });
  if (/\/cart(\.html)?$/.test(location.pathname)) { var cb = root.querySelector('.okc-cart'); if (cb) cb.remove(); }
  var fab = root.querySelector('.okc-fab'), mainBtn = root.querySelector('.okc-main'), mainBadge = root.querySelector('.okc-mb');
  mainBtn.addEventListener('click', function () {
    var o = fab.classList.toggle('menu-open');
    mainBtn.setAttribute('aria-expanded', o ? 'true' : 'false');
    mainBtn.textContent = o ? '×' : '💬';
    mainBtn.appendChild(mainBadge);
  });
  document.addEventListener('click', function (e) { if (!root.contains(e.target)) { fab.classList.remove('menu-open'); mainBtn.setAttribute('aria-expanded','false'); mainBtn.firstChild.nodeValue = '💬'; } });

  // اگر صفحه نوار ثابت پایین دارد، دکمه‌ها را بالاتر ببر
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href*="wa.me/"]');
    if (!link || link.closest('.okc-links')) return;
    e.preventDefault();
    if (!fab.classList.contains('menu-open')) mainBtn.click();
    if (!contactLinks.classList.contains('open')) contactToggle.click();
  }, true);

  var contactToggle = root.querySelector('.okc-contact-toggle');
  var contactLinks = root.querySelector('.okc-links');
  contactToggle.addEventListener('click', function () {
    var open = contactLinks.classList.toggle('open');
    contactToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  var bar = document.querySelector('.bar');
  if (bar) root.style.bottom = (bar.offsetHeight + 14) + 'px';

  // شمارهٔ کالاهای سبد خرید را روی دکمهٔ شناور سبد خرید نشان بده
  var cartBadge = root.querySelector('.okc-badge');
  var cartBtn = root.querySelector('.okc-cart');
  var prevCartCount = null;
  function refreshCartBadge() {
    if (!cartBadge || !window.OKShop) return;
    var n = window.OKShop.load().reduce(function (s, c) { return s + (c.q || 0); }, 0);
    cartBadge.style.display = n ? '' : 'none';
    cartBadge.textContent = n;
    if (mainBadge) { mainBadge.style.display = n ? '' : 'none'; mainBadge.textContent = n; }
    if (cartBtn && prevCartCount !== null && n > prevCartCount) {
      cartBtn.classList.remove('okc-pulse');
      void cartBtn.offsetWidth; // ریست انیمیشن برای افزودن‌های پیاپی
      cartBtn.classList.add('okc-pulse');
    }
    prevCartCount = n;
  }
  refreshCartBadge();
  window.addEventListener('okcartchange', refreshCartBadge);

  var msgs = root.querySelector('.okc-m'),
      choices = root.querySelector('.okc-c'),
      form = root.querySelector('.okc-i'),
      input = form.querySelector('input'),
      data = { product: '', method: '', car: '', notes: [] },
      mode = '',
      started = false;

  function add(text, cls) {
    var d = document.createElement('div');
    d.className = 'okc-msg ' + cls;
    d.textContent = text;
    msgs.appendChild(d);
    msgs.scrollTop = msgs.scrollHeight;
  }
  function bot(t) { add(t, 'okc-bot'); }
  function me(t) { add(t, 'okc-me'); }
  function setChoices(list) {
    choices.innerHTML = '';
    list.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = c[0];
      if (c[2]) b.className = c[2];
      b.addEventListener('click', function () { if (!c[3]) me(c[0]); c[1](); });
      choices.appendChild(b);
    });
  }

  function message() {
    var l = ['سلام، از طریق سایت آفرودکیت پیام می‌دهم.'];
    if (data.product) l.push('محصول: ' + data.product);
    if (data.method) l.push('روش ساخت: ' + data.method);
    if (data.car) l.push('خودرو: ' + data.car);
    data.notes.forEach(function (n) { l.push(n); });
    return l.join('\n');
  }
  function copy(t) {
    try { navigator.clipboard.writeText(t); return; } catch (e) {}
    var a = document.createElement('textarea');
    a.value = t; document.body.appendChild(a); a.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(a);
  }
  function toWA() { window.open('https://wa.me/' + CFG.wa + '?text=' + encodeURIComponent(message()), '_blank'); }
  function toRB() {
    copy(message());
    bot('متن پیام کپی شد. در روبیکا آن را بچسبانید و ارسال کنید.');
    window.open('https://rubika.ir/' + CFG.rubika, '_blank');
  }
  function handoff() {
    var l = [['ادامه در واتساپ', toWA, 'wa', true]];
    if (CFG.rubika) l.push(['ادامه در روبیکا', toRB, 'rb', true]);
    l.push(['شروع دوباره', start]);
    setChoices(l);
  }

  function askCar() { mode = 'car'; bot('مدل و سال خودروی شما چیست؟ (مثلاً پاژن ۱۳۹۰)'); setChoices([]); input.focus(); }
  function finish() {
    mode = '';
    bot('ممنون! برای قیمت دقیق، ادامهٔ گفتگو را در ' + (CFG.rubika ? 'واتساپ یا روبیکا' : 'واتساپ') + ' انجام دهید. اگر طرح اختصاصی دارید، فایلش را همان‌جا بفرستید تا بعد از بررسی، روز بعد پاسخ بدهیم.');
    handoff();
  }
  function kit() {
    data.product = 'کیت بدنه اختصاصی';
    bot('کیت بدنه به سه روش ساخته می‌شود. کدام را می‌خواهید؟');
    var pick = function (name) { return function () { data.method = name; askCar(); }; };
    setChoices([
      ['ABS با فوم (کمترین قیمت)', pick('پرینت سه‌بعدی ABS با فوم')],
      ['فایبرگلاس (قیمت متوسط)', pick('قالب یک‌تکه با فایبرگلاس')],
      ['فیبر کربن (بیشترین قیمت)', pick('قالب یک‌تکه با فیبر کربن')],
      ['نمی‌دانم', function () {
        bot('روش ABS با فوم کم‌هزینه‌ترین است، فایبرگلاس قیمت متوسط و فیبر کربن بیشترین قیمت را دارد. قیمت دقیق به مدل خودرو و طرح بستگی دارد.');
        askCar();
      }]
    ]);
  }
  function bumper() {
    data.product = 'سپر آفرود';
    bot('سپر بدون سوراخکاری نصب می‌شود، قابل بازگشت به فابریک است و ضربه‌گیر فنری دارد. قیمت و جزئیات در صفحهٔ سپر آمده است.');
    setChoices([
      ['مدل خودرو را می‌گویم', askCar],
      ['دیدن صفحهٔ سپر', function () { location.href = '/products/offroad-bumper.html'; }, '', true]
    ]);
  }
  function faq() {
    bot('ساخت معمولاً ۲ تا ۶ هفته طول می‌کشد، بسته به پیچیدگی طرح. ارسال به سراسر کشور با باربری و پست انجام می‌شود. پرداخت: کارت‌به‌کارت، درگاه بانکی یا در محل (بسته به شهر).');
    setChoices([['کیت بدنه اختصاصی', kit], ['سپر آفرود', bumper], ['سوال دیگر', other]]);
  }
  function other() { mode = 'note'; bot('سوال خود را بنویسید.'); setChoices([]); input.focus(); }
  function start() {
    data = { product: '', method: '', car: '', notes: [] };
    mode = '';
    bot('سلام! درباره کدام محصول می‌خواهید بدانید؟');
    setChoices([['کیت بدنه اختصاصی', kit], ['سپر آفرود', bumper], ['زمان ساخت و ارسال', faq], ['سوال دیگر', other]]);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = input.value.trim();
    if (!t) return;
    input.value = '';
    me(t);
    if (mode === 'car') { data.car = t; finish(); return; }
    data.notes.push(t);
    mode = 'note';
    bot('دریافت شد. برای پاسخ دقیق، ادامه را در ' + (CFG.rubika ? 'واتساپ یا روبیکا' : 'واتساپ') + ' بفرستید.');
    handoff();
  });

  function toggle(open) {
    root.classList.toggle('open', open);
    if (open && !started) { started = true; start(); }
  }
  root.querySelector('.okc-chat').addEventListener('click', function () { fab.classList.remove('menu-open'); toggle(!root.classList.contains('open')); });
  root.querySelector('.okc-h button').addEventListener('click', function () { toggle(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });
})();
