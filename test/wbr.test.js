import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildReview, toMarkdown } from '../lib/wbr.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

function loadKpis() {
  return JSON.parse(readFileSync(path.join(root, 'sample-data', 'kpis.json'), 'utf8'));
}

function find(review, name) {
  return review.find((r) => r.name === name);
}

test('acceptance check: a KPI can improve week over week and still miss target - both facts are shown', () => {
  const review = buildReview(loadKpis());
  const delivery = find(review, 'On-Time Delivery %');
  assert.equal(delivery.trend, 'improving');
  assert.equal(delivery.onTarget, false);
  assert.equal(delivery.isException, true);
});

test('acceptance check: an explanation is attributed to the supplied note, not invented', () => {
  const review = buildReview(loadKpis());
  const delivery = find(review, 'On-Time Delivery %');
  assert.equal(delivery.causeStatus, 'attributed');
  assert.match(delivery.explanation, /Region West/);
  assert.equal(delivery.accountableOwner, 'Logistics Lead');
  assert.equal(delivery.dueDate, '2026-02-15');
});

test('acceptance check: a missing cause is marked for investigation, not fabricated', () => {
  const review = buildReview(loadKpis());
  const churn = find(review, 'Customer Churn %');
  assert.equal(churn.isException, true); // 3.5 still above the <=3 target
  assert.equal(churn.causeStatus, 'investigation_needed');
  assert.equal(churn.explanation, null);
  assert.equal(churn.accountableOwner, null);
  assert.match(churn.decisionRequested, /not yet established/);
});

test('a KPI consistently on target is not treated as an exception and carries no decision fields', () => {
  const review = buildReview(loadKpis());
  const nps = find(review, 'Net Promoter Score');
  assert.equal(nps.isException, false);
  assert.equal(nps.causeStatus, 'not_applicable');
  assert.equal(nps.decisionRequested, null);
});

test('a lower-is-better KPI with a declining raw trend on a lower-is-better metric is read correctly', () => {
  const review = buildReview(loadKpis());
  const backlog = find(review, 'Support Ticket Backlog');
  // 260 -> 250 is a decrease, which is IMPROVING for a lower-is-better KPI.
  assert.equal(backlog.trend, 'improving');
  assert.equal(backlog.onTarget, false); // 250 > 200 target
});

test('a higher-is-better KPI trending down is read as declining, not improving', () => {
  const review = buildReview(loadKpis());
  const margin = find(review, 'Gross Margin %');
  assert.equal(margin.trend, 'declining'); // 37 -> 36
  assert.equal(margin.onTarget, false);
  assert.equal(margin.causeStatus, 'attributed');
});

test('toMarkdown produces a one-page review with trend, status, decision, owner and due date per exception', () => {
  const review = buildReview(loadKpis());
  const md = toMarkdown(review, { title: 'Test Review', asOf: '2026-02-01' });
  assert.match(md, /# Test Review/);
  assert.match(md, /4 of 5 KPIs are exceptions/); // every KPI but NPS misses its target
  assert.match(md, /Trend \(week over week\): \*\*improving\*\*/);
  assert.match(md, /Decision requested: Approve expedited onboarding/);
  assert.match(md, /Accountable owner: Logistics Lead/);
  assert.match(md, /not yet established - flagged for investigation/);
});
