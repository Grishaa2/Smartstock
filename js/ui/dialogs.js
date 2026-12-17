// Opening, closing and filling the three dialogs (product, restock, settings).
// Saving is handled in forms.js.
import { state, findProduct } from '../store.js';
import { $, esc, getCurrency, fmtDate, ymd } from '../utils.js';
import { t } from '../strings.js';

/** Which product the open dialog is working on. */
export const dialogState = { editing: null, restocking: null };

export function openDialog(dialog) {
  if (dialog.showModal) {
    try { dialog.showModal(); return; } catch (e) { /* fall back below */ }
  }
  dialog.setAttribute('open', '');
}

export function closeDialog(dialog) {
  if (dialog.close) dialog.close();
  else dialog.removeAttribute('open');
}

/** Warn when the selling price is lower than the purchase cost. */
export function updatePriceHint() {
  const cost = parseFloat($('#pf-cost').value);
  const price = parseFloat($('#pf-price').value);
  const hint = $('#pf-hint');
  if (cost > 0 && price < cost) {
    hint.hidden = false;
    hint.textContent = t('form.priceBelowCost');
  } else {
    hint.hidden = true;
  }
}

export function openProduct(id) {
  const existing = id ? findProduct(id) : null;
  dialogState.editing = existing;
  const p = existing || { name: '', cat: '', qty: 0, min: 5, cost: 0, price: 0, expiry: '' };

  $('#pdTitle').textContent = t(existing ? 'form.editTitle' : 'form.addTitle');
  $('#pf-name').value = p.name;
  $('#pf-cat').value = p.cat || '';
  $('#pf-qty').value = p.qty;
  $('#pf-min').value = p.min;
  $('#pf-cost').value = p.cost;
  $('#pf-price').value = p.price;
  $('#pf-exp').value = p.expiry || '';

  const khr = getCurrency() === 'KHR';
  for (const selector of ['#pf-cost', '#pf-price']) {
    $(selector).step = khr ? '100' : '0.01';
    $(selector).setAttribute('inputmode', khr ? 'numeric' : 'decimal');
  }
  $('#pf-more').open = !!existing;

  const categories = new Set(state.data.products.map((x) => x.cat).filter(Boolean));
  $('#cats').innerHTML = Array.from(categories).map((c) => `<option value="${esc(c)}">`).join('');

  const del = $('#pf-del');
  del.hidden = !existing;
  del.textContent = t('form.delete');
  del.dataset.armed = '';

  updatePriceHint();
  openDialog($('#productDlg'));
  if (!existing) setTimeout(() => $('#pf-name').focus(), 50);
}

export function openRestock(id) {
  const p = findProduct(id);
  dialogState.restocking = p;
  if (!p) return;
  $('#rsTitle').textContent = t('restock.title', { name: p.name });
  $('#rsInfo').textContent = t('restock.info', { n: p.qty });
  $('#rs-qty').value = Math.max(1, p.min * 2 - p.qty) || 12;
  $('#rs-exp').value = '';
  openDialog($('#restockDlg'));
  setTimeout(() => $('#rs-qty').select(), 50);
}

export function openSettings() {
  $('#st-shop').value = state.data.shop || '';
  $('#st-lang').value = state.data.lang;
  $('#st-cur').value = state.data.currency;

  const exp = $('#st-exp');
  const current = String(state.data.expiryDays);
  if (!Array.from(exp.options).some((o) => o.value === current)) {
    const opt = document.createElement('option');
    opt.value = current;
    exp.appendChild(opt);
  }
  Array.from(exp.options).forEach((o) => { o.textContent = t('settings.expDays', { n: o.value }); });
  exp.value = current;

  const info = $('#st-backup-info');
  info.textContent = state.data.lastBackup
    ? t('backup.last', { date: fmtDate(ymd(new Date(state.data.lastBackup))) })
    : t('backup.never');

  const clear = $('#st-clear');
  clear.textContent = t('settings.clear');
  clear.dataset.armed = '';
  openDialog($('#settingsDlg'));
}
