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

assert.match(product, /تصویر تأییدشده مدل خودرو در انتظار بارگذاری/);
assert.match(product, /تصویر تأییدشده مدل گاراژ در انتظار بارگذاری/);
assert.doesNotMatch(product, /ResizedImage_/);
assert.doesNotMatch(home, /ResizedImage_/);

assert.match(worker, /pathname === '\/homekit\/'[\s\S]*?env\.ASSETS\.fetch/);
assert.match(worker, /https:\/\/offroadkit\.ir\/homekit\//);
assert.match(worker, /https:\/\/offroadkit\.ir\/homekit\/product\/car-key-holder\.html/);
assert.match(product, /قیمت پیشنهادی آزمایشی/);
assert.match(product, /قیمت قطعی فروش محسوب نمی‌شوند/);
assert.match(worker, /request_too_large/);
assert.match(worker, /invalid_email/);
assert.match(worker, /invalid_postal_code/);
assert.match(worker, /invalid_shipping_method/);
assert.match(worker, /PRICES\\[id\\]/);

console.log('HomeKit repository checks passed.');
