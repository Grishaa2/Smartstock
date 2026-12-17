// Home screen: today at a glance, what needs attention, a week of sales.
import { state } from '../store.js';
import { isLow, expiryOf, isExpiringOrExpired, tagsFor, attentionScore, totals, salesOn, salesInMonth, topSellers } from '../domain.js';
import { barChart } from '../ui/chart.js';
import { $, esc, money, moneyShort, ymd, startOfToday, fmtLongDate, weekdayShort } from '../utils.js';
import { t } from '../strings.js';

const MAX_ATTENTION_ROWS = 7;
const BACKUP_REMIND_DAYS = 7;

function lastSevenDays() {
  const days = [];
  for (let back = 6; back >= 0; back--) {
    const d = startOfToday();
    d.setDate(d.getDate() - back);
    const total = totals(salesOn(ymd(d)));
    days.push({
      label: back === 0 ? t('dash.today') : weekdayShort(d),
      value: total.rev,
      valueLabel: moneyShort(total.rev),
      highlight: back === 0,
      title: fmtLongDate(d) + ': ' + money(total.rev),
    });
  }
  return days;
}

function tiles(today) {
  const { products, expiryDays } = state.data;
  const lowCount = products.filter(isLow).length;
  const expiringCount = products.filter(isExpiringOrExpired).length;
  const expiredCount = products.filter((p) => expiryOf(p).kind === 'expired').length;
  const margin = today.rev ? t('dash.margin', { pct: Math.round((today.profit / today.rev) * 100) + '%' }) : t('dash.noSales');
  const expirySub = expiredCount
    ? t('dash.expiredSub', { n: expiredCount })
    : expiringCount
      ? t('dash.expiryWithin', { n: expiryDays })
      : t('dash.expiryNone');
  return '<div class="tiles">'
    + `<button class="tile" data-go="reports" data-today><span class="eyebrow">${esc(t('dash.soldToday'))}</span><span class="v num">${money(today.rev)}</span><span class="s">${esc(t('count.sales', { n: today.count }))} · ${esc(t('count.items', { n: today.units }))}</span></button>`
    + `<button class="tile" data-go="reports" data-today><span class="eyebrow">${esc(t('dash.profitToday'))}</span><span class="v num">${money(today.profit)}</span><span class="s">${esc(margin)}</span></button>`
    + `<button class="tile${lowCount ? ' alert' : ''}" data-go="inventory" data-filter="low"><span class="eyebrow">${esc(t('dash.lowStock'))}</span><span class="v num">${lowCount}</span><span class="s">${esc(lowCount ? t('dash.lowStockSub') : t('dash.allStocked'))}</span></button>`
    + `<button class="tile${expiringCount ? ' alert' + (expiredCount ? ' bad' : '') : ''}" data-go="inventory" data-filter="exp"><span class="eyebrow">${esc(t('dash.expiring'))}</span><span class="v num">${expiringCount}</span><span class="s">${esc(expirySub)}</span></button>`
    + '</div>';
}

function attentionCard() {
  const needs = state.data.products.filter((p) => attentionScore(p) < 10).sort((a, b) => attentionScore(a) - attentionScore(b));
  let html = `<section class="card"><h2 class="h2">${esc(t('dash.attention'))}</h2>`;
  if (!needs.length) {
    return html + `<p class="empty">${esc(t('dash.attentionNone'))}</p></section>`;
  }
  html += '<div class="list">' + needs.slice(0, MAX_ATTENTION_ROWS).map((p) =>
    `<div class="row"><div class="grow"><b>${esc(p.name)}</b><div class="tags">${tagsFor(p)}</div><small class="num">${esc(t('dash.left', { n: p.qty, min: p.min }))}</small></div>`
    + `<button class="btn sm ghost" data-act="restock" data-id="${p.id}">${esc(t('inventory.restock'))}</button></div>`).join('') + '</div>';
  if (needs.length > MAX_ATTENTION_ROWS) html += `<button class="link" data-go="inventory">${esc(t('dash.seeAll', { n: needs.length }))}</button>`;
  return html + '</section>';
}

function weekCard() {
  const days = lastSevenDays();
  const weekTotal = days.reduce((sum, d) => sum + d.value, 0);
  return `<section class="card"><h2 class="h2">${esc(t('dash.week'))}</h2>`
    + barChart(days, { showValues: true, ariaLabel: t('dash.weekAria', { money: money(weekTotal) }) })
    + `<p class="muted num" style="margin-top:10px;font-size:14px">${esc(t('dash.weekTotal', { money: money(weekTotal) }))}</p></section>`;
}

function topSellersCard() {
  const top = topSellers(salesInMonth(ymd(new Date()).slice(0, 7)), 5);
  const max = top.length ? top[0].units : 1;
  const body = top.length
    ? top.map((row, i) => `<div class="rank"><span class="n">${i + 1}</span><b>${esc(row.name)}</b><span class="num muted">${esc(t('dash.sold', { n: row.units }))}</span><div class="bar"><i style="width:${Math.round((row.units / max) * 100)}%"></i></div></div>`).join('')
    : `<p class="empty">${esc(t('dash.topEmpty'))}</p>`;
  return `<section class="card"><h2 class="h2">${esc(t('dash.topSellers'))}</h2>${body}</section>`;
}

function backupReminder() {
  const { sample, products, sales, lastBackup } = state.data;
  if (sample || (!products.length && !sales.length)) return '';
  const when = lastBackup ? new Date(lastBackup).getTime() : NaN;
  const days = Number.isNaN(when) ? null : Math.floor((Date.now() - when) / 864e5);
  if (days !== null && days < BACKUP_REMIND_DAYS) return '';
  const text = days !== null ? t('backup.remindOld', { n: days }) : t('backup.remindNever');
  return '<div class="banner subtle"><span><b>' + esc(t('backup.remindTitle')) + '</b> ' + esc(text) + '</span>'
    + `<button class="btn" data-act="opensettings">${esc(t('backup.backupNow'))}</button></div>`;
}

export function render() {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? t('dash.greeting.morning') : hour < 18 ? t('dash.greeting.afternoon') : t('dash.greeting.evening');
  const today = totals(salesOn(ymd(now)));

  let html = '<div class="wrap">';
  if (state.data.sample) {
    html += `<div class="banner"><span><b>${esc(t('dash.sampleTitle'))}</b> ${esc(t('dash.sampleText'))}</span><button class="btn" data-act="startfresh">${esc(t('dash.startOwn'))}</button></div>`;
  } else {
    html += backupReminder();
  }
  html += `<div><h1 class="h1">${esc(greeting)}</h1><p class="muted" style="margin-top:6px">${esc(fmtLongDate(now))}</p></div>`;
  html += tiles(today);
  html += '<div class="grid2">' + attentionCard() + '<div class="stack">' + weekCard() + topSellersCard() + '</div></div></div>';
  $('#view').innerHTML = html;
}
