/* فروشگاه آفرودکیت: کاتالوگ، سبد خرید و جعبهٔ خرید (رنگ، خودرو، تعداد) */
(function (w) {
  var KEY = 'okcart2';

  // ===== قیمت‌ها به تومان. برای تغییر قیمت فقط همین‌جا را عوض کنید. =====
  // ===== موجودی آماده: برای هر محصول عدد stock را بنویسید =====
  //  stock: null  ← فقط ساخت سفارشی (۲ تا ۶ هفته)
  //  stock: 5     ← ۵ عدد آماده تحویل دارید
  //  stock: 2     ← موجودی کم (۳ عدد و کمتر): کادر «درخواست سفارش» باز می‌شود
  //  stock: 0     ← ناموجود: خرید و درخواست سفارش غیرفعال است
  var LOW = 3;
  var PRODUCTS = [
    { id: 'bumper-eco', stock: 0, code: '1', name: 'سپر آفرود جلو (اقتصادی)', price: 35000000, groups: ['pickup', 'station', 'other'],
      page: '/products/offroad-bumper.html',
      desc: 'بدون سوراخکاری نصب می‌شود و هر زمان بخواهید می‌توانید سپر فابریک را برگردانید. ضربه‌گیر فنری دارد.' },
    { id: 'bumper-pro', stock: 0, code: '1', name: 'سپر آفرود جلو (حرفه‌ای)', price: 97000000, groups: ['pickup', 'station', 'other'],
      page: '/products/offroad-bumper.html',
      desc: 'بدون سوراخکاری نصب می‌شود و هر زمان بخواهید می‌توانید سپر فابریک را برگردانید. ضربه‌گیر فنری دارد.' },
    { id: 'hood', stock: null, code: '2', name: 'کاپوت (با هود)', price: 56000000, groups: ['pickup', 'station', 'other'],
      page: '/products/custom-body-kit.html',
      desc: 'کاپوت با هود. خودرو را انتخاب کنید تا اندازهٔ قطعه درست ساخته شود.' },
    { id: 'fender', stock: null, code: '3', name: 'گلگیر', price: 32000000, groups: ['pickup', 'station', 'other'],
      page: '/products/custom-body-kit.html',
      desc: 'گلگیر مخصوص خودروی شما. خودرو را انتخاب کنید تا اندازهٔ قطعه درست ساخته شود.' },
    { id: 'grille', stock: null, code: '4', name: 'جلوپنجره اسپرت آفرودی', price: 33000000, groups: ['pickup', 'station', 'other'],
      page: '/products/custom-body-kit.html',
      desc: 'جلوپنجرهٔ اسپرت با طراحی اختصاصی آفرودکیت.' },
    { id: 'kit', stock: null, code: '6', name: 'کیت کامل بدنه با نصب و رنگ', price: 400000000, groups: ['pickup', 'station', 'other'],
      page: '/products/custom-body-kit.html',
      desc: 'شامل کل دماغهٔ جلو و عقب خودرو با رنگ کامل و نصب. برای تمام خودروها همین مبلغ و همین محصول (کد ۶).' },
    { id: 'moto', stock: null, code: '7', name: 'موتور سفارشی (مینی موتور)', price: 230000000, groups: ['moto'],
      page: '/products/custom-motorcycle.html',
      desc: 'ساخته‌شده روی یک پلتفرم شرکتی که توسط تیم آفرودکیت ارتقا یافته؛ بدنه و طراحی اختصاصی.' },
    { id: 'abs-grille', stock: null, code: '8', name: 'جلوپنجره و گارد دست‌ساز ABS (طرح اختصاصی)', price: 43000000, groups: ['pickup', 'station', 'other'],
      page: '/products/abs-grille-guard.html',
      desc: 'طرح دست‌ساز و اختصاصی از جنس ABS، مناسب برای تمام خودروهای آفرود و باگی‌های دست‌ساز. با تغییرات جزئی مطابق سفارش شما ساخته می‌شود.' }
    ,{ id: 'running-board', stock: null, code: '9', name: 'رکاب اتومات برقی', price: 0, inquiry: true, range: [25000000, 255000000], groups: ['pickup', 'station', 'other'],
      page: '/products/electric-running-board.html',
      desc: 'طراحی و سفارش رکاب اتومات برقی مناسب خودروهای پیکاپ و شاسی‌بلند. قیمت بسته به طرح و خودرو از ۲۵ تا ۲۵۵ میلیون تومان.' }
  ];

  var COLORS = ['سفید', 'مشکی', 'نقره‌ای', 'خاکستری', 'آبی', 'قرمز', 'سبز', 'زیتونی (ارتشی)', 'شنی (بژ)', 'نارنجی',
    'رنگ کارخانه', 'رنگ سفارشی (در توضیحات سفارش بنویسید)'];

  var VEH = {
    pickup: ['پاژن (دوکابین)', 'روئینز', 'نیسان زامیاد', 'مزدا ۲۰۰۰', 'تویوتا هایلوکس', 'ایسوزو', 'سایر پیکاپ‌ها (در توضیحات بنویسید)'],
    station: ['نیسان پاترول', 'تویوتا کالسکه‌ای', 'تویوتا ۲F', 'تویوتا لندکروزر', 'جیپ', 'سایر استیشن‌ها (در توضیحات بنویسید)'],
    other: ['سایر خودروها (مدل و سال را در توضیحات بنویسید)'],
    moto: ['پلتفرم شرکتی استاندارد', 'سایر / مدل دلخواه (در توضیحات بنویسید)']
  };
  var GL = { pickup: 'پیکاپ', station: 'استیشن', other: 'سایر', moto: 'موتور' };

  function fmt(n) { return Number(n).toLocaleString('fa-IR'); }
  function el(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function find(id) { return PRODUCTS.filter(function (p) { return p.id === id; })[0]; }

  // ===== سبد خرید =====
  function load() {
    try { var c = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(c)) return []; var ok = c.filter(function (x) { var p0 = find(x.id); return p0 && !p0.inquiry; }); if (ok.length !== c.length) { try { localStorage.setItem(KEY, JSON.stringify(ok)); } catch (e) {} } return ok; } catch (e) { return []; }
  }
  function save(cart) {
    try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {}
    badge();
    try { w.dispatchEvent(new Event('okcartchange')); } catch (e) {}
  }
  function add(id, color, veh, q, note, req) {
    note = note || '';
    var cart = load(), key = id + '|' + color + '|' + veh + '|' + (req ? 'r' : 'n') + '|' + note, f = cart.filter(function (c) { return c.k === key; })[0];
    if (f) f.q = Math.min(99, f.q + q); else cart.push({ k: key, id: id, color: color, veh: veh, q: q, note: note, req: !!req });
    save(cart);
  }
  function lines(cart) {
    return (cart || load()).map(function (c) {
      var p = find(c.id);
      return p ? { c: c, p: p, name: p.name + ' (کد ' + p.code + ')' + (c.req ? ' [درخواست سفارش ساخت]' : '') + ' — رنگ: ' + c.color + ' — ' + c.veh + (c.note ? ' — توضیحات: ' + c.note : ''), unit: p.price } : null;
    }).filter(Boolean);
  }
  function count() { return load().reduce(function (s, c) { return s + (c.q || 0); }, 0); }
  function badge() {
    var n = count();
    [].forEach.call(document.querySelectorAll('a[href="/cart.html"]'), function (a) {
      if (a.closest('.okc')) return; // دکمهٔ شناور سبد خرید شمارنده‌اش را خودش نشان می‌دهد
      if (a.getAttribute('data-ok-label') == null) a.setAttribute('data-ok-label', a.textContent);
      a.textContent = a.getAttribute('data-ok-label') + (n ? ' (' + fmt(n) + ')' : '');
    });
  }

  // ===== استایل جعبهٔ خرید =====
  var styled = false;
  function addStyle() {
    if (styled) return; styled = true;
    var s = document.createElement('style');
    s.textContent =
      '.okb-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));margin:14px 0;direction:rtl;font-family:Vazirmatn,Tahoma,sans-serif;color:#1a252f;font-size:17px;line-height:1.9;text-align:right}' +
      '.okb{background:#fff;border:1px solid #d5dce2;border-radius:12px;padding:14px 16px;display:grid;gap:9px;box-shadow:0 2px 10px rgba(0,0,0,.05)}' +
      '.okb h3{font-size:20px;margin:0;color:#1a252f}' +
      '.okb .code{font-size:15px;color:#5d6d7e}' +
      '.okb .pr{font-size:24px;font-weight:700;color:#c0392b}' +
      '.okb .pr small{font-size:15px;font-weight:400;color:#5d6d7e;margin-inline-start:4px}' +
      '.okb p{font-size:16px;color:#4a5a69;margin:0}' +
      '.okb label{display:grid;gap:3px;font-size:15.5px;font-weight:700}' +
      '.okb select{font:inherit;width:100%;padding:10px 10px;border:1px solid #b9c3cc;border-radius:8px;background:#fff;color:#1a252f;font-size:16px}' +
      '.okb button{font:inherit;font-weight:700;cursor:pointer;border:0;border-radius:8px;padding:12px 16px;background:#e67e22;color:#fff;font-size:17px}' +
      '.okb button:hover{background:#d35400}' +
      '.okb select:focus-visible,.okb button:focus-visible,.okb a:focus-visible{outline:3px solid #f39c12;outline-offset:2px}' +
      '.okb .msg{min-height:24px;font-size:16px;color:#c0392b}' +
      '.okb .msg.ok{color:#1e8449}' +
      '.okb .msg a{color:#1e6fa8;font-weight:700}' +
      '.okb .tag{display:inline-block;font-size:15px;font-weight:700;border-radius:20px;padding:3px 12px;justify-self:start}' +
      '.okb .tag.mk{background:#e8f1f8;color:#1e6fa8}.okb .tag.rd{background:#e6f4ea;color:#1e8449}.okb .tag.lw{background:#fdf0dc;color:#b9650a}.okb .tag.out{background:#fbe3e0;color:#c0392b}' +
      '.okb .reqbox{display:flex;align-items:center;gap:8px;font-weight:700;font-size:16px;background:#f6f8fa;border:1px solid #d5dce2;border-radius:8px;padding:9px 10px;cursor:pointer}' +
      '.okb .reqbox input{width:20px;height:20px;accent-color:#1e8449;margin:0}' +
      '.okb .reqbox.on{background:#e6f4ea;border-color:#1e8449;color:#1e8449}' +
      '.okb textarea{font:inherit;width:100%;padding:9px 10px;border:1px solid #b9c3cc;border-radius:8px;min-height:84px;resize:vertical}' +
      '.okb button:disabled{background:#c9cfd4;cursor:not-allowed}' +
      '.okb .ret{font-size:15px;color:#5d6d7e}' +
      '.okb .ret a{color:#1e6fa8}';
    document.head.appendChild(s);
  }

  function select(label, opts, placeholder, grouped) {
    var lb = el('label', null, label), sel = el('select');
    sel.setAttribute('aria-label', label);
    var ph = el('option', null, placeholder); ph.value = ''; sel.appendChild(ph);
    if (grouped) {
      grouped.forEach(function (g) {
        var og = el('optgroup'); og.label = GL[g];
        VEH[g].forEach(function (v) { var o = el('option', null, v); o.value = v; og.appendChild(o); });
        sel.appendChild(og);
      });
    } else {
      opts.forEach(function (v) { var o = el('option', null, v); o.value = v; sel.appendChild(o); });
    }
    lb.appendChild(sel);
    return { box: lb, sel: sel };
  }

  function buildInquiry(p) {
    var b = el('div', 'okb'); b.id = 'product-' + p.id; b.setAttribute('data-okb-box', '1');
    var tag = el('span', 'tag mk', 'قیمت نهایی بعد از استعلام'); b.appendChild(tag);
    b.appendChild(el('h3', null, p.name));
    b.appendChild(el('div', 'code', 'کد محصول: ' + fmt(p.code)));
    var pr = el('div', 'pr', 'از ' + fmt(p.range[0]) + ' تا ' + fmt(p.range[1]) + ' '); pr.appendChild(el('small', null, 'تومان'));
    b.appendChild(pr);
    b.appendChild(el('p', null, p.desc));
    var veh = select('خودرو', null, 'انتخاب خودرو', p.groups);
    b.appendChild(veh.box);
    var lb = el('label', null, 'توضیحات (مدل و سال خودرو، رنگ، نکات دلخواه)');
    var note = el('textarea'); note.setAttribute('aria-label', 'توضیحات'); lb.appendChild(note); b.appendChild(lb);
    var btn = el('button', 'okb-add', 'استعلام قیمت و سفارش در واتساپ'); btn.type = 'button';
    var msg = el('div', 'msg'); msg.setAttribute('role', 'status');
    btn.onclick = function () {
      msg.textContent = '';
      if (!veh.sel.value) { msg.textContent = 'ابتدا خودرو را انتخاب کنید.'; veh.sel.focus(); return; }
      var t = 'سلام، استعلام قیمت و سفارش ' + p.name + ' (کد ' + p.code + ')\nخودرو: ' + veh.sel.value + (note.value.trim() ? '\nتوضیحات: ' + note.value.trim() : '');
      w.open('https://wa.me/989117421218?text=' + encodeURIComponent(t), '_blank', 'noopener');
    };
    b.appendChild(btn); b.appendChild(msg);
    var ret = el('div', 'ret', 'قیمت دقیق پس از بررسی خودرو و طرح اعلام می‌شود. ');
    var ra = el('a', null, 'شرایط مرجوعی و عودت وجه'); ra.href = '/return-policy.html'; ret.appendChild(ra);
    b.appendChild(ret);
    return b;
  }

  function buildBox(p) {
    if (p.inquiry) return buildInquiry(p);
    var b = el('div', 'okb');
    b.id = 'product-' + p.id;
    var st = p.stock, ready = typeof st === 'number', out = ready && st <= 0, low = ready && st > 0 && st <= LOW;
    var tag = el('span', 'tag', out ? 'موجودی تمام شد' : low ? 'موجودی کم: فقط ' + fmt(st) + ' عدد آماده' : ready ? 'آماده تحویل (' + fmt(st) + ' عدد)' : 'ساخت سفارشی، ۲ تا ۶ هفته');
    tag.className += out ? ' out' : low ? ' lw' : ready ? ' rd' : ' mk';
    b.appendChild(tag);
    b.appendChild(el('h3', null, p.name));
    b.appendChild(el('div', 'code', 'کد محصول: ' + fmt(p.code)));
    var hidePrice = p.id === 'bumper-eco' || p.id === 'bumper-pro';
    if (!hidePrice) {
      var pr = el('div', 'pr', fmt(p.price) + ' '); pr.appendChild(el('small', null, 'تومان'));
      b.appendChild(pr);
    }
    b.appendChild(el('p', null, p.desc));
    if (out) {
      if (!hidePrice) {
        var soldPrice = el('div', 'pr', fmt(p.price) + ' ');
        soldPrice.style.textDecoration = 'line-through';
        soldPrice.appendChild(el('small', null, 'تومان'));
        b.appendChild(soldPrice);
      }
      b.appendChild(el('p', null, 'این محصول ناموجود است؛ امکان خرید یا ثبت درخواست سفارش ساخت وجود ندارد.'));
      return b;
    }

    var col = select('رنگ', COLORS, 'انتخاب رنگ');
    var veh = select('خودرو', null, 'انتخاب خودرو', p.groups);
    var maxq = ready && st > 0 && !low ? Math.min(10, st) : (low ? st : 10);
    var qn = []; for (var i = 1; i <= Math.max(1, maxq); i++) qn.push(String(i));
    var qty = select('تعداد', qn, 'تعداد');
    qty.sel.removeChild(qty.sel.firstChild); // بدون گزینهٔ خالی؛ پیش‌فرض ۱
    qty.sel.value = '1';
    for (var j = 0; j < qty.sel.options.length; j++) qty.sel.options[j].textContent = fmt(+qty.sel.options[j].value);

    b.appendChild(col.box); b.appendChild(veh.box); b.appendChild(qty.box);

    // کادر «درخواست سفارش»: برای موجودی کم یا تمام‌شده
    var chk = null, note = null, rq = null;
    if (low || out) {
      rq = el('label', 'reqbox');
      chk = el('input'); chk.type = 'checkbox';
      rq.appendChild(chk);
      rq.appendChild(document.createTextNode(out ? 'درخواست سفارش ساخت (موجودی تمام شده)' : 'درخواست سفارش ساخت برای تعداد بیشتر'));
      note = el('textarea'); note.setAttribute('aria-label', 'توضیحات سفارش'); note.placeholder = 'توضیحات سفارش: مدل و سال خودرو، رنگ دلخواه، تعداد و هر نکتهٔ دیگر';
      note.style.display = 'none';
      chk.onchange = function () {
        rq.className = 'reqbox' + (chk.checked ? ' on' : '');
        note.style.display = chk.checked ? 'block' : 'none';
        btn.textContent = chk.checked ? 'ثبت درخواست سفارش در سبد' : (out ? 'ابتدا کادر درخواست سفارش را تیک بزنید' : 'افزودن به سبد خرید');
        btn.disabled = out && !chk.checked;
        if (chk.checked) { qty.sel.innerHTML = ''; for (var k = 1; k <= 10; k++) { var o = el('option', null, fmt(k)); o.value = String(k); qty.sel.appendChild(o); } qty.sel.value = '1'; note.focus(); }
        else if (low) { qty.sel.innerHTML = ''; for (var k2 = 1; k2 <= st; k2++) { var o2 = el('option', null, fmt(k2)); o2.value = String(k2); qty.sel.appendChild(o2); } qty.sel.value = '1'; }
      };
      b.appendChild(rq); b.appendChild(note);
    }

    var btn = el('button', 'okb-add', out ? 'ابتدا کادر درخواست سفارش را تیک بزنید' : 'افزودن به سبد خرید'); btn.type = 'button';
    b.setAttribute('data-okb-box', '1');
    if (out) btn.disabled = true;
    var msg = el('div', 'msg'); msg.setAttribute('role', 'status'); msg.setAttribute('aria-live', 'polite');
    var msgTimer = null;
    btn.onclick = function () {
      if (msgTimer) { clearTimeout(msgTimer); msgTimer = null; }
      msg.className = 'msg'; msg.textContent = '';
      var isReq = !!(chk && chk.checked);
      if (!col.sel.value) { msg.textContent = 'ابتدا رنگ را انتخاب کنید.'; col.sel.focus(); return; }
      if (!veh.sel.value) { msg.textContent = 'ابتدا خودرو را انتخاب کنید.'; veh.sel.focus(); return; }
      if (isReq && !note.value.trim()) { msg.textContent = 'توضیحات سفارش را بنویسید.'; note.focus(); return; }
      add(p.id, col.sel.value, veh.sel.value, +qty.sel.value, isReq ? note.value.trim() : '', isReq);
      msg.className = 'msg ok';
      msg.textContent = (isReq ? '✅ درخواست سفارش به سبد اضافه شد.' : '✅ به سبد خرید اضافه شد.');
      // پیام چند ثانیه بعد خودش محو می‌شود؛ برای رفتن به سبد خرید همان دکمهٔ شناور «🛒 سبد خرید» گوشهٔ صفحه استفاده شود (تک دکمه، کوچک و با رنگ مشخص)
      msgTimer = setTimeout(function () { msg.className = 'msg'; msg.textContent = ''; msgTimer = null; }, 3500);
    };
    b.appendChild(btn); b.appendChild(msg);

    var ret = el('div', 'ret', ready && !out ? 'قطعهٔ آماده؛ ارسال پس از ثبت سفارش. ' : 'این کالا سفارشی ساخته می‌شود؛ تا قبل از شروع ساخت، لغو سفارش با عودت کامل وجه. ');
    var ra = el('a', null, 'شرایط مرجوعی و عودت وجه'); ra.href = '/return-policy.html'; ret.appendChild(ra);
    b.appendChild(ret);
    return b;
  }

  // دکمهٔ افزودن به سبد: همیشه نمایان و سبز فسفری است؛
  // وقتی کاربر از روی تصویر محصول اسکرول می‌کند، ۱ ثانیه بعد دکمه روشن (با درخشش) می‌شود
  var revealStyled = false;
  function addRevealStyle() {
    if (revealStyled) return; revealStyled = true;
    var s = document.createElement('style');
    s.textContent =
      '.okb-add{background:#b71c1c !important;color:#fff !important;font-weight:800;border:0;box-shadow:0 0 6px rgba(183,28,28,.45);transition:box-shadow .4s ease,transform .2s}' +
      '.okb-add:hover:not(:disabled){transform:translateY(-1px)}' +
      '.okb-add.okb-glow{animation:okbGlow 1.6s ease-in-out infinite}' +
      '@keyframes okbGlow{0%,100%{box-shadow:0 0 10px rgba(183,28,28,.6)}50%{box-shadow:0 0 26px rgba(183,28,28,1),0 0 44px rgba(183,28,28,.6)}}';
    document.head.appendChild(s);
  }
  function armReveal(grid) {
    addRevealStyle();
    var boxes = grid.querySelectorAll('[data-okb-box]');
    if (!('IntersectionObserver' in window)) {
      [].forEach.call(boxes, function (box) { var b = box.querySelector('.okb-add'); if (b) b.classList.add('okb-glow'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        var btn = en.target.querySelector('.okb-add');
        setTimeout(function () { if (btn) btn.classList.add('okb-glow'); }, 1000);
      });
    }, { threshold: 0.2 });
    [].forEach.call(boxes, function (box) { io.observe(box); });
  }

  // ===== دکمهٔ سبد خرید: همه‌جای سایت با رنگ سرخابی متضاد، متفاوت از بقیهٔ دکمه‌ها =====
  function cartStyleAndFloat() {
    var s = document.createElement('style');
    s.textContent =
      'a[href="/cart.html"].okc-nav,.nav-menu a[href="/cart.html"]{background:#b71c1c !important;color:#fff !important;font-weight:800 !important;border-radius:8px}' +
      '.okc{position:fixed;bottom:22px;left:22px;z-index:99999;background:#b71c1c;color:#fff !important;text-decoration:none;font:800 18px Vazirmatn,Tahoma,sans-serif;padding:14px 22px;border-radius:40px;box-shadow:0 6px 22px rgba(183,28,28,.55);display:flex;gap:8px;align-items:center}' +
      '.okc:hover{background:#8e0000}.okc b{background:#fff;color:#b71c1c;border-radius:20px;padding:0 9px;font-size:16px;min-width:26px;text-align:center}';
    document.head.appendChild(s);
    if (/\/cart\.html$/.test(location.pathname)) return;
    var a = document.createElement('a'); a.href = '/cart.html'; a.className = 'okc'; a.setAttribute('aria-label', 'سبد خرید');
    a.appendChild(document.createTextNode('🛒 سبد خرید'));
    var b = document.createElement('b'); b.id = 'okc-n'; a.appendChild(b);
    document.body.appendChild(a);
    cartBadge();
  }
  function cartBadge() { var b = document.getElementById('okc-n'); if (b) { var n = count(); b.textContent = fmt(n); b.style.display = n ? '' : 'none'; } }
  w.addEventListener('okcartchange', cartBadge);

  function mount(host, ids) {
    addStyle();
    host.textContent = '';
    var grid = el('div', 'okb-grid');
    var ALIAS = { bumper: ['bumper-eco', 'bumper-pro'] };
    var all = []; ids.forEach(function (id) { (ALIAS[id] || [id]).forEach(function (x) { all.push(x); }); });
    all.forEach(function (id) { var p = find(id); if (p) grid.appendChild(buildBox(p)); });
    host.appendChild(grid);
    armReveal(grid);
  }

  function auto() {
    [].forEach.call(document.querySelectorAll('[data-okbuy]'), function (h) {
      mount(h, h.getAttribute('data-okbuy').split(',').map(function (s) { return s.trim(); }).filter(Boolean));
    });
    badge();
    cartStyleAndFloat();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto();

  w.OKShop = { PRODUCTS: PRODUCTS, find: find, fmt: fmt, load: load, save: save, lines: lines, mount: mount, badge: badge };
})(window);
