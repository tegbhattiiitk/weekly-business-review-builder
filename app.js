import { buildReview, toMarkdown } from './lib/wbr.js';

const el = (id) => document.getElementById(id);

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

let state = { review: [] };

function sparkline(values) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const range = max - min || 1;
  return `<div class="sparkline">${values
    .map((v) => `<div class="spark-bar" style="height:${Math.max(((v - min) / range) * 28, 2)}px" title="${v}"></div>`)
    .join('')}</div>`;
}

async function load() {
  const kpis = await fetch('sample-data/kpis.json').then((r) => r.json());
  state.review = buildReview(kpis);
  render();
}

function render() {
  const review = state.review;
  const exceptionCount = review.filter((r) => r.isException).length;

  el('summary').innerHTML = `<h2>Summary</h2><p>${exceptionCount} of ${review.length} KPIs are exceptions this period.</p>`;

  el('kpiList').innerHTML = review
    .map((r) => {
      const trendClass = r.trend === 'improving' ? 'pill-trend-up' : r.trend === 'declining' ? 'pill-trend-down' : '';
      const statusPill = r.onTarget ? `<span class="pill pill-good">on target</span>` : `<span class="pill pill-bad">missed target</span>`;
      let decisionHtml = '';
      if (r.isException) {
        if (r.causeStatus === 'attributed') {
          decisionHtml = `<div class="decision-box">
            <b>Explanation:</b> ${escapeHtml(r.explanation)}<br/>
            <b>Decision requested:</b> ${escapeHtml(r.decisionRequested)}<br/>
            <b>Owner:</b> ${escapeHtml(r.accountableOwner)} · <b>Due:</b> ${escapeHtml(r.dueDate)}
          </div>`;
        } else {
          decisionHtml = `<div class="decision-box pending">
            <b>Explanation:</b> not yet established — flagged for investigation.<br/>
            <b>Decision requested:</b> ${escapeHtml(r.decisionRequested)}
          </div>`;
        }
      }
      return `<div class="kpi-card ${r.isException ? 'exception' : ''}">
        <div class="kpi-head">
          <span class="kpi-name">${escapeHtml(r.name)}</span>
          <span>
            <span class="pill ${trendClass}">${escapeHtml(r.trend)}</span>
            ${statusPill}
          </span>
        </div>
        ${sparkline(r.weeklyValues)}
        <p class="note">Latest ${r.latest} (prev week ${r.previous}) · target ${r.direction === 'higher_is_better' ? '≥' : '≤'} ${r.target}</p>
        ${decisionHtml}
      </div>`;
    })
    .join('');
}

function exportMarkdown() {
  const md = toMarkdown(state.review, { title: 'Weekly Business Review', asOf: new Date().toISOString().slice(0, 10) });
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'weekly-business-review.md';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

el('exportBtn').addEventListener('click', exportMarkdown);
load().catch((err) => {
  el('summary').innerHTML = 'Failed to load: ' + escapeHtml(err.message);
});
