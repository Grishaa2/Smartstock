// Sell screen: pick products, review the sale, record it.
import { state, findProduct } from '../store.js';
import { expiryOf } from '../domain.js';
import { $, esc, money } from '../utils.js';
import { t } from '../strings.js';

export function quantityInCart(id) {
  const line = state.cart.find((c) => c.pid === id);
  return line ? line.qty : 0;
}

export function render() {
  $('#view').innerHTML = `<div class="wrap"><h1 class="h1">${esc(t('sell.title'))}</h1><div class="sellgrid">`
    + `<section class="stack"><input class="search" id="sellSearch" type="search" placeholder="${esc(t('inventory.search'))}" aria-label="${esc(t('inventory.search'))}" value="${esc(state.ui.sq)}" style="width:100%">`
    + '<div class="slist" id="sellList"></div></section>'
    + `<aside class="card cart" id="cartCard" aria-label="${esc(t('sell.current'))}"></aside></div></div>`;
  renderList();
  renderCart();
}

export function renderList() {
  const query = state.ui.sq.trim().toLowerCase();
  const products = state.data.products
    .filter((p) => !query || (p.name + ' ' + p.cat).toLowerCase().includes(query))
    .sort((a, b) => a.name.localeCompare(b.name));

  $('#sellList').innerHTML = products.length ? products.map((p) => {
    const available = p.qty - quantityInCart(p.id);
    const expired = expiryOf(p).kind === 'expired';
    const note = expired ? t('sell.expiredNote') : p.qty === 0 ? t('tags.out') : t('sell.inStock', { n: available });
    return `<button class="sellrow" data-act="addcart" data-id="${p.id}"${expired || available <= 0 ? ' disabled' : ''}>`
      + `<span style="display:flex;flex-direction:column;gap:4px;min-width:0"><b>${esc(p.name)}</b><span class="muted num" style="font-size:14px">${esc(note)}</span></span>`
      + `<span class="p num">${money(p.price)}</span></button>`;
  }).join('') : `<p class="empty">${esc(t('sell.noMatch'))}</p>`;
}

function cartLine({ p, qty }) {
  const qtyLabel = esc(t('sell.qtyAria', { name: p.name }));
  return `<div class="line"><div><b>${esc(p.name)}</b><div class="muted num" style="font-size:14px">${esc(t('sell.each', { price: money(p.price) }))}</div></div><b class="num">${money(qty * p.price)}</b>`
    + `<div class="step" role="group" aria-label="${qtyLabel}"><button data-act="dec" data-id="${p.id}" aria-label="${esc(t('sell.fewer'))}">−</button><output class="num">${qty}</output><button data-act="inc" data-id="${p.id}" aria-label="${esc(t('sell.more'))}">+</button></div>`
    + `<button class="link" data-act="rm" data-id="${p.id}" style="justify-self:end">${esc(t('sell.remove'))}</button></div>`;
}

/** Redraw the sale receipt and the floating "Review sale" bar. */
export function renderCart() {
  const lines = state.cart.map((c) => ({ p: findProduct(c.pid), qty: c.qty })).filter((l) => l.p);
  const revenue = lines.reduce((sum, l) => sum + l.qty * l.p.price, 0);
  const cost = lines.reduce((sum, l) => sum + l.qty * l.p.cost, 0);
  const units = lines.reduce((sum, l) => sum + l.qty, 0);
  const disabled = lines.length ? '' : ' disabled';

  const card = $('#cartCard');
  if (card) {
    card.innerHTML = `<h2 class="h2">${esc(t('sell.current'))}</h2>`
      + (lines.length ? lines.map(cartLine).join('') : `<p class="empty">${esc(t('sell.empty'))}</p>`)
      + `<div class="tot"><span>${esc(t('sell.total'))}</span><b class="num">${money(revenue)}</b></div>`
      + `<p class="muted num" style="font-size:14px;margin:8px 0 14px">${esc(t('count.items', { n: units }))} · ${esc(t('sell.estProfit', { money: money(revenue - cost) }))}</p>`
      + `<div style="display:flex;gap:10px"><button class="btn" data-act="record" style="flex:1"${disabled}>${esc(t('sell.record'))}</button><button class="btn ghost" data-act="clearcart"${disabled}>${esc(t('sell.clear'))}</button></div>`
      + (state.data.sales.length ? `<div class="undo-row"><button class="link" data-act="undosale">${esc(t('sell.undo'))}</button></div>` : '');
  }

  const bar = $('#cartBar');
  if (state.ui.view === 'sell' && lines.length) {
    bar.hidden = false;
    bar.innerHTML = `<span class="num">${esc(t('count.items', { n: units }))} · ${money(revenue)}</span><span>${esc(t('sell.review'))}</span>`;
  } else {
    bar.hidden = true;
  }
}
