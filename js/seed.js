// Sample data so the app opens in a realistic state. Dates are relative to
// today, and sales come from a seeded random generator so they look the same
// every time the sample is loaded.
import { DEFAULT_EXPIRY_DAYS, DEFAULT_SHOP_NAME, DEFAULT_LANG, DEFAULT_CURRENCY } from './config.js';
import { uid, ymd, startOfToday } from './utils.js';

// [name (en), name (km), category (en), category (km), in stock, minimum,
//  cost (USD), price (USD), expiry in days from today, sales popularity]
const PRODUCTS = [
  ['Instant noodles (pack)', 'មីកញ្ចប់', 'Dry goods', 'អាហារស្ងួត', 6, 20, 0.18, 0.25, 120, 10],
  ['Bottled water 500ml', 'ទឹកសុទ្ធដប 500ml', 'Drinks', 'ភេសជ្ជៈ', 48, 24, 0.12, 0.25, 300, 12],
  ['Iced coffee can', 'កាហ្វេកំប៉ុង', 'Drinks', 'ភេសជ្ជៈ', 18, 12, 0.55, 0.80, 90, 6],
  ['Soy milk carton', 'ទឹកសណ្តែកប្រអប់', 'Dairy', 'ទឹកដោះគោ', 14, 10, 0.40, 0.60, 5, 5],
  ['Yogurt cup', 'យ៉ាអួកែវ', 'Dairy', 'ទឹកដោះគោ', 9, 10, 0.35, 0.55, 3, 5],
  ['Eggs (10 pack)', 'ពងមាន់ (១០ គ្រាប់)', 'Fresh', 'អាហារស្រស់', 12, 8, 1.40, 1.80, 9, 4],
  ['Rice 5kg', 'អង្ករ 5kg', 'Dry goods', 'អាហារស្ងួត', 15, 6, 4.10, 4.90, 240, 3],
  ['Cooking oil 1L', 'ប្រេងឆា 1L', 'Pantry', 'គ្រឿងម្ហូប', 10, 6, 1.60, 2.00, 200, 3],
  ['Fish sauce 500ml', 'ទឹកត្រី 500ml', 'Pantry', 'គ្រឿងម្ហូប', 7, 5, 0.90, 1.25, 365, 2],
  ['Sugar 1kg', 'ស្ករស 1kg', 'Pantry', 'គ្រឿងម្ហូប', 22, 8, 0.80, 1.05, 400, 4],
  ['Sliced bread', 'នំប៉័ងចំណិត', 'Bakery', 'នំប៉័ង', 5, 6, 0.70, 1.00, 1, 5],
  ['Biscuit pack', 'នំកញ្ចប់', 'Snacks', 'អាហារសម្រន់', 30, 12, 0.30, 0.45, 60, 7],
  ['Laundry detergent 400g', 'ម្សៅបោកគក់ 400g', 'Household', 'គ្រឿងប្រើប្រាស់ក្នុងផ្ទះ', 11, 4, 1.20, 1.60, null, 2],
  ['Fruit juice 250ml', 'ទឹកផ្លែឈើ 250ml', 'Drinks', 'ភេសជ្ជៈ', 16, 10, 0.35, 0.55, -2, 3],
];
const RICE_INDEX = 6; // rice is only ever sold one bag at a time
const HISTORY_DAYS = 45;
const KHR_RATE = 4000;

function toCurrency(usd, currency) {
  return currency === 'KHR' ? Math.round((usd * KHR_RATE) / 100) * 100 : usd;
}

function seededRandom(seed) {
  return function next() {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildProducts(today, lang, currency) {
  const expiry = (offset) => {
    if (offset === null) return '';
    const d = new Date(today);
    d.setDate(d.getDate() + offset);
    return ymd(d);
  };
  const km = lang === 'km';
  return PRODUCTS.map((row) => ({
    id: uid(),
    name: km ? row[1] : row[0],
    cat: km ? row[3] : row[2],
    qty: row[4],
    min: row[5],
    cost: toCurrency(row[6], currency),
    price: toCurrency(row[7], currency),
    expiry: expiry(row[8]),
  }));
}

function buildSales(products, today) {
  const random = seededRandom(42);
  const now = new Date();
  const weights = PRODUCTS.map((row) => row[9]);
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const pickIndex = () => {
    let x = random() * totalWeight;
    let i = 0;
    for (; i < weights.length - 1; i++) {
      x -= weights[i];
      if (x < 0) break;
    }
    return i;
  };

  const sales = [];
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 0; daysAgo--) {
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);
    const weekend = day.getDay() === 0 || day.getDay() === 6;
    const count = daysAgo === 0 ? (now.getHours() < 8 ? 0 : 3) : 6 + Math.floor(random() * 7) + (weekend ? 3 : 0);

    for (let i = 0; i < count; i++) {
      const lastHour = daysAgo === 0 ? Math.max(7, Math.min(now.getHours(), 20)) : 20;
      const hour = 7 + Math.floor(random() * (lastHour - 6));
      const minute = daysAgo === 0 && hour === now.getHours()
        ? Math.floor(random() * Math.max(1, now.getMinutes()))
        : Math.floor(random() * 60);
      let when = new Date(day);
      when.setHours(hour, minute, Math.floor(random() * 60), 0);
      if (when > now) when = new Date(now.getTime() - 60000 * (i + 1));

      const lines = 1 + Math.floor(random() * 3);
      const used = {};
      const items = [];
      for (let k = 0; k < lines; k++) {
        const index = pickIndex();
        if (used[index]) continue;
        used[index] = true;
        const p = products[index];
        items.push({
          pid: p.id, name: p.name, price: p.price, cost: p.cost,
          qty: index === RICE_INDEX ? 1 : 1 + Math.floor(random() * 3),
        });
      }
      sales.push({ id: uid(), t: when.toISOString(), items });
    }
  }
  return sales.sort((a, b) => (a.t < b.t ? -1 : 1));
}

export function seed({ currency = DEFAULT_CURRENCY, lang = DEFAULT_LANG } = {}) {
  const today = startOfToday();
  const products = buildProducts(today, lang, currency);
  return {
    v: 1,
    products,
    sales: buildSales(products, today),
    sample: true,
    expiryDays: DEFAULT_EXPIRY_DAYS,
    shop: DEFAULT_SHOP_NAME,
    lang,
    currency,
    lastBackup: null,
  };
}
