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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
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
    const clid = url.searchParams.get('torob_clid');
    const assetResponse = await env.ASSETS.fetch(request);
    if (!clid) return assetResponse;
    const headers = new Headers(assetResponse.headers);
    headers.append('Set-Cookie', 'torob_clid=' + encodeURIComponent(clid.slice(0, 200)) + '; Max-Age=604800; Path=/; Secure; HttpOnly; SameSite=Lax');
    return new Response(assetResponse.body, { status: assetResponse.status, statusText: assetResponse.statusText, headers });
  },
};
