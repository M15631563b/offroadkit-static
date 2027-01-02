/* آفرودکیت: Worker درگاه پرداخت بیت‌پی (/pay و /pay-callback) + سرو فایل‌های سایت */

// قیمت‌ها به تومان؛ باید با PRODUCTS داخل shop.js یکی باشند. مبلغ همیشه همین‌جا و سمت سرور حساب می‌شود.
const PRICES = {
  'bumper-eco': 35000000,
  'bumper-pro': 97000000,
  hood: 56000000,
  fender: 32000000,
  grille: 33000000,
  kit: 400000000,
  moto: 230000000,
  'abs-grille': 43000000,
  'bumper-lc70': 46700000,
  'bumper-amico': 46700000,
  'bumper-foton': 46700000,
  'bumper-patrol': 46700000,
  'bumper-saranza': 46700000,
};

const BITPAY = 'https://bitpay.ir/payment';

const page = (title, body, status = 200) =>
  new Response(
    `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{font-family:Vazirmatn,Tahoma,sans-serif;background:#f4f6f8;color:#1a252f;font-size:20px;line-height:2;display:grid;place-items:center;min-height:100vh;margin:0;padding:16px}
.c{background:#fff;border-radius:16px;padding:28px;max-width:560px;width:100%;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,.08)}
h1{font-size:30px}a.b{display:inline-block;margin-top:14px;background:#b71c1c;color:#fff;text-decoration:none;font-weight:800;padding:14px 26px;border-radius:12px}</style></head><body><div class="c">${body}</div></body></html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }
  );

function parseItems(raw) {
  let total = 0;
  const parts = (raw || '').split(',').filter(Boolean);
  if (!parts.length) return null;
  for (const p of parts) {
    const [id, q] = p.split(':');
    const qty = parseInt(q, 10);
    if (!(id in PRICES) || !(qty >= 1 && qty <= 99)) return null;
    total += PRICES[id] * qty;
  }
  return total;
}


const PRODUCT_PATHS = {
  'bumper-eco': '/products/offroad-bumper.html',
  'bumper-pro': '/products/offroad-bumper.html',
  hood: '/products/custom-body-kit.html',
  fender: '/products/custom-body-kit.html',
  grille: '/products/custom-body-kit.html',
  kit: '/products/custom-body-kit.html',
  moto: '/products/custom-motorcycle.html',
  'abs-grille': '/products/abs-grille-guard.html',
  'bumper-lc70': '/products/bumper-lc70.html',
  'bumper-amico': '/products/bumper-amico.html',
  'bumper-foton': '/products/bumper-foton.html',
  'bumper-patrol': '/products/bumper-patrol.html',
  'bumper-saranza': '/products/bumper-saranza.html',
};

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
});

function readCookie(request, name) {
  const raw = request.headers.get('Cookie') || '';
  const item = raw.split(';').map(x => x.trim()).find(x => x.startsWith(name + '='));
  return item ? decodeURIComponent(item.slice(name.length + 1)) : '';
}

function decodeB64Url(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
  const binary = atob(padded);
  return Uint8Array.from(binary, c => c.charCodeAt(0));
}

async function verifyTorobToken(request) {
  if (request.headers.get('X-Torob-Token-Version') !== '1') return false;
  const token = request.headers.get('X-Torob-Token') || '';
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  try {
    const header = JSON.parse(new TextDecoder().decode(decodeB64Url(parts[0])));
    const claims = JSON.parse(new TextDecoder().decode(decodeB64Url(parts[1])));
    if (header.alg !== 'EdDSA' || header.typ !== 'JWT' || header.v !== 1) return false;
    const host = request.headers.get('Host');
    if (!host || claims.aud !== host) return false;
    const now = Math.floor(Date.now() / 1000);
    if (!Number.isFinite(claims.exp) || now >= claims.exp) return false;
    if (!Number.isFinite(claims.nbf) || now < claims.nbf) return false;
    const spki = decodeB64Url('MCowBQYDK2VwAyEAt6Mu4T0pBORY11W+QeM35UsmLO3vsf+6yKpFDEImFk0=');
    const key = await crypto.subtle.importKey('spki', spki, { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify(
      { name: 'Ed25519' }, key, decodeB64Url(parts[2]),
      new TextEncoder().encode(parts[0] + '.' + parts[1])
    );
  } catch (e) {
    return false;
  }
}

async function handleOrderCreate(request, env) {
  if (!env.DB) return json({ success: false, error: 'order_storage_unavailable' }, 503);
  let input;
  try { input = await request.json(); } catch (e) { return json({ success: false, error: 'invalid_json' }, 400); }
  const items = Array.isArray(input.items) ? input.items : [];
  const customer = input.customer && typeof input.customer === 'object' ? input.customer : {};
  if (!items.length || items.length > 30) return json({ success: false, error: 'invalid_items' }, 400);
  const phone = String(customer.phone || '').replace(/[\s()-]/g, '');
  if (!/^09\d{9}$/.test(phone)) return json({ success: false, error: 'invalid_phone' }, 400);
  let orderValue = 0;
  const products = [];
  const normalizedItems = [];
  for (const item of items) {
    const id = String(item.id || '');
    const qty = Number(item.q);
    if (!Object.prototype.hasOwnProperty.call(PRICES, id) || !Object.prototype.hasOwnProperty.call(PRODUCT_PATHS, id) || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      return json({ success: false, error: 'invalid_item' }, 400);
    }
    const price = PRICES[id];
    if (/^bumper-(lc70|amico|foton|patrol|saranza)$/.test(id) && !['سفید', 'مشکی'].includes(item.color)) {
      return json({ success: false, error: 'color_unavailable' }, 400);
    }
    orderValue += price * qty;
    products.push({ product_url: 'https://offroadkit.ir' + PRODUCT_PATHS[id], product_price: price, quantity: qty });
    normalizedItems.push({ id, quantity: qty, color: String(item.color || '').slice(0, 80), vehicle: String(item.veh || '').slice(0, 120), note: String(item.note || '').slice(0, 1000), request: !!item.req });
  }
  if (!Number.isSafeInteger(orderValue) || orderValue <= 0) return json({ success: false, error: 'invalid_total' }, 400);
  const now = new Date().toISOString();
  const id = crypto.randomUUID();
  const clid = readCookie(request, 'torob_clid').slice(0, 200);
  const safeCustomer = {
    name: String(customer.name || '').trim().slice(0, 120),
    phone,
    email: String(customer.email || '').trim().slice(0, 254),
    province: String(customer.province || '').trim().slice(0, 100),
    city: String(customer.city || '').trim().slice(0, 100),
    address: String(customer.address || '').trim().slice(0, 1000),
    postal: String(customer.postal || '').trim().slice(0, 20),
    shipping: String(customer.shipping || '').trim().slice(0, 80),
    car: String(customer.car || '').trim().slice(0, 160),
    notes: String(customer.notes || '').trim().slice(0, 1500),
  };
  try {
    await env.DB.prepare(
      'INSERT INTO orders (id, purchase_timestamp, last_updated_timestamp, torob_clid, status, phone_number, order_value, products_json, customer_json, items_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(id, now, now, clid || null, 'pending', phone, orderValue, JSON.stringify(products), JSON.stringify(safeCustomer), JSON.stringify(normalizedItems)).run();
  } catch (e) {
    return json({ success: false, error: 'order_save_failed' }, 500);
  }
  return json({ success: true, order_id: id });
}

async function handleTorobOrders(request, env) {
  if (String(env.TOROB_ENABLED || '').toLowerCase() !== 'true') return json({ success: false, error: 'access_disabled' }, 403);
  if (!env.DB) return json({ success: false, error: 'order_storage_unavailable' }, 503);
  if (!(await verifyTorobToken(request))) return json({ success: false, error: 'unauthorized' }, 401);
  const url = new URL(request.url);
  const gt = url.searchParams.get('purchase_timestamp_gt');
  const limit = Number(url.searchParams.get('limit'));
  if (!gt || !/^\d{4}-\d\d-\d\dT/.test(gt) || !Number.isInteger(limit) || limit < 1 || limit > 1000) {
    return json({ success: false, error: 'invalid_parameters' }, 400);
  }
  const parsed = Date.parse(gt);
  if (!Number.isFinite(parsed)) return json({ success: false, error: 'invalid_parameters' }, 400);
  try {
    const result = await env.DB.prepare(
      "SELECT purchase_timestamp, last_updated_timestamp, torob_clid, status, phone_number, order_value, products_json FROM orders WHERE torob_clid IS NOT NULL AND purchase_timestamp > ? AND status IN ('completed','cancelled') ORDER BY purchase_timestamp ASC LIMIT ?"
    ).bind(new Date(parsed).toISOString(), limit).all();
    const data = (result.results || []).map(row => ({
      purchase_timestamp: row.purchase_timestamp,
      last_updated_timestamp: row.last_updated_timestamp,
      torob_clid: row.torob_clid,
      status: row.status,
      order_value: row.order_value,
      phone_number: row.phone_number,
      products: JSON.parse(row.products_json || '[]')
    }));
    return json({ success: true, data });
  } catch (e) {
    return json({ success: false, error: 'order_query_failed' }, 500);
  }
}

async function handlePay(request, env) {
  if (!env.DB) return page('ثبت سفارش ممکن نیست', '<h1>ذخیره‌سازی سفارش تنظیم نشده است</h1><p>لطفاً بعداً دوباره تلاش کنید.</p>', 503);
  const url = new URL(request.url);
  const orderId = url.searchParams.get('order_id') || '';
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return page('سفارش نامعتبر', '<h1>شناسه سفارش نامعتبر است</h1>', 400);
  const order = await env.DB.prepare('SELECT id, order_value, status, payment_id FROM orders WHERE id = ?').bind(orderId).first();
  if (!order || order.status !== 'pending') return page('سفارش یافت نشد', '<h1>سفارش معتبر یا در انتظار پرداخت نیست</h1>', 404);
  if (order.payment_id) return Response.redirect(`${BITPAY}/gateway-${encodeURIComponent(order.payment_id)}-get`, 303);
  if (!env.BITPAY_API) return page('خطای تنظیمات', '<h1>درگاه هنوز تنظیم نشده</h1><p>کلید BITPAY_API در کلادفلر ثبت نشده است.</p>', 500);
  const body = new URLSearchParams({
    api: env.BITPAY_API,
    amount: String(Number(order.order_value) * 10),
    redirect: url.origin + '/pay-callback',
    factorId: orderId,
    description: 'سفارش آفرودکیت',
  });
  let res;
  try { res = await fetch(BITPAY + '/gateway-send', { method: 'POST', body }); }
  catch (e) { return page('خطا', '<h1>اتصال به درگاه برقرار نشد</h1><p>چند دقیقه بعد دوباره تلاش کنید.</p><a class="b" href="/cart.html">بازگشت به سبد</a>', 502); }
  if (!res.ok) return page('خطای درگاه', '<h1>درگاه درخواست را نپذیرفت</h1><p>پاسخ نامعتبر از درگاه دریافت شد.</p><a class="b" href="/cart.html">بازگشت به سبد</a>', 502);
  const code = parseInt((await res.text()).trim(), 10);
  if (!Number.isSafeInteger(code) || code <= 0) {
    return page('خطای درگاه', '<h1>درگاه درخواست را نپذیرفت</h1><p>کد پاسخ معتبر نیست.</p><a class="b" href="/cart.html">بازگشت به سبد</a>', 502);
  }
  try {
    const linked = await env.DB.prepare(
      "UPDATE orders SET payment_id = ? WHERE id = ? AND status = 'pending' AND payment_id IS NULL"
    ).bind(String(code), orderId).run();
    if (!linked.meta || linked.meta.changes !== 1) {
      const current = await env.DB.prepare('SELECT payment_id FROM orders WHERE id = ?').bind(orderId).first();
      if (!current || String(current.payment_id || '') !== String(code)) {
        return page('خطای ثبت پرداخت', '<h1>اتصال پرداخت به سفارش انجام نشد</h1><p>لطفاً دوباره از سبد خرید اقدام کنید.</p>', 409);
      }
    }
  } catch (e) {
    return page('خطای ثبت پرداخت', '<h1>ذخیره شناسه پرداخت انجام نشد</h1><p>لطفاً با پشتیبانی تماس بگیرید.</p>', 500);
  }
  return Response.redirect(`${BITPAY}/gateway-${code}-get`, 303);
}

async function handleCallback(request, env) {
  let data = new URL(request.url).searchParams;
  if (request.method === 'POST') {
    try { data = await request.formData(); } catch (e) {}
  }
  const trans_id = data.get('trans_id'), id_get = data.get('id_get');
  const fail = (msg) => page('پرداخت ناموفق', `<h1>❌ پرداخت انجام نشد</h1><p>${msg}</p><a class="b" href="/cart.html">بازگشت به سبد</a>`);
  if (!trans_id || !id_get) return fail('اطلاعات بازگشت از درگاه ناقص است.');
  if (!env.DB) return page('خطای ثبت سفارش', '<h1>ذخیره‌سازی سفارش در دسترس نیست</h1><p>برای بررسی پرداخت با پشتیبانی تماس بگیرید.</p>', 503);
  if (!env.BITPAY_API) return page('خطای تنظیمات', '<h1>تنظیمات درگاه در دسترس نیست</h1><p>برای بررسی پرداخت با پشتیبانی تماس بگیرید.</p>', 503);
  let order;
  try {
    order = await env.DB.prepare('SELECT id, status, transaction_id, order_value FROM orders WHERE payment_id = ?').bind(String(id_get)).first();
  } catch (e) {
    return page('خطای ثبت سفارش', '<h1>خواندن سفارش ممکن نشد</h1><p>برای بررسی پرداخت با پشتیبانی تماس بگیرید.</p>', 503);
  }
  if (!order) return fail('سفارش متناظر با شناسه پرداخت پیدا نشد.');
  let r;
  try {
    r = await fetch(BITPAY + '/gateway-result-second', {
      method: 'POST',
      body: new URLSearchParams({ api: env.BITPAY_API, id_get, trans_id, json: '1' }),
    });
  } catch (e) { return fail('تایید پرداخت ممکن نشد. اگر مبلغ کم شده، با ما تماس بگیرید.'); }
  if (!r.ok) return fail('پاسخ تایید پرداخت از درگاه معتبر نبود.');
  const txt = (await r.text()).trim();
  let verification = null;
  try { verification = JSON.parse(txt); } catch (e) {}
  const expectedAmount = Number(order.order_value) * 10;
  const verified = verification &&
    Number(verification.status) === 1 &&
    Number(verification.amount) === expectedAmount &&
    String(verification.factorId) === String(order.id);
  if (!verified) return fail('تایید پرداخت یا تطبیق مبلغ و شماره سفارش انجام نشد. اگر مبلغ از حساب شما کسر شده، با پشتیبانی تماس بگیرید.');
  const now = new Date().toISOString();
  if (order.status === 'completed' && String(order.transaction_id || '') === String(trans_id)) {
    return page('پرداخت موفق', `<h1>✅ پرداخت موفق</h1><p>سفارش شما قبلاً ثبت نهایی شده است.</p><p>کد پیگیری: <b>${String(trans_id).replace(/[^0-9A-Za-z-]/g, '')}</b></p><a class="b" href="/">بازگشت به سایت</a>`);
  }
  if (order.status !== 'pending') return page('نیاز به بررسی', '<h1>وضعیت سفارش نیازمند بررسی است</h1><p>با پشتیبانی تماس بگیرید.</p>', 202);
  const update = await env.DB.prepare(
    "UPDATE orders SET status = 'completed', last_updated_timestamp = ?, transaction_id = ? WHERE id = ? AND payment_id = ? AND status = 'pending'"
  ).bind(now, String(trans_id).slice(0, 120), order.id, String(id_get)).run();
  if (!update.meta || update.meta.changes !== 1) {
    const current = await env.DB.prepare('SELECT status, transaction_id FROM orders WHERE id = ?').bind(order.id).first();
    if (!current || current.status !== 'completed' || String(current.transaction_id || '') !== String(trans_id)) {
      return page('نیاز به بررسی', '<h1>پرداخت تایید شد</h1><p>ثبت نهایی سفارش نیازمند بررسی پشتیبانی است. کد پیگیری را نگه دارید.</p>', 202);
    }
  }
  return page('پرداخت موفق',
    `<h1>✅ پرداخت موفق</h1><p>سفارش شما ثبت شد و ساخت به‌زودی شروع می‌شود.</p><p>کد پیگیری: <b>${String(trans_id).replace(/[^0-9A-Za-z-]/g, '')}</b></p><a class="b" href="/">بازگشت به سایت</a>
<script>try{localStorage.removeItem('okcart2');localStorage.removeItem('okorder2')}catch(e){}</script>`);
}


const LANDING_PAGE = "<!doctype html>\n<html lang=\"fa\" dir=\"rtl\">\n<head>\n<meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\">\n<title>Offroadkit | HomeKit — دو مسیر، یک مجموعه</title>\n<meta name=\"description\" content=\"از میان دو مسیر Offroadkit و HomeKit، فروشگاه موردنظر خود را انتخاب کنید. تجهیزات آفرود و خودرو، و اکسسوری خانه و محل کار.\">\n<meta name=\"robots\" content=\"index,follow\">\n<link rel=\"canonical\" href=\"https://offroadkit.ir/\">\n<meta property=\"og:title\" content=\"Offroadkit | HomeKit — دو مسیر، یک مجموعه\">\n<meta property=\"og:description\" content=\"دو مسیر مستقل برای خودرو و آفرود، خانه و محل کار.\">\n<meta property=\"og:url\" content=\"https://offroadkit.ir/\">\n<link rel=\"icon\" href=\"/favicon.ico\">\n<style>\n*{box-sizing:border-box}\n:root{--violet:#a58ad9;--violet-line:#b8a5e5;--ink:#282a37;--muted:#777786}\nbody{margin:0;min-height:100vh;font-family:Tahoma,Arial,sans-serif;color:var(--ink);background:#e9eaf0;overflow-x:hidden}\nbody:before{content:\"\";position:fixed;inset:0;pointer-events:none;opacity:.16;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='190' height='160' viewBox='0 0 190 160'%3E%3Cg fill='none' stroke='%23b39be8' stroke-width='2.1' stroke-linecap='round' stroke-linejoin='round' opacity='.82'%3E%3Cpath d='M18 28q8-12 16 0t16 0M125 22l8 8-8 8-8-8zM40 104c0-12 18-12 18 0v9H40zM143 100a12 12 0 1 0 24 0a12 12 0 1 0-24 0M15 140l10-10 10 10-10 10zM93 62q12-15 24 0t24 0M85 130h20m-10-10v20'/%3E%3Ccircle cx='78' cy='22' r='5'/%3E%3Cpath d='M165 38q-8 0-8 8t8 8q8 0 8-8t-8-8zM66 70l8 8-8 8-8-8z'/%3E%3C/g%3E%3C/svg%3E\");background-size:190px 160px}\n.shell{position:relative;z-index:1;max-width:980px;margin:auto;padding:28px 20px 30px}\n.top{text-align:center}.brand-mark{display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;background:#fff;border:1px solid #e6e1ef;border-radius:18px;box-shadow:0 7px 22px #40345c12}\n.brand-mark img{display:block;width:44px;height:44px;object-fit:contain}\n.seal{display:inline-flex;align-items:center;justify-content:center;background:#fff;border:1px solid #e6e1ef;border-radius:12px;padding:6px 10px;min-height:76px;min-width:84px;margin-top:12px}\n.seal img{display:block;width:auto;height:64px;max-width:100%}\nh1{font-size:clamp(24px,3.8vw,34px);font-weight:800;margin:14px 0 6px}.subtitle{font-size:15px;color:#4B5563;margin:0}\n.branch-map{position:relative;max-width:790px;margin:18px auto 0;padding-top:34px}\n.branch-map:before{content:\"\";position:absolute;top:0;left:50%;height:28px;border-left:2px solid var(--violet-line);filter:drop-shadow(0 0 3px #a88bdb)}\n.branch-map:after{content:\"\";position:absolute;top:27px;left:25%;right:25%;border-top:2px solid var(--violet-line);filter:drop-shadow(0 0 3px #a88bdb)}\n.branches{display:grid;grid-template-columns:1fr 1fr;gap:34px;position:relative}\n.branch{position:relative;text-align:center;min-width:0}\n.branch:before{content:\"\";position:absolute;top:-7px;left:50%;height:27px;border-left:2px solid var(--violet-line);filter:drop-shadow(0 0 3px #a88bdb)}\n.visual{display:block;position:relative;width:min(100%,310px);height:185px;margin:20px auto 9px;border:0;padding:0;background:transparent;cursor:pointer;overflow:hidden}\n.visual img{width:100%;height:100%;object-fit:cover;opacity:.92;filter:saturate(.9);-webkit-mask-image:radial-gradient(ellipse at center, #000 32%,#0009 57%,transparent 86%);mask-image:radial-gradient(ellipse at center, #000 32%,#0009 57%,transparent 86%);transition:transform .35s,opacity .35s}\n.visual:hover img,.visual:focus-visible img{transform:scale(1.045);opacity:.95}\n.branch h2{font-size:24px;font-weight:800;margin:3px 0 5px;letter-spacing:.2px}\n.tagline{font-size:14px;color:#4B5563;margin:0 0 12px}\ndetails{max-width:330px;margin:0 auto 10px;text-align:right;background:#ffffffb8;border:1px solid #dcd6e9;border-radius:12px;overflow:hidden}\nsummary{list-style:none;cursor:pointer;padding:12px 14px;color:#56418A;font-size:14px;font-weight:bold}\nsummary::-webkit-details-marker{display:none}\nsummary:after{content:\"＋\";float:left;font-size:16px;line-height:12px}details[open] summary:after{content:\"−\"}\n.details-body{padding:0 14px 12px;color:#4B5563;font-size:14px;line-height:2}\n.enter{display:inline-flex;align-items:center;justify-content:center;min-height:46px;text-decoration:none;padding:10px 24px;border-radius:10px;background:#1F2937;color:#fff;font-size:15px;font-weight:bold}\n.home .enter{background:#6B52A3}.home .enter:hover{background:#56418A}.off .enter:hover{background:#111827}.status{display:block;font-size:13px;color:#56418A;margin-top:8px}\n.trust{margin:25px auto 0;text-align:center;border-top:1px solid #cbc5d8;padding-top:15px}.trust-label{font-size:13px;color:#4B5563;margin-bottom:9px}\n.trust-links{display:flex;justify-content:center;gap:10px;flex-wrap:wrap}.trust-links a{font-size:13px;color:#374151;text-decoration:none;background:#ffffffc9;border:1px solid #ddd8e8;border-radius:9px;padding:7px 13px}\nfooter{text-align:center;color:#6B7280;font-size:13px;margin-top:18px}\ndialog{border:1px solid #e2dced;border-radius:19px;padding:0;width:min(92vw,460px);color:var(--ink);box-shadow:0 20px 70px #17132655}\ndialog::backdrop{background:#17152377;backdrop-filter:blur(4px)}\n.about{padding:24px;text-align:center}.about h3{margin:0 0 10px;font-size:20px}.about p{font-size:15px;line-height:2;color:#4B5563;margin:0 0 17px}.about a{display:inline-block;background:#6B52A3;color:#fff;text-decoration:none;padding:11px 20px;border-radius:9px;font-size:15px}.close{position:absolute;left:12px;top:10px;border:0;background:#f0edf5;border-radius:50%;width:30px;height:30px;cursor:pointer;font-size:18px;color:#666}\n@media(max-width:620px){.shell{padding:19px 13px 24px}.branch-map{margin-top:16px;padding-top:29px}.branches{gap:10px}.branch-map:after{left:25%;right:25%}.visual{height:140px;margin-top:18px}.branch h2{font-size:20px}.tagline{font-size:13px;min-height:40px}.branch details{font-size:13px}.branch summary{padding:11px 9px;font-size:13px}.details-body{font-size:13px;padding:0 9px 10px}.enter{padding:9px 12px;font-size:14px;width:100%}.status{font-size:13px}}\n@media(max-width:370px){.visual{height:118px}.branch h2{font-size:18px}.enter{font-size:13px}}\n</style>\n<link rel=\"stylesheet\" href=\"/assets/brand.css\">\n</head>\n<body><main class=\"shell\">\n<header class=\"top\">\n<div class=\"brand-mark\"><img src=\"/logo-mark.png\" alt=\"لوگوی مجموعه آفرودکیت و هوم‌کیت\" width=\"44\" height=\"44\"></div>\n<h1>یک مجموعه، دو مسیر مستقل</h1><p class=\"subtitle\">مسیر موردنظرت را انتخاب کن</p>\n</header>\n<section class=\"branch-map\" aria-label=\"انتخاب مسیر فروشگاه\"><div class=\"branches\">\n<article class=\"branch off\">\n<button class=\"visual\" type=\"button\" data-about=\"offroad\" aria-label=\"درباره من؛ آفرودکیت\"><img src=\"/images/workshop-render-front.webp\" alt=\"تصویر خودرو و تجهیزات آفرود\"></button>\n<h2>Offroadkit</h2><p class=\"tagline\">آفرود، خودرو و کمپینگ</p>\n<details><summary>معرفی آفرودکیت</summary><div class=\"details-body\">طراحی و عرضه تجهیزات و قطعات سفارشی خودرو، کیت بدنه و لوازم سفر و کمپینگ؛ با تمرکز بر کاربرد، ساخت و شخصی‌سازی.</div></details>\n<a class=\"enter\" href=\"/offroad/\">ورود مستقیم به آفرودکیت</a>\n</article>\n<article class=\"branch home\">\n<button class=\"visual\" type=\"button\" data-about=\"homekit\" aria-label=\"درباره من؛ هوم‌کیت\"><img src=\"/homekit/keyholder-04-bmw-mpower.webp\" alt=\"جاکلیدی دیواری هوم‌کیت با طرح عقب خودرو\"></button>\n<h2>HomeKit</h2><p class=\"tagline\">اکسسوری خانه و محل کار</p>\n<details><summary>معرفی هوم‌کیت</summary><div class=\"details-body\">مجموعه‌ای برای اکسسوری‌های کاربردی خانه و محل کار، از جمله محصولات طراحی و ساخته‌شده با چاپ سه‌بعدی؛ فروشگاه در حال آماده‌سازی است.</div></details>\n<a class=\"enter\" href=\"/homekit/\">ورود به صفحه هوم‌کیت</a><span class=\"status\">در حال آماده‌سازی</span>\n</article>\n</div></section>\n<section class=\"trust\"><div class=\"trust-label\">درگاه‌ها و خدمات پرداخت</div><div class=\"trust-links\"><a href=\"https://torobpay.com/pay/22395969?order_journey_source=qr_code\" target=\"_blank\" rel=\"noopener noreferrer\">ترب‌پی · پرداخت اقساطی</a><a href=\"https://bitpay.ir/certificate-225359-offroadkit.ir\" target=\"_blank\" rel=\"noopener noreferrer\">گواهی بیت‌پی</a></div><div class=\"seal\"><a referrerpolicy=\"origin\" target=\"_blank\" href=\"https://trustseal.enamad.ir/?id=9181562&amp;Code=Ny9A9tIDYLfzqHhxA0i7rMHcWHqbAhkI\"><img referrerpolicy=\"origin\" src=\"https://trustseal.enamad.ir/logo.aspx?id=9181562&amp;Code=Ny9A9tIDYLfzqHhxA0i7rMHcWHqbAhkI\" alt=\"نماد اعتماد الکترونیکی\"></a></div></section>\n<footer>صفحه رسمی انتخاب فروشگاه</footer>\n</main>\n<dialog id=\"about-dialog\"><button class=\"close\" type=\"button\" aria-label=\"بستن\" data-close>×</button><div class=\"about\"><h3 id=\"about-title\">درباره من</h3><p id=\"about-copy\"></p><a id=\"about-link\" href=\"/offroad/\">ورود به فروشگاه</a></div></dialog>\n<script>\n(()=>{const d=document.getElementById('about-dialog'),title=document.getElementById('about-title'),copy=document.getElementById('about-copy'),link=document.getElementById('about-link');const data={offroad:{title:'درباره من | Offroadkit',copy:'آفرودکیت بر ساخت و عرضه تجهیزات سفارشی خودرو، قطعات بدنه و محصولات مرتبط با آفرود و کمپینگ تمرکز دارد. برای دیدن محصولات و جزئیات بیشتر وارد فروشگاه آفرودکیت شوید.',href:'/offroad/',label:'مشاهده آفرودکیت'},homekit:{title:'درباره من | HomeKit',copy:'هوم‌کیت مسیر اکسسوری‌های کاربردی خانه و محل کار است و بخشی از محصولات آن با طراحی اختصاصی و چاپ سه‌بعدی آماده می‌شوند. برای مشاهده معرفی و وضعیت آماده‌سازی وارد صفحه هوم‌کیت شوید.',href:'/homekit/',label:'مشاهده هوم‌کیت'}};document.querySelectorAll('[data-about]').forEach(b=>b.addEventListener('click',()=>{const x=data[b.dataset.about];title.textContent=x.title;copy.textContent=x.copy;link.href=x.href;link.textContent=x.label;d.showModal()}));d.querySelector('[data-close]').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()})})();\n</script>\n</body></html>";
const HOMEKIT_PAGE = "<!doctype html><html lang=\"fa\" dir=\"rtl\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>HomeKit | در حال آماده‌سازی</title><meta name=\"robots\" content=\"noindex,nofollow\"><link rel=\"canonical\" href=\"https://offroadkit.ir/homekit/\"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#e9eaf0;color:#292938;font-family:Tahoma,Arial,sans-serif;padding:20px;box-sizing:border-box}main{max-width:520px;text-align:center;background:#ffffffed;border:1px solid white;border-radius:22px;padding:32px;box-shadow:0 12px 35px #34334b18}h1{font-size:26px}p{line-height:2;color:#666}a{display:inline-block;margin-top:12px;padding:10px 22px;background:#8872ba;color:white;border-radius:10px;text-decoration:none}</style></head><body><main><h1>HomeKit</h1><p>فروشگاه لوازم و اکسسوری خانه و محل کار در حال آماده‌سازی است.</p><a href=\"/\">بازگشت به انتخاب فروشگاه</a></main></body></html>";
const SITEMAP_XML = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<urlset xmlns=\"http://www.sitemaps.org/schemas/sitemap/0.9\">\n  <url><loc>https://offroadkit.ir/</loc><lastmod>2026-12-23</lastmod><priority>1.0</priority></url>\n  <url><loc>https://offroadkit.ir/offroad/</loc><lastmod>2026-12-23</lastmod><priority>0.9</priority></url>\n  <url><loc>https://offroadkit.ir/products/offroad-bumper.html</loc><lastmod>2026-12-09</lastmod><priority>0.9</priority></url>\n  <url><loc>https://offroadkit.ir/products/custom-body-kit.html</loc><lastmod>2026-12-09</lastmod><priority>0.9</priority></url>\n  <url><loc>https://offroadkit.ir/products/custom-motorcycle.html</loc><lastmod>2026-12-09</lastmod><priority>0.8</priority></url>\n  <url><loc>https://offroadkit.ir/cart.html</loc><lastmod>2026-12-10</lastmod><priority>0.8</priority></url>\n  <url><loc>https://offroadkit.ir/return-policy.html</loc><lastmod>2026-12-11</lastmod><priority>0.5</priority></url>\n  <url><loc>https://offroadkit.ir/answers/custom-body.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/kit-parts.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/pricing.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/warranty.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/order.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/reviews-discount.html</loc><priority>0.5</priority></url>\n  <url><loc>https://offroadkit.ir/answers/sedan-body-kit.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/custom-fenders.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/pickup-body-kit.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/sport-body-design.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/travel-equipment.html</loc><priority>0.6</priority></url>\n  <url><loc>https://offroadkit.ir/answers/camping-equipment.html</loc><priority>0.6</priority></url>\n</urlset>\n";
const BITPAY_BADGE = '<div class="bitpay-footer-badge" style="display:flex;justify-content:center;align-items:center;margin:14px auto 0;padding:8px 12px;width:max-content;max-width:100%;background:#fff;border-radius:8px"><a href="https://bitpay.ir/certificate-225359-offroadkit.ir" target="_blank" rel="noopener noreferrer" aria-label="گواهی اعتماد بیت‌پی"><img src="https://bitpay.ir/theme/public/images/trusted-logo.svg" alt="گواهی اعتماد بیت‌پی" style="display:block;width:auto;height:42px;max-width:100%"/></a></div>';
const TRUST_BLOCK = "<div class=\"enamad-seal\" style=\"margin:14px 0 0;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px\">\n                <div class=\"trust-seals-row\" style=\"display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:nowrap;width:100%\">\n                    <span style=\"display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:112px;height:76px;background:#fff;padding:6px;border-radius:8px;line-height:0;overflow:hidden\"><a referrerpolicy='origin' target='_blank' href='https://trustseal.enamad.ir/?id=9181562&Code=Ny9A9tIDYLfzqHhxA0i7rMHcWHqbAhkI'><img referrerpolicy='origin' src='https://trustseal.enamad.ir/logo.aspx?id=9181562&Code=Ny9A9tIDYLfzqHhxA0i7rMHcWHqbAhkI' alt='نماد اعتماد الکترونیکی آفرودکیت' style='cursor:pointer;max-width:100%;max-height:100%;object-fit:contain' code='Ny9A9tIDYLfzqHhxA0i7rMHcWHqbAhkI'></a></span>\n                </div>\n                <a href=\"https://torobpay.com/pay/22395969?order_journey_source=qr_code\" target=\"_blank\" rel=\"noopener noreferrer\" aria-label=\"پرداخت از طریق ترب‌پی در ۴ قسط\" style=\"display:inline-flex;align-items:center;justify-content:center;gap:9px;width:220px;max-width:100%;box-sizing:border-box;padding:8px 12px;border:1px solid #b8d9c2;border-radius:9px;background:#eff9f1;color:#075a32;line-height:1.45;text-decoration:none\"><img src=\"/images/torobpay-qr.png\" alt=\"کد QR پرداخت ترب‌پی\" width=\"64\" height=\"64\" style=\"width:64px;height:64px;flex:0 0 64px;object-fit:contain\"><span style=\"display:flex;flex-direction:column;font-weight:900;font-size:17px;white-space:nowrap\">ترب‌پی<small style=\"font-size:11px;font-weight:700\">پرداخت در ۴ قسط</small></span></a>\n            </div>";
const BUSINESS_LICENSE_BADGE = '<span style="display:flex;align-items:center;justify-content:center;box-sizing:border-box;width:112px;height:76px;background:#fff;padding:4px;border-radius:8px;line-height:0;overflow:hidden"><a href="/images/javaz_kasb.webp" aria-label="مشاهده تصویر پروانه کسب"><img src="/images/javaz_kasb.webp" alt="پروانه کسب صافکاری و گلگیرسازی در لنگرود" loading="lazy" style="max-width:100%;max-height:100%;object-fit:contain"></a></span>';
const TRUST_BLOCK_WITH_LICENSE = TRUST_BLOCK.replace(
  '</div>\n                <a href="https://torobpay.com',
  '</div>\n                ' + BUSINESS_LICENSE_BADGE + '\n                <a href="https://torobpay.com'
);

function replaceDivByClass(html, className, replacement) {
  const opening = new RegExp("<div\\b(?=[^>]*\\bclass=[\"'][^\"']*\\b" + className + "\\b[^\"']*[\"'])[^>]*>", "i");
  const match = opening.exec(html);
  if (!match) return html;
  const tokens = new RegExp("<\\/?div\\b[^>]*>", "gi");
  tokens.lastIndex = match.index;
  let depth = 0;
  let token;
  while ((token = tokens.exec(html))) {
    if (token[0].startsWith('</')) depth--;
    else if (!token[0].endsWith('/>')) depth++;
    if (depth === 0) return html.slice(0, match.index) + replacement + html.slice(tokens.lastIndex);
  }
  return html;
}


function withTorobCookie(response, url) {
  const clid = url.searchParams.get('torob_clid');
  if (!clid) return response;
  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', 'torob_clid=' + encodeURIComponent(clid.slice(0, 200)) + '; Max-Age=604800; Path=/; Secure; HttpOnly; SameSite=Lax');
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    if (pathname === '/') {
      return withTorobCookie(new Response(LANDING_PAGE, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } }), url);
    }
    if (pathname === '/index.html') return Response.redirect(url.origin + '/offroad/', 301);
    if (pathname === '/offroad') return Response.redirect(url.origin + '/offroad/', 301);
    if (pathname === '/images/custom-motorcycle.html') return Response.redirect(url.origin + '/products/custom-motorcycle.html', 301);
    if (pathname === '/offroad/' || pathname === '/offroad/index.html') {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = '/offroad/index.html';
      let assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: 'GET', headers: request.headers }));
      if (!assetResponse.ok) {
        assetUrl.pathname = '/index.html';
        assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: 'GET', headers: request.headers }));
      }
      if (!assetResponse.ok) return assetResponse;
      let html = await assetResponse.text();
      html = html.replace('href="https://offroadkit.ir/"','href="https://offroadkit.ir/offroad/"');
      html = html.replace('content="https://offroadkit.ir/"','content="https://offroadkit.ir/offroad/"');
      html = html.replace(/<meta name="enamad" content="[^"]*"\s*\/?>/i, '<meta name="enamad" content="9181562"/>');
      html = replaceDivByClass(html, 'enamad-seal', TRUST_BLOCK_WITH_LICENSE);
      if (!html.includes('class="bitpay-footer-badge"')) {
        html = html.replace('© ۱۴۰۴ آفرود کیت — تمامی حقوق محفوظ است.', '© ۱۴۰۴ آفرود کیت — تمامی حقوق محفوظ است.' + BITPAY_BADGE);
      }
      return withTorobCookie(new Response(html, { status: assetResponse.status, headers: assetResponse.headers }), url);
    }
    if (pathname === '/homekit') return Response.redirect(url.origin + '/homekit/', 301);
    if (pathname === '/homekit/' || pathname === '/homekit/index.html') {
      const assetUrl = new URL(request.url);
      assetUrl.pathname = '/homekit/index.html';
      const assetResponse = await env.ASSETS.fetch(new Request(assetUrl, { method: 'GET', headers: request.headers }));
      if (!assetResponse.ok) return assetResponse;
      return withTorobCookie(assetResponse, url);
    }
    if (pathname === '/sitemap.xml') {
      const assetResponse = await env.ASSETS.fetch(new Request(request.url, { method: 'GET', headers: request.headers }));
      return withTorobCookie(assetResponse, url);
    }
    if (pathname === '/torob/v1/orders') {
      if (request.method !== 'GET') return json({ success: false, error: 'method_not_allowed' }, 405, { allow: 'GET' });
      return handleTorobOrders(request, env);
    }
    if (pathname === '/order-create') {
      if (request.method !== 'POST') return json({ success: false, error: 'method_not_allowed' }, 405, { allow: 'POST' });
      return handleOrderCreate(request, env);
    }
    if (pathname === '/pay') return handlePay(request, env);
    if (pathname === '/pay-callback') return handleCallback(request, env);
    if (pathname === '/products/offroad-bumper') {
      return withTorobCookie(await env.ASSETS.fetch(request), url);
    }
    const assetResponse = await env.ASSETS.fetch(request);
    return withTorobCookie(assetResponse, url);
  },
};
