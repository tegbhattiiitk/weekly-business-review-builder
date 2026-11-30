# Weekly Business Review Builder

A local tool that turns a six-week KPI table, targets, and owner notes into
a one-page business review — trend, target status, exception, decision
requested, accountable owner, and due date — and is honest about the
difference between "improving" and "on target," and between "explained"
and "not yet explained."

## Stack

Plain HTML/CSS/JS in the browser, served by a dependency-free Node `http`
server. No model, no paid API. The review logic (`lib/wbr.js`) is a pure ES
module imported unmodified by the UI and the Node test suite.

## Run it

```
node server.js
```

Opens `http://localhost:5057`.

## How it works

Each KPI carries a `direction` (`higher_is_better` or `lower_is_better`),
a target, six weekly values, and an optional owner `note` +
`decisionRequested` + `accountableOwner` + `dueDate`. Trend compares the
latest week to the previous week, read correctly for the KPI's direction
(a falling backlog count is *improving*, even though the raw number went
down). Target status is a separate check against the latest value alone —
the two can disagree. A KPI is an "exception" only if it's off target; an
exception with a supplied note gets its explanation and decision fields
from that note, verbatim; an exception with **no** note gets a specific
"cause not yet established — investigate before deciding" instead of a
guessed cause. **Export Markdown** renders the same data as a one-page
report.

## Worked example (synthetic)

Five fictional KPIs over 6 weeks:

- **On-Time Delivery %** — improved from 92% to 93% week over week, but the
  target is 95%: **improving and missing target at the same time**, shown
  as two separate facts, not blended into one verdict. Explanation comes
  straight from the supplied note (carrier capacity in Region West), with
  a named owner and due date.
- **Customer Churn %** — also improving (3.7 → 3.5) and still above its
  ≤3 target — but no note was supplied for it, so the review says the
  cause is **not yet established** rather than inventing one.
- **Net Promoter Score** — the only KPI consistently on target; no
  exception, no decision fields at all.
- **Support Ticket Backlog**, **Gross Margin %** — two more exceptions,
  each with a real supplied explanation and a decision request.

4 of 5 KPIs are exceptions this period. These are synthetic demo numbers,
not a real business's results.

## Tests

```
node --test
```

7/7 passing, including all three acceptance checks (improving-yet-missing
shown as two facts; explanation attributed to the supplied note; missing
cause marked for investigation rather than fabricated), plus direction-aware
trend checks for both higher-is-better and lower-is-better KPIs, and a
Markdown-export content check.

## Scope and limits

Trend is strictly week-over-week (last vs. second-to-last week); it doesn't
smooth or detect a multi-week pattern. Exactly one note per KPI — no
per-week annotations, no conflicting notes to reconcile. The tool never
proposes its own explanation for an exception; it either surfaces what a
human already wrote down or says that nothing has been written down yet. A
human still decides whether the stated decision is the right one to make.

## Project structure

```
index.html, app.js      UI: KPI cards, sparklines, Export Markdown
lib/wbr.js                trend/target logic, cause attribution, Markdown renderer
sample-data/kpis.json     five fictional KPIs, six weeks each
server.js                 zero-dependency static file server
test/wbr.test.js          node:test suite
```

## 60-second interview walkthrough

1. **Show the two facts that don't agree** — On-Time Delivery is
   improving week over week and still missing its target. An executive
   who only hears "it's improving" would miss that it's still a problem;
   one who only hears "it's missing target" would miss that the team's
   fix is working.
2. **Show the honest gap** — Customer Churn is also improving and still
   off target, but unlike Delivery, nobody has written down why yet. The
   review says so plainly instead of guessing a plausible-sounding cause.
3. **Export it** — click Export Markdown. The same report, ready to paste
   into a doc or a Slack message, with a decision, an owner, and a due
   date next to every exception that has one.

The pitch: a good weekly review gets an executive from a metric to a
decision in under a minute — and it does that by being precise about what's
actually known versus what still needs investigating, not by rounding
everything into a single green/yellow/red verdict.
