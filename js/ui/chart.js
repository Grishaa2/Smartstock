import { esc } from '../utils.js';

/**
 * Bar chart as HTML columns.
 * bars: [{ label, value, valueLabel, highlight, title }]
 * options: { dense, showValues, ariaLabel }
 */
export function barChart(bars, { dense = false, showValues = false, ariaLabel = '' } = {}) {
  const max = Math.max(1, ...bars.map((b) => b.value));
  const height = dense ? 150 : 140;
  const columns = bars.map((b) => {
    const px = Math.max(3, Math.round((b.value / max) * height));
    return `<div class="bc${b.highlight ? ' hl' : ''}" title="${esc(b.title)}">`
      + (showValues ? `<span class="val num">${esc(b.valueLabel || '')}</span>` : '')
      + `<div class="b" style="height:${px}px"></div><span class="lbl">${esc(b.label)}</span></div>`;
  });
  return `<div class="chart${dense ? ' dense' : ''}" role="img" aria-label="${esc(ariaLabel)}">${columns.join('')}</div>`;
}
