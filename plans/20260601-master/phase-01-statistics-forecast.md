# Phase 01 — Statistics & SRS Forecast

## Problem
The Today page shows 4 static numbers. No visibility into:
- Whether you're actually progressing week over week
- How many reviews are coming up in the next 7 days (SRS debt building up invisibly)
- Long-term activity patterns

## Solution
New **Stats** sidebar section with three panels — all pure CSS, no charting library.

## Panels

### 1. Activity heatmap
- GitHub-style grid of day squares, last 90 days
- Data source: `meta.activity_dates` (already tracked)
- Colours: 0 days = bg, 1+ days = accent at varying opacity
- Pure CSS grid + inline styles

### 2. 7-day SRS forecast
- For each of the next 7 days, count entries where `srs_next_due` falls on that day
- CSS bar chart, today highlighted in accent
- Count label above each bar
- Helps you avoid invisible queue build-up

### 3. Progress snapshot
- Horizontal stacked bar: new / learning / reviewing / mastered with % labels
- Matches current breakdown in Today (but visualised)

## Files
- `src/views/Stats.jsx` — new page
- `src/App.jsx` — add `stats` view
- `src/components/Sidebar.jsx` — add Stats nav item

## Success criteria
- [ ] Heatmap shows correct days (no timezone off-by-one)
- [ ] Forecast count for today matches Today page due count
- [ ] No charting library added to bundle
- [ ] Mobile-friendly (calendar wraps)

## Effort
~5–6 hours
