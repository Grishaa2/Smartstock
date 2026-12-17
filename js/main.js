// Entry point: load data, wire up events, show the first screen.
import { state, init, findProduct } from './store.js';
import { setLang } from './strings.js';
import { setCurrency } from './utils.js';
import { applyStatic, syncLangButton } from './ui/text.js';
import { startRouter } from './router.js';
import { initEvents } from './events.js';
import { initForms } from './forms.js';

function start(saved) {
  init();
  setLang(state.data.lang);
  setCurrency(state.data.currency);
  document.documentElement.lang = state.data.lang;
  applyStatic();
  syncLangButton();
  // Keep an unfinished sale across live reloads in the preview.
  if (saved && Array.isArray(saved.cart)) {
    state.cart = saved.cart.filter((c) => findProduct(c.pid) && c.qty > 0);
  }
  initEvents();
  initForms();
  startRouter();
}

const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => ({ cart: state.cart }));
if (hot && hot.ready) hot.ready(start);
else start((hot && hot.data) || {});

// Offline app shell (only works over http/https, not file://).
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
