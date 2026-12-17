// Small helpers with no knowledge of the app: DOM, text, money and dates.
import { getLang, monthName, dayShort, dayLong } from './strings.js';

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (value) => String(value).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);

export const pad = (n) => (n < 10 ? '0' + n : '' + n);
export const uid = () => Math.random().toString(36).slice(2, 9);

let currency = 'KHR';

export function setCurrency(next) {
  currency = next === 'USD' ? 'USD' : 'KHR';
}

export const getCurrency = () => currency;

/** '12,000៛' for Riel, '$12.50' for US dollars. */
export function money(n) {
  if (currency === 'KHR') {
    return Math.round(n).toLocaleString('en-US') + '៛';
  }
  const v = Math.round(n * 100) / 100;
  return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Short form for chart labels, e.g. '$12' or '45ពាន់៛'. */
export function moneyShort(n) {
  if (currency === 'KHR') {
    if (Math.abs(n) >= 1000) {
      const k = Math.round(n / 100) / 10;
      return k.toLocaleString('en-US') + (getLang() === 'km' ? 'ពាន់៛' : 'K៛');
    }
    return Math.round(n).toLocaleString('en-US') + '៛';
  }
  return '$' + Math.round(n).toLocaleString('en-US');
}

/** Date to 'YYYY-MM-DD' in local time. */
export function ymd(date) {
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
}

/** 'YYYY-MM-DD' to a local Date at midnight. */
export function parseYmd(text) {
  const [y, m, d] = text.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Midnight at the start of today. */
export function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

/** 'YYYY-MM-DD' as "17 Dec 2026" in the current language. */
export function fmtDate(text) {
  const d = parseYmd(text);
  return d.getDate() + ' ' + monthName(d.getMonth()) + ' ' + d.getFullYear();
}

/** Date as "17 Dec" in the current language. */
export function fmtDayMonth(date) {
  return date.getDate() + ' ' + monthName(date.getMonth());
}

/** Date as "Wednesday 17 Dec" / "ថ្ងៃពុធ 17 ធ្នូ" in the current language. */
export function fmtLongDate(date) {
  return dayLong(date.getDay()) + ' ' + date.getDate() + ' ' + monthName(date.getMonth());
}

export const weekdayShort = (date) => dayShort(date.getDay());
