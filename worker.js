/* آفرودکیت: Worker درگاه پرداخت بیت‌پی (/pay و /pay-callback) + سرو فایل‌های سایت */

// قیمت‌ها به تومان؛ باید با PRODUCTS داخل shop.js یکی باشند. مبلغ همیشه همین‌جا و سمت سرور حساب می‌شود.
const PRICES = {
  bumper: 100000,      // ⚠️ قیمت تست؛ قبل از فروش واقعی (۲۶ میلیون) درست کن، هم اینجا هم در shop.js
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
h1{font-size:30px}a.b{display:inline-block;margin-top:14px;background:#d81b60;color:#fff;text-decoration:none;font-weight:800;padding:14px 26px;border-radius:12px}</style></head><body><div class="c">${body}</div></body></html>`,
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

async function handlePay(request, env) {
  const url = new URL(request.url);
  const toman = parseItems(url.searchParams.get('items'));
  if (!toman) return page('سبد نامعتبر', '<h1>سبد خرید نامعتبر است</h1><p>لطفاً به سبد برگردید و دوباره تلاش کنید.</p><a class="b" href="/cart.html">بازگشت به سبد</a>', 400);
  if (!env.BITPAY_API) return page('خطای تنظیمات', '<h1>درگاه هنوز تنظیم نشده</h1><p>کلید BITPAY_API در کلادفلر ثبت نشده است.</p>', 500);

  const body = new URLSearchParams({
    api: env.BITPAY_API,
    amount: String(toman * 10), // بیت‌پی ریال می‌گیرد
    redirect: url.origin + '/pay-callback',
    factorId: 'OK' + Date.now(),
    description: (url.searchParams.get('desc') || 'سفارش آفرودکیت').slice(0, 200),
  });
  let res;
  try {
    res = await fetch(BITPAY + '/gateway-send', { method: 'POST', body });
  } catch (e) {
    return page('خطا', '<h1>اتصال به درگاه برقرار نشد</h1><p>چند دقیقه بعد دوباره تلاش کنید.</p><a class="b" href="/cart.html">بازگشت به سبد</a>', 502);
  }
  const code = parseInt((await res.text()).trim(), 10);
  if (!(code > 0)) {
    return page('خطای درگاه', `<h1>درگاه درخواست را نپذیرفت</h1><p>کد خطا: ${isNaN(code) ? 'نامشخص' : code}</p><a class="b" href="/cart.html">بازگشت به سبد</a>`, 502);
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

  let r;
  try {
    r = await fetch(BITPAY + '/gateway-result-second', {
      method: 'POST',
      body: new URLSearchParams({ api: env.BITPAY_API, id_get, trans_id, json: '1' }),
    });
  } catch (e) { return fail('تایید پرداخت ممکن نشد. اگر مبلغ کم شده، با ما تماس بگیرید.'); }
  const txt = (await r.text()).trim();
  let ok = false;
  try { const j = JSON.parse(txt); ok = Number(j.status) === 1; } catch (e) { ok = txt === '1'; }
  if (!ok) return fail('پرداخت تایید نشد. اگر مبلغ از حساب شما کسر شده، تا ۷۲ ساعت برگشت می‌خورد.');

  return page('پرداخت موفق',
    `<h1>✅ پرداخت موفق</h1><p>سفارش شما ثبت شد و ساخت به‌زودی شروع می‌شود.</p><p>کد پیگیری: <b>${String(trans_id).replace(/[^0-9A-Za-z-]/g, '')}</b></p><a class="b" href="/">بازگشت به سایت</a>
<script>try{localStorage.removeItem('okcart2');localStorage.removeItem('okorder2')}catch(e){}</script>`);
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/pay') return handlePay(request, env);
    if (pathname === '/pay-callback') return handleCallback(request, env);
    return env.ASSETS.fetch(request);
  },
};