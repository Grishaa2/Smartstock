// Business rules: stock and expiry status, attention ranking, sales totals.
import { state } from './store.js';
import { parseYmd, startOfToday, fmtDate, ymd, esc } from './utils.js';
import { t } from './strings.js';

export const isLow = (p) => p.qty <= p.min;

/** Expiry status: kind is 'none' | 'ok' | 'soon' | 'expired'. */
export function expiryOf(p) {
  if (!p.expiry) return { kind: 'none' };
  const days = Math.round((parseYmd(p.expiry) - startOfToday()) / 864e5);
  if (days < 0) {
    return { kind: 'expired', days, text: days === -1 ? t('exp.yesterday') : t('exp.daysAgo', { n: -days }) };
  }
  if (days <= state.data.expiryDays) {
    const text = days === 0 ? t('exp.today') : days === 1 ? t('exp.tomorrow') : t('exp.inDays', { n: days });
    return { kind: 'soon', days, text };
  }
  return { kind: 'ok', days, text: t('exp.on', { date: fmtDate(p.expiry) }) };
}

export const isExpiringOrExpired = (p) => {
  const kind = expiryOf(p).kind;
  return kind === 'soon' || kind === 'expired';
};

/** HTML for the shelf tags that describe a product's problems. */
export function tagsFor(p) {
  const tags = [];
  const e = expiryOf(p);
  if (p.qty === 0) tags.push(`<span class="tag bad">${esc(t('tags.out'))}</span>`);
  else if (isLow(p)) tags.push(`<span class="tag warn">${esc(t('tags.low'))}</span>`);
  if (e.kind === 'expired') tags.push(`<span class="tag bad">${esc(e.text)}</span>`);
  else if (e.kind === 'soon') tags.push(`<span class="tag warn">${esc(e.text)}</span>`);
  return tags.join('');
}

/** Lower means more urgent. 10 means nothing needs doing. */
export function attentionScore(p) {
  const e = expiryOf(p);
  if (e.kind === 'expired') return e.days / 1000;
  if (e.kind === 'soon') return 1 + e.days / 100;
  if (p.qty === 0) return 2;
  if (isLow(p)) return 3 + p.qty / Math.max(1, p.min);
  return 10;
}

/** Revenue, cost, profit, units and sale count for a list of sales. */
export function totals(sales) {
  const sum = { rev: 0, cost: 0, units: 0, count: sales.length, profit: 0 };
  for (const sale of sales) {
    for (const i of sale.items) {
      sum.rev += i.qty * i.price;
      sum.cost += i.qty * i.cost;
      sum.units += i.qty;
    }
  }
  sum.profit = sum.rev - sum.cost;
  return sum;
}

export const salesOn = (day) => state.data.sales.filter((s) => ymd(new Date(s.t)) === day);
export const salesInMonth = (month) => state.data.sales.filter((s) => ymd(new Date(s.t)).slice(0, 7) === month);

/** Best sellers by units, grouped by product name. */
export function topSellers(sales, limit) {
  const byName = {};
  for (const sale of sales) {
    for (const i of sale.items) {
      const o = byName[i.name] || (byName[i.name] = { name: i.name, units: 0, rev: 0, profit: 0 });
      o.units += i.qty;
      o.rev += i.qty * i.price;
      o.profit += i.qty * (i.price - i.cost);
    }
  }
  return Object.values(byName).sort((a, b) => b.units - a.units).slice(0, limit);
}
