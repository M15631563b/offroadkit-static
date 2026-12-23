import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(path.join(root, file), 'utf8');
const home = read('homekit/index.html');
const product = read('homekit/product/car-key-holder.html');
const worker = read('worker.js');

assert.match(home, /<title>HomeKit/);
assert.match(home, /canonical[^>]+offroadkit\.ir\/homekit\//i);
assert.match(product, /canonical[^>]+offroadkit\.ir\/homekit\/product\/car-key-holder\.html/i);

const imageSources = [...product.matchAll(/<img\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => m[1]);
const localImages = [...new Set(imageSources.filter((src) => src.startsWith('/images/')))];
assert.ok(localImages.length >= 2, 'Product page must reference at least two local product photos.');
for (const src of localImages) {
  const relative = decodeURIComponent(src.replace(/^\//, ''));
  assert.ok(existsSync(path.join(root, relative)), `Missing product image: ${relative}`);
}

assert.match(worker, /pathname === '\/homekit\/'[\s\S]*?env\.ASSETS\.fetch/);
assert.match(worker, /https:\/\/offroadkit\.ir\/homekit\//);
assert.match(worker, /https:\/\/offroadkit\.ir\/homekit\/product\/car-key-holder\.html/);
assert.match(product, /قیمت پیشنهادی آزمایشی/);
assert.match(product, /قیمت قطعی فروش محسوب نمی‌شوند/);\nassert.match(worker, /request_too_large/);\nassert.match(worker, /invalid_email/);\nassert.match(worker, /invalid_postal_code/);\nassert.match(worker, /invalid_shipping_method/);\nassert.match(worker, /PRICES\\[id\\]/);

console.log('HomeKit repository checks passed.');
