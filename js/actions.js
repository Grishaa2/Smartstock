// Things the user does that change data: sell, undo, clear, sample, language.
import { state, findProduct, save, replaceData, emptyData } from './store.js';
import { seed } from './seed.js';
import { expiryOf, isLow, totals } from './domain.js';
import { money, uid, setCurrency } from './utils.js';
import { t, setLang } from './strings.js';
import { applyStatic, syncLangButton } from './ui/text.js';
import { toast } from './ui/toast.js';
import { refresh } from './router.js';
import * as sell from './views/sell.js';

function redrawSell() {
  sell.renderList();
  sell.renderCart();
}

export function addToCart(id) {
  const p = findProduct(id);
  if (!p) return;
  if (expiryOf(p).kind === 'expired') return toast(t('toast.expired', { name: p.name }));
  if (sell.quantityInCart(id) >= p.qty) return toast(t('toast.noMore', { name: p.name }));
  const line = state.cart.find((c) => c.pid === id);
  if (line) line.qty++;
  else state.cart.push({ pid: id, qty: 1 });
  redrawSell();
}

export function decreaseInCart(id) {
  const line = state.cart.find((c) => c.pid === id);
  if (!line) return;
  line.qty--;
  if (line.qty <= 0) removeFromCart(id);
  else redrawSell();
}

export function removeFromCart(id) {
  state.cart = state.cart.filter((c) => c.pid !== id);
  redrawSell();
}

export function clearCart() {
  state.cart = [];
  redrawSell();
}

export function recordSale() {
  const items = state.cart
    .map((c) => {
      const p = findProduct(c.pid);
      return p && { pid: p.id, name: p.name, qty: Math.min(c.qty, p.qty), price: p.price, cost: p.cost };
    })
    .filter((i) => i && i.qty > 0);
  if (!items.length) return;

  const sum = totals([{ items }]);
  state.data.sales.push({ id: uid(), t: new Date().toISOString(), items });

  const nowLow = [];
  for (const item of items) {
    const p = findProduct(item.pid);
    const wasLow = isLow(p);
    p.qty -= item.qty;
    if (isLow(p) && (!wasLow || p.qty === 0)) nowLow.push(p);
  }
  state.cart = [];
  save();

  toast(t('toast.saleRecorded', { rev: money(sum.rev), profit: money(sum.profit) }));
  if (nowLow.length) {
    const names = nowLow.slice(0, 2).map((p) => t('toast.left', { name: p.name, n: p.qty })).join(', ');
    const more = nowLow.length > 2 ? ' ' + t('toast.more', { n: nowLow.length - 2 }) : '';
    setTimeout(() => toast(t('toast.lowPrefix', { names: names + more })), 700);
  }
  redrawSell();
}

/** Take back the most recent sale and put its items back in stock. */
export function undoLastSale() {
  const sales = state.data.sales;
  if (!sales.length) return;
  const last = sales[sales.length - 1];
  for (const item of last.items) {
    const p = findProduct(item.pid);
    if (p) p.qty += item.qty;
  }
  sales.pop();
  save();
  redrawSell();
  toast(t('toast.saleUndone'));
}

/** Remove the sample products and sales so the owner can start their own. */
export function startFresh() {
  replaceData(emptyData(state.data.shop));
  refresh();
  toast(t('toast.freshCleared'));
}

export function loadSample() {
  replaceData(seed({ currency: state.data.currency, lang: state.data.lang }));
  refresh();
  toast(t('toast.sampleLoaded'));
}

/** Switch between Khmer and English and redraw everything. */
export function setLanguage(lang) {
  if (lang !== 'en' && lang !== 'km') return;
  state.data.lang = lang;
  setLang(lang);
  document.documentElement.lang = lang;
  save();
  applyStatic();
  syncLangButton();
  refresh();
}

/** Change the display currency (numbers themselves are not converted). */
export function setCurrencySetting(next) {
  if (next !== 'USD' && next !== 'KHR') return;
  state.data.currency = next;
  setCurrency(next);
  save();
  refresh();
}
