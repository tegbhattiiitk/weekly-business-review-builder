// Turns a 6-week KPI table into a one-page review: trend and target status
// are reported as two separate facts (a KPI can improve and still miss),
// and a cause is only attributed if a note was actually supplied.

function meetsTarget(value, target, direction) {
  return direction === 'higher_is_better' ? value >= target : value <= target;
}

function weekOverWeekTrend(latest, previous, direction) {
  if (latest === previous) return 'flat';
  const improving = direction === 'higher_is_better' ? latest > previous : latest < previous;
  return improving ? 'improving' : 'declining';
}

export function buildReview(kpis) {
  return kpis.map((k) => {
    const latest = k.weeklyValues[k.weeklyValues.length - 1];
    const previous = k.weeklyValues[k.weeklyValues.length - 2];
    const onTarget = meetsTarget(latest, k.target, k.direction);
    const trend = weekOverWeekTrend(latest, previous, k.direction);
    const isException = !onTarget;

    let causeStatus, explanation, decisionRequested, accountableOwner, dueDate;
    if (!isException) {
      causeStatus = 'not_applicable';
      explanation = null;
      decisionRequested = null;
      accountableOwner = null;
      dueDate = null;
    } else if (k.note) {
      causeStatus = 'attributed';
      explanation = k.note;
      decisionRequested = k.decisionRequested || 'No specific decision was requested for this exception.';
      accountableOwner = k.accountableOwner || null;
      dueDate = k.dueDate || null;
    } else {
      causeStatus = 'investigation_needed';
      explanation = null;
      decisionRequested = 'Cause not yet established - investigate before deciding.';
      accountableOwner = null;
      dueDate = null;
    }

    return {
      name: k.name,
      direction: k.direction,
      target: k.target,
      weeklyValues: k.weeklyValues,
      latest,
      previous,
      trend,
      onTarget,
      isException,
      causeStatus,
      explanation,
      decisionRequested,
      accountableOwner,
      dueDate,
    };
  });
}

export function toMarkdown(review, { title = 'Weekly Business Review', asOf } = {}) {
  const exceptions = review.filter((r) => r.isException);
  const lines = [];
  lines.push(`# ${title}`);
  if (asOf) lines.push(`_As of ${asOf}_`);
  lines.push('');
  lines.push(`${exceptions.length} of ${review.length} KPIs are exceptions this period.`);
  lines.push('');

  for (const r of review) {
    lines.push(`## ${r.name}`);
    lines.push(`- Latest: ${r.latest} (previous week: ${r.previous}) — target ${r.direction === 'higher_is_better' ? '≥' : '≤'} ${r.target}`);
    lines.push(`- Trend (week over week): **${r.trend}**`);
    lines.push(`- Status: **${r.onTarget ? 'on target' : 'missed target'}**`);
    if (r.isException) {
      if (r.causeStatus === 'attributed') {
        lines.push(`- Explanation: ${r.explanation}`);
      } else {
        lines.push(`- Explanation: _not yet established - flagged for investigation_`);
      }
      lines.push(`- Decision requested: ${r.decisionRequested}`);
      lines.push(`- Accountable owner: ${r.accountableOwner || '_unassigned_'}`);
      lines.push(`- Due date: ${r.dueDate || '_not set_'}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
