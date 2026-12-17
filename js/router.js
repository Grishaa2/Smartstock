// Switches between screens and keeps the address bar (#name) in step.
import { state } from './store.js';
import { VIEWS } from './config.js';
import { $, $$ } from './utils.js';
import { t } from './strings.js';
import * as dashboard from './views/dashboard.js';
import * as inventory from './views/inventory.js';
import * as sell from './views/sell.js';
import * as reports from './views/reports.js';

const screens = { dashboard, inventory, sell, reports };

export function show(view, keepScroll = false) {
  if (!VIEWS.includes(view)) view = 'dashboard';
  state.ui.view = view;
  $$('.tab').forEach((tab) => {
    if (tab.dataset.go === view) tab.setAttribute('aria-current', 'page');
    else tab.removeAttribute('aria-current');
  });
  screens[view].render();
  if (view !== 'sell') $('#cartBar').hidden = true;
  if (!keepScroll) window.scrollTo(0, 0);
}

/** Navigate to a screen. */
export function go(view) {
  if (location.hash === '#' + view) show(view);
  else location.hash = '#' + view;
}

/** Redraw the current screen after data changed. */
export function refresh() {
  $('#shopName').textContent = state.data.shop || t('shop.default');
  show(state.ui.view, true);
}

export function startRouter() {
  window.addEventListener('hashchange', () => show(location.hash.slice(1)));
  $('#shopName').textContent = state.data.shop || t('shop.default');
  show(location.hash.slice(1) || 'dashboard', true);
}
