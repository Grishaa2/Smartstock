// Applies translated text to the static markup in index.html.
import { t, getLang } from '../strings.js';

export function applyStatic(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
}

export function syncLangButton() {
  const btn = document.querySelector('#langBtn');
  if (!btn) return;
  btn.textContent = getLang() === 'km' ? 'EN' : 'ខ្មែរ';
  btn.setAttribute('aria-label', getLang() === 'km' ? 'Switch to English' : 'ប្តូរទៅភាសាខ្មែរ');
}
