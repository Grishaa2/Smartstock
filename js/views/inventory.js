// Stock screen: search, filter, sort and manage products.
import { state } from '../store.js';
import { isLow, expiryOf, isExpiringOrExpired, tagsFor, attentionScore } from '../domain.js';
import { $, esc, money, fmtDate } from '../utils.js';
import { t } from '../strings.js';

const FILTERS = [['all', 'filter.all'], ['low', 'filter.low'], ['exp', 'filter.exp'], ['expired', 'filter.expired']];

const FILTER_TESTS = {
  all: () => true,
  low: isLow,
  exp: isExpiringOrExpired,
  expired: (p) => expiryOf(p).kind === 'expired',
};

const SORTERS = {
  name: (a, b) => a.name.localeCompare(b.name),
  stock: (a, b) => a.qty / Math.max(1, a.min) - b.qty / Math.max(1, b.min),
  expiry: (a, b) => {
    const x = a.expiry || '9999';
    const y = b.expiry || '9999';
    return x < y ? -1 : x > y ? 1 : a.name.localeCompare(b.name);
  },
  attention: (a, b) => attentionScore(a) - attentionScore(b) || a.name.localeCompare(b.name),
};

export function render() {
  const { ui } = state;
  $('#view').innerHTML = '<div class="wrap">'
    + `<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><h1 class="h1">${esc(t('inventory.title'))}</h1><button class="btn" data-act="add">${esc(t('inventory.add'))}</button></div>`
    + `<div class="toolbar"><input class="search" id="invSearch" type="search" placeholder="${esc(t('inventory.search'))}" aria-label="${esc(t('inventory.search'))}" value="${esc(ui.q)}">`
    + `<select class="sel" id="invSort" aria-label="${esc(t('inventory.sortAria'))}"><option value="attention">${esc(t('inventory.sortAttention'))}</option><option value="name">${esc(t('inventory.sortName'))}</option><option value="stock">${esc(t('inventory.sortStock'))}</option><option value="expiry">${esc(t('inventory.sortExpiry'))}</option></select></div>`
    + `<div class="chips" id="invChips" role="group" aria-label="${esc(t('inventory.filtersAria'))}"></div><div class="pgrid" id="invList"></div></div>`;
  $('#invSort').value = ui.sort;
  renderList();
}

function productCard(p) {
  return `<article class="pcard"><div class="phead"><div><h3>${esc(p.name)}</h3><p class="muted" style="font-size:14px">${esc(p.cat || t('inventory.uncategorised'))}</p></div>`
    + `<div class="qty"><b class="num">${p.qty}</b><span>${esc(t('inventory.inStock'))}</span></div></div>`
    + `<div class="tags">${tagsFor(p) || `<span class="tag">${esc(t('inventory.good'))}</span>`}</div>`
    + `<dl class="meta"><div><dt>${esc(t('inventory.min'))}</dt><dd class="num">${p.min}</dd></div><div><dt>${esc(t('inventory.cost'))}</dt><dd class="num">${money(p.cost)}</dd></div>`
    + `<div><dt>${esc(t('inventory.price'))}</dt><dd class="num">${money(p.price)}</dd></div><div><dt>${esc(t('inventory.expiry'))}</dt><dd>${p.expiry ? fmtDate(p.expiry) : esc(t('inventory.none'))}</dd></div></dl>`
    + `<div class="actions"><button class="btn sm" data-act="restock" data-id="${p.id}">${esc(t('inventory.restock'))}</button><button class="btn sm ghost" data-act="edit" data-id="${p.id}">${esc(t('inventory.edit'))}</button></div></article>`;
}

/** Redraw the chips and product list without touching the search box. */
export function renderList() {
  const { ui, data } = state;
  const all = data.products;

  $('#invChips').innerHTML = FILTERS.map(([key, labelKey]) => {
    const count = all.filter(FILTER_TESTS[key]).length;
    return `<button class="chip" data-filter-set="${key}" aria-pressed="${ui.filter === key}">${esc(t(labelKey))} · ${count}</button>`;
  }).join('');

  const query = ui.q.trim().toLowerCase();
  const shown = all
    .filter((p) => !query || (p.name + ' ' + p.cat).toLowerCase().includes(query))
    .filter(FILTER_TESTS[ui.filter] || FILTER_TESTS.all)
    .sort(SORTERS[ui.sort] || SORTERS.attention);

  $('#invList').innerHTML = shown.length
    ? shown.map(productCard).join('')
    : `<p class="empty" style="grid-column:1/-1">${esc(all.length ? t('inventory.noMatch') : t('inventory.noProducts'))}</p>`;
}
