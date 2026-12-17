// The single source of truth. `state.data` is what gets saved; `state.cart`
// and `state.ui` live only for the current visit.
import { STORAGE_KEY, DEFAULT_EXPIRY_DAYS, DEFAULT_LANG, DEFAULT_CURRENCY } from './config.js';
import { seed } from './seed.js';
import { ymd } from './utils.js';

export const state = {
  data: null, // { products, sales, sample, expiryDays, shop, lang, currency, lastBackup }
  cart: [],   // [{ pid, qty }]
  ui: {
    view: 'dashboard',
    filter: 'all',        // Stock filter
    q: '',                // Stock search
    sort: 'attention',    // Stock sort
    sq: '',               // Sell search
    day: ymd(new Date()), // Reports: daily summary date
    month: ymd(new Date()).slice(0, 7), // Reports: monthly summary
  },
};

let fallback = null; // used if the browser refuses to store data

function read() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const data = JSON.parse(raw);
      if (data && Array.isArray(data.products) && Array.isArray(data.sales)) return data;
    }
  } catch (e) { /* fall through */ }
  return fallback;
}

export function save() {
  fallback = state.data;
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data)); } catch (e) { /* keep in memory */ }
}

/** Load saved data, or start with the sample data. */
export function init() {
  state.data = read();
  if (!state.data) {
    state.data = seed();
    save();
  }
  const legacy = state.data.lang === undefined && state.data.currency === undefined;
  let changed = false;
  if (typeof state.data.expiryDays !== 'number') { state.data.expiryDays = DEFAULT_EXPIRY_DAYS; changed = true; }
  if (state.data.lang !== 'en' && state.data.lang !== 'km') { state.data.lang = DEFAULT_LANG; changed = true; }
  if (state.data.currency !== 'USD' && state.data.currency !== 'KHR') {
    state.data.currency = legacy ? 'USD' : DEFAULT_CURRENCY;
    changed = true;
  }
  if (changed) save();
}

/** Replace everything (sample data, or an empty shop). */
export function replaceData(data) {
  state.data = data;
  state.cart = [];
  save();
}

export function emptyData(shop) {
  return {
    v: 1, products: [], sales: [], sample: false,
    expiryDays: state.data.expiryDays, shop,
    lang: state.data.lang, currency: state.data.currency, lastBackup: null,
  };
}

export const findProduct = (id) => state.data.products.find((p) => p.id === id);
