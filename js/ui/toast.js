import { $ } from '../utils.js';

/** Show a short message at the bottom of the screen. */
export function toast(message) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = message;
  $('#toast').appendChild(el);
  setTimeout(() => el.remove(), 3600);
}
