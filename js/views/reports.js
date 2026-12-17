// Reports screen: daily and monthly summaries, top sellers, recent sales.
import { state } from '../store.js';
import { totals, salesOn, salesInMonth, topSellers } from '../domain.js';
import { barChart } from '../ui/chart.js';
import { $, esc, money, pad, ymd, fmtDate, fmtDayMonth } from '../utils.js';
import { t } from '../strings.js';

function summary(total) {
  return '<div class="stats">'
    + `<div class="stat main"><span>${esc(t('reports.gross'))}</span><b class="num">${money(total.profit)}</b></div>`
    + `<div class="stat"><span>${esc(t('reports.revenue'))}</span><b class="num">${money(total.rev)}</b></div>`
    + `<div class="stat"><span>${esc(t('reports.cost'))}</span><b class="num">${money(total.cost)}</b></div>`
    + `<div class="stat"><span>${esc(t('count.sales', { n: total.count }))}</span><b class="num">${esc(t('count.items', { n: total.units }))}</b></div></div>`;
}

function cardHeader(title, inputHtml) {
  return `<div style="display:flex;justify-content:space-between;align-items:end;gap:12px;flex-wrap:wrap;margin-bottom:14px"><h2 class="h2">${esc(title)}</h2>${inputHtml}</div>`;
}

function dailyCard() {
  const { day } = state.ui;
  const total = totals(salesOn(day));
  return '<section class="card">'
    + cardHeader(t('reports.daily'), `<div class="field" style="min-width:170px"><label for="rp-day">${esc(t('reports.day'))}</label><input id="rp-day" type="date" value="${day}"></div>`)
    + (total.count ? summary(total) : `<p class="empty">${esc(t('reports.noDay'))}</p>`) + '</section>';
}

function monthBars(month) {
  const [year, mon] = month.split('-').map(Number);
  const daysInMonth = new Date(year, mon, 0).getDate();
  const todayText = ymd(new Date());
  const bars = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const date = `${month}-${pad(d)}`;
    const total = totals(salesOn(date));
    bars.push({
      label: d === 1 || d % 5 === 0 || d === daysInMonth ? '' + d : '',
      value: total.rev,
      highlight: date === todayText,
      title: fmtDate(date) + ': ' + money(total.rev),
    });
  }
  return bars;
}

function monthlyCard() {
  const { month } = state.ui;
  const total = totals(salesInMonth(month));
  const body = total.count
    ? summary(total) + '<div style="margin-top:14px">' + barChart(monthBars(month), { dense: true, ariaLabel: t('reports.monthBarsAria') }) + '</div>'
    : `<p class="empty">${esc(t('reports.noMonth'))}</p>`;
  return '<section class="card">'
    + cardHeader(t('reports.monthly'), `<div class="field" style="min-width:170px"><label for="rp-month">${esc(t('reports.month'))}</label><input id="rp-month" type="month" value="${month}"></div>`)
    + body + '</section>';
}

function topSellersCard() {
  const top = topSellers(salesInMonth(state.ui.month), 6);
  const max = top.length ? top[0].units : 1;
  const body = top.length ? top.map((row, i) =>
    `<div class="rank"><span class="n">${i + 1}</span><span><b>${esc(row.name)}</b><br><small class="muted num">${esc(t('reports.topSalesProfit', { rev: money(row.rev), profit: money(row.profit) }))}</small></span>`
    + `<span class="num muted">${esc(t('dash.sold', { n: row.units }))}</span><div class="bar"><i style="width:${Math.round((row.units / max) * 100)}%"></i></div></div>`).join('')
    : `<p class="empty">${esc(t('reports.noSalesMonth'))}</p>`;
  return `<section class="card"><h2 class="h2">${esc(t('reports.top'))}</h2>${body}</section>`;
}

function recentSalesCard() {
  const recent = state.data.sales.slice(-12).reverse();
  const body = recent.length ? recent.map((sale) => {
    const total = totals([sale]);
    const when = new Date(sale.t);
    const stamp = fmtDayMonth(when) + ', ' + pad(when.getHours()) + ':' + pad(when.getMinutes());
    return `<details class="tx"><summary><span><b class="num">${money(total.rev)}</b> <span class="muted" style="font-size:14px">· ${esc(t('count.items', { n: total.units }))}</span></span><span class="muted num" style="font-size:14px">${esc(stamp)}</span></summary>`
      + '<ul>' + sale.items.map((i) => `<li><span>${i.qty} × ${esc(i.name)}</span><span class="num">${money(i.qty * i.price)}</span></li>`).join('') + '</ul></details>';
  }).join('') : `<p class="empty">${esc(t('reports.noSales'))}</p>`;
  return `<section class="card"><h2 class="h2">${esc(t('reports.recent'))}</h2>${body}</section>`;
}

export function render() {
  $('#view').innerHTML = `<div class="wrap"><h1 class="h1">${esc(t('reports.title'))}</h1>`
    + dailyCard()
    + '<div class="grid2">' + monthlyCard() + '<div class="stack">' + topSellersCard() + recentSalesCard() + '</div></div>'
    + `<p class="muted" style="font-size:13px">${esc(t('reports.footnote'))}</p></div>`;
}
