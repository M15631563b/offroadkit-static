# راه‌اندازی اتصال پیگیری سفارش ترب

## وضعیت

کد endpoint در Worker آماده‌سازی شده، اما تا ایجاد D1 و اتصال binding با نام `DB` قابل استفاده نیست. دسترسی ترب به‌صورت پیش‌فرض خاموش است و فقط با متغیر `TOROB_ENABLED=true` فعال می‌شود.

## آدرس نهایی

`https://offroadkit.ir/torob/v1/orders`

## ۱. ساخت پایگاه داده D1

در Cloudflare Dashboard:
1. وارد Workers & Pages → D1 شوید.
2. یک دیتابیس با نام `offroadkit-orders` بسازید.
3. فایل `schema/torob-orders.sql` را در بخش Console دیتابیس اجرا کنید.

یا با Wrangler:
```sh
npx wrangler d1 create offroadkit-orders
npx wrangler d1 execute offroadkit-orders --remote --file=./schema/torob-orders.sql
```

## ۲. اتصال D1 به Worker

در تنظیمات Worker با نام `calm-fire-6b99`، بخش Settings → Bindings:
- نوع binding: D1 database
- Variable name: `DB`
- Database: `offroadkit-orders`

پس از ساخت دیتابیس، اگر استقرار با Wrangler انجام می‌شود، شناسه واقعی دیتابیس را در بخش `d1_databases` فایل `wrangler.jsonc` وارد کنید. شناسه ساختگی یا placeholder نباید منتشر شود.

## ۳. تنظیم متغیر فعال‌سازی

در Worker → Settings → Variables:
- `TOROB_ENABLED` = `false` تا زمان پایان آزمون‌ها
- پس از تست موفق، مقدار را به `true` تغییر دهید.

کلید درگاه موجود `BITPAY_API` باید به‌صورت Secret باقی بماند. هیچ کلید یا توکنی را در مخزن قرار ندهید.

## ۴. آزمون قبل از فعال‌سازی ترب

- یک سفارش آزمایشی بدون `torob_clid` ثبت و پرداخت کنید؛ خرید عادی باید کار کند و سفارش نباید در خروجی ترب باشد.
- یک سفارش آزمایشی با پارامتر `?torob_clid=test-click-id` باز کنید؛ پس از پرداخت موفق، سفارش باید در D1 با همان شناسه ذخیره شود.
- درخواست بدون JWT معتبر باید `401` برگرداند.
- وقتی `TOROB_ENABLED=false` است، درخواست باید `403` برگرداند.
- پس از فعال‌سازی، درخواست معتبر با `purchase_timestamp_gt` و `limit` باید فقط سفارش‌های منتسب به ترب و پرداخت‌شده را برگرداند.

## نکات پیاده‌سازی

- شناسه کلیک ترب در cookie امن و HttpOnly با مهلت ۷ روز نگهداری می‌شود.
- سفارش ابتدا با وضعیت داخلی `pending` ذخیره می‌شود؛ پس از تأیید پرداخت BitPay به `completed` تغییر می‌کند.
- فقط وضعیت‌های `completed` و `cancelled` در پاسخ ترب ارائه می‌شوند.
- برای لغو سفارش باید همان رکورد در D1 به `cancelled` تغییر کند و `last_updated_timestamp` به‌روز شود. رابط لغو سفارش هنوز در این تغییر پیاده‌سازی نشده است.
- هزینه ارسال در checkout فعلی عددی دریافت نمی‌کند؛ بنابراین `shipping_amount` در پاسخ ارسال نمی‌شود.
- endpoint فقط سفارش‌های دارای `torob_clid` را ارائه می‌کند.
