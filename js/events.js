// One set of delegated listeners for the whole page. Buttons declare what
// they do with data-go, data-act and data-filter-set attributes.
import { state, save } from './store.js';
import { $, $$, ymd } from './utils.js';
import { go, refresh } from './router.js';
import { closeDialog, openProduct, openRestock, openSettings, updatePriceHint } from './ui/dialogs.js';
import * as actions from './actions.js';
import * as inventory from './views/inventory.js';
import * as sell from './views/sell.js';
import * as reports from './views/reports.js';

const ACTIONS = {
  add: () => openProduct(),
  edit: (id) => openProduct(id),
  restock: (id) => openRestock(id),
  addcart: (id) => actions.addToCart(id),
  inc: (id) => actions.addToCart(id),
  dec: (id) => actions.decreaseInCart(id),
  rm: (id) => actions.removeFromCart(id),
  clearcart: () => actions.clearCart(),
  record: () => actions.recordSale(),
  undosale: () => actions.undoLastSale(),
  startfresh: () => actions.startFresh(),
  opensettings: () => openSettings(),
  gocart: () => {
    const card = $('#cartCard');
    if (card) card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  },
};

function onClick(event) {
  const nav = event.target.closest('[data-go]');
  if (nav) {
    if (nav.dataset.filter) state.ui.filter = nav.dataset.filter;
    if (nav.dataset.today) {
      const today = ymd(new Date());
      state.ui.day = today;
      state.ui.month = today.slice(0, 7);
    }
    go(nav.dataset.go);
    return;
  }
  const filter = event.target.closest('[data-filter-set]');
  if (filter) {
    state.ui.filter = filter.dataset.filterSet;
    inventory.renderList();
    return;
  }
  const close = event.target.closest('[data-close]');
  if (close) {
    closeDialog(close.closest('dialog'));
    return;
  }
  const button = event.target.closest('[data-act]');
  if (button && ACTIONS[button.dataset.act]) ACTIONS[button.dataset.act](button.dataset.id);
}

function onInput(event) {
  const { id, value } = event.target;
  if (id === 'invSearch') { state.ui.q = value; inventory.renderList(); }
  else if (id === 'sellSearch') { state.ui.sq = value; sell.renderList(); }
  else if (id === 'pf-cost' || id === 'pf-price') updatePriceHint();
}

function onChange(event) {
  const target = event.target;
  const { id, value } = target;
  if (id === 'invSort') { state.ui.sort = value; inventory.renderList(); }
  else if (id === 'rp-day') {
    if (value) { state.ui.day = value; reports.render(); }
    else target.value = state.ui.day;
  } else if (id === 'rp-month') {
    if (value) { state.ui.month = value; reports.render(); }
    else target.value = state.ui.month;
  } else if (id === 'st-exp') { state.data.expiryDays = Number(value); save(); refresh(); }
}

export function initEvents() {
  document.addEventListener('click', onClick);
  document.addEventListener('input', onInput);
  document.addEventListener('change', onChange);
  $('#openSettings').addEventListener('click', openSettings);
  const langBtn = $('#langBtn');
  if (langBtn) langBtn.addEventListener('click', () => actions.setLanguage(state.data.lang === 'km' ? 'en' : 'km'));
  // Tapping the dark backdrop closes a dialog.
  $$('dialog').forEach((dialog) => {
    dialog.addEventListener('click', (e) => { if (e.target === dialog) closeDialog(dialog); });
  });
}
