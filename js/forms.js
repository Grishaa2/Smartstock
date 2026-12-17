// Submit, confirm and backup handlers for the dialogs.
import { state, save, replaceData, emptyData } from './store.js';
import { DEFAULT_SHOP_NAME, DEFAULT_LANG, DEFAULT_CURRENCY } from './config.js';
import { $, uid, ymd, getCurrency, setCurrency } from './utils.js';
import { t, setLang } from './strings.js';
import { applyStatic, syncLangButton } from './ui/text.js';
import { toast } from './ui/toast.js';
import { closeDialog, dialogState, openSettings } from './ui/dialogs.js';
import { refresh } from './router.js';
import { loadSample, setLanguage, setCurrencySetting } from './actions.js';

/** Read a number field, never negative. */
function numberField(selector, whole = false) {
  let v = parseFloat($(selector).value);
  if (!(v >= 0)) v = 0;
  return whole ? Math.round(v) : Math.round(v * 100) / 100;
}

function moneyField(selector) {
  return numberField(selector, getCurrency() === 'KHR');
}

function saveProduct(event) {
  event.preventDefault();
  const name = $('#pf-name').value.trim();
  if (!name) {
    toast(t('toast.nameRequired'));
    $('#pf-name').focus();
    return;
  }
  const fields = {
    name,
    cat: $('#pf-cat').value.trim(),
    qty: numberField('#pf-qty', true),
    min: numberField('#pf-min', true),
    cost: moneyField('#pf-cost'),
    price: moneyField('#pf-price'),
    expiry: $('#pf-exp').value,
  };
  if (dialogState.editing) {
    Object.assign(dialogState.editing, fields);
    toast(t('toast.productUpdated', { name }));
  } else {
    state.data.products.push({ id: uid(), ...fields });
    toast(t('toast.productAdded', { name }));
  }
  save();
  closeDialog($('#productDlg'));
  refresh();
}

/** Two-step button: first tap arms it, second tap confirms. */
function confirmTwice(button, armedLabel, action) {
  if (!button.dataset.armed) {
    button.dataset.armed = '1';
    button.textContent = armedLabel;
    return;
  }
  action();
}

function deleteProduct(event) {
  confirmTwice(event.currentTarget, t('form.armDelete'), () => {
    const id = dialogState.editing && dialogState.editing.id;
    state.data.products = state.data.products.filter((p) => p.id !== id);
    state.cart = state.cart.filter((c) => c.pid !== id);
    save();
    closeDialog($('#productDlg'));
    refresh();
    toast(t('toast.productDeleted'));
  });
}

function saveRestock(event) {
  event.preventDefault();
  const qty = Math.round(parseFloat($('#rs-qty').value));
  if (!(qty > 0)) {
    toast(t('toast.restockQty'));
    return;
  }
  const p = dialogState.restocking;
  p.qty += qty;
  const newExpiry = $('#rs-exp').value;
  if (newExpiry) p.expiry = newExpiry;
  save();
  closeDialog($('#restockDlg'));
  refresh();
  toast(t('toast.restocked', { qty, name: p.name, n: p.qty }));
}

function clearAllData(event) {
  confirmTwice(event.currentTarget, t('settings.clearArm'), () => {
    replaceData(emptyData(state.data.shop));
    closeDialog($('#settingsDlg'));
    refresh();
    toast(t('toast.allCleared'));
  });
}

export function initForms() {
  $('#productForm').addEventListener('submit', saveProduct);
  $('#pf-del').addEventListener('click', deleteProduct);
  $('#restockForm').addEventListener('submit', saveRestock);

  $('#st-shop').addEventListener('input', (e) => {
    state.data.shop = e.target.value.trim() || DEFAULT_SHOP_NAME;
    save();
    $('#shopName').textContent = state.data.shop;
  });
  $('#st-lang').addEventListener('change', (e) => {
    setLanguage(e.target.value);
    openSettings();
  });
  $('#st-cur').addEventListener('change', (e) => {
    setCurrencySetting(e.target.value);
    openSettings();
  });
  $('#st-sample').addEventListener('click', () => {
    closeDialog($('#settingsDlg'));
    loadSample();
  });
  $('#st-clear').addEventListener('click', clearAllData);
  $('#st-export').addEventListener('click', exportBackup);
  $('#st-import').addEventListener('click', () => $('#st-file').click());
  $('#st-file').addEventListener('change', importBackup);
}

function exportBackup() {
  state.data.lastBackup = new Date().toISOString();
  save();
  const blob = new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `smartstock-backup-${ymd(new Date())}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  openSettings();
  toast(t('backup.downloaded'));
}

async function importBackup(event) {
  const input = event.target;
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!data || !Array.isArray(data.products) || !Array.isArray(data.sales)) throw new Error('Invalid backup');
    const productsOk = data.products.every((p) => p && typeof p.id === 'string' && typeof p.name === 'string');
    const salesOk = data.sales.every((s) => s && typeof s.id === 'string' && Array.isArray(s.items));
    if (!productsOk || !salesOk) throw new Error('Invalid backup');
    const legacy = data.lang === undefined && data.currency === undefined;
    if (typeof data.expiryDays !== 'number') data.expiryDays = state.data.expiryDays;
    if (typeof data.shop !== 'string' || !data.shop.trim()) data.shop = state.data.shop || DEFAULT_SHOP_NAME;
    if (data.lang !== 'en' && data.lang !== 'km') data.lang = DEFAULT_LANG;
    if (data.currency !== 'USD' && data.currency !== 'KHR') data.currency = legacy ? 'USD' : DEFAULT_CURRENCY;
    if (typeof data.lastBackup !== 'string') data.lastBackup = null;
    data.sample = !!data.sample;
    replaceData(data);
    setLang(data.lang);
    setCurrency(data.currency);
    document.documentElement.lang = data.lang;
    applyStatic();
    syncLangButton();
    closeDialog($('#settingsDlg'));
    refresh();
    toast(t('backup.restored', { p: data.products.length, s: data.sales.length }));
  } catch (e) {
    toast(t('backup.invalid'));
  }
}
