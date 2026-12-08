import Moment from 'moment-timezone'
import { getCurrentUser } from '@utils/auth'

export const DAY_MS = 864e5
export const PLAN_COLUMN_WIDTH = 280
export const GRAINS = ['week', 'month', 'quarter']
const PX_PER_DAY = { week: 120, month: 76, quarter: 18 }
// A free zoom keeps a day between the quarter and week densities, sized to roughly fill 2280px.
const ZOOM_TARGET_PX = 2280
const MAX_ZOOM_DAYS = 366

export const userTimezone = () => {
  const tz = (getCurrentUser() || {}).timezone
  return tz && Moment.tz.zone(tz) ? tz : undefined
}

/** A moment in the user's timezone, matching what the list view's datetime filter shows. */
export const toMoment = (ms) => {
  const tz = userTimezone()
  return tz ? Moment.tz(ms, tz) : Moment(ms)
}

export const dayStart = (ms) => toMoment(ms).startOf('day').valueOf()

/** The next calendar midnight; adding DAY_MS drifts an hour across a DST change. */
export const nextDay = (ms, days = 1) => toMoment(ms).add(days, 'days').valueOf()

/** The fixed Week (Sunday first) / Month / Quarter window around an anchor date. */
export function grainRange(grain, anchorMs) {
  const anchor = toMoment(anchorMs).startOf('day')
  let start
  let end
  if (grain === 'week') {
    start = anchor.clone().subtract(anchor.day(), 'days')
    end = start.clone().add(6, 'days')
  } else if (grain === 'month') {
    start = anchor.clone().startOf('month')
    end = anchor.clone().endOf('month').startOf('day')
  } else {
    start = anchor.clone().startOf('quarter')
    end = anchor.clone().endOf('quarter').startOf('day')
  }
  return { start: start.valueOf(), end: end.valueOf() }
}

export function shiftAnchor(grain, anchorMs, step) {
  const unit = grain === 'week' ? 'weeks' : grain === 'month' ? 'months' : 'quarters'
  return toMoment(anchorMs).add(step, unit).valueOf()
}

/**
 * Resolves the drawn window: a grain window, or a free zoom `{ start, end }` in ms.
 * Returns the left edge, the span, the day list and the tick grain to draw with.
 */
export function buildTimeline(grain, anchorMs, zoom) {
  const range = zoom || grainRange(grain, anchorMs)
  const startMs = zoom ? range.start : dayStart(range.start)
  const spanMs = zoom
    ? Math.max(DAY_MS, range.end - range.start)
    : nextDay(dayStart(range.end)) - startMs
  const first = toMoment(range.start).startOf('day')
  const dayCount =
    toMoment(startMs + spanMs - 1)
      .startOf('day')
      .diff(first, 'days') + 1
  const days = Array.from({ length: dayCount }, (_, i) => first.clone().add(i, 'days').valueOf())
  const tickGrain = zoom ? (dayCount <= 10 ? 'week' : dayCount <= 45 ? 'month' : 'quarter') : grain
  const spanDays = spanMs / DAY_MS
  const timelineWidth = Math.round(
    zoom
      ? spanDays * Math.max(18, Math.min(120, ZOOM_TARGET_PX / spanDays))
      : dayCount * PX_PER_DAY[grain]
  )
  return {
    startMs,
    spanMs,
    endMs: startMs + spanMs,
    lastDayMs: dayStart(range.end),
    days,
    sundays: days.filter((d) => toMoment(d).day() === 0),
    dayWidthPct: (DAY_MS / spanMs) * 100,
    tickGrain,
    timelineWidth,
  }
}

/** Zooms around a cursor fraction (0–1) of the timeline; wheel deltas scale the span exponentially. */
export function zoomAround(timeline, fraction, deltaY) {
  const nextSpan = Math.max(
    DAY_MS,
    Math.min(MAX_ZOOM_DAYS * DAY_MS, timeline.spanMs * Math.exp(deltaY * 0.0045))
  )
  if (Math.abs(nextSpan - timeline.spanMs) < 1) return null
  const start = timeline.startMs + fraction * timeline.spanMs - fraction * nextSpan
  return { start, end: start + nextSpan - 1 }
}

/** Double-click: twice the days on screen, centred on the current middle. */
export function zoomOut(timeline) {
  const days = Math.min(timeline.days.length * 2, MAX_ZOOM_DAYS)
  const start = dayStart(timeline.startMs + timeline.spanMs / 2 - (days / 2) * DAY_MS)
  return { start, end: nextDay(start, days) - 1 }
}

/** A drag selection (axis min/max in ms) snapped out to whole days. */
export function snapRange(min, max) {
  const start = dayStart(Math.min(min, max))
  const endDay = dayStart(Math.max(min, max) - 1)
  return { start, end: nextDay(Math.max(endDay, start)) - 1 }
}

const kindOf = (item, milestoneId) => {
  if (item.type === 'summary_task') return 'summary'
  return milestoneId && item.taskTypeId === milestoneId ? 'milestone' : 'task'
}

const dateSpan = (item) => {
  const { startTime, endTime } = item.timeRange || {}
  if (startTime && endTime) return { start: startTime, end: endTime }
  // A summary without its own dates spans its children.
  const childSpans = (item.children || []).map(dateSpan).filter(Boolean)
  if (item.type !== 'summary_task' || !childSpans.length) return null
  return {
    start: Math.min(...childSpans.map((s) => s.start)),
    end: Math.max(...childSpans.map((s) => s.end)),
  }
}

/**
 * Flattens the planning hierarchy into Gantt rows in plan order. Items with no dates are left
 * out, as the Highcharts chart did. `isClosed(item)` reads the task's status.
 */
export function buildRows(hierarchy, { milestoneId, isClosed, nowMs = Date.now() }) {
  const rows = []
  const visit = (item, depth, parentKey) => {
    const span = dateSpan(item)
    if (!span) return
    const kind = kindOf(item, milestoneId)
    const progress = Math.min(Number(item.completion) || 0, 100)
    const key = kind === 'summary' ? `summary-${item.id}` : `task-${item.taskId}`
    const endIncl = kind === 'milestone' ? span.start : span.end
    rows.push({
      key,
      parentKey,
      item,
      kind,
      depth,
      startMs: dayStart(span.start),
      endMs: nextDay(dayStart(endIncl)),
      start: span.start,
      endIncl,
      progress,
      childCount: (item.children || []).length,
      overdue: kind !== 'milestone' && !isClosed(item) && progress < 100 && nowMs > span.end,
    })
    ;(item.children || []).forEach((child) => visit(child, depth + 1, key))
  }
  ;(hierarchy || []).forEach((item) => visit(item, 0, null))
  return rows
}

/** The month most item starts fall in, so the chart opens where the work is. */
export function busiestMonthAnchor(rows, nowMs = Date.now()) {
  const counts = new Map()
  rows
    .filter((r) => r.kind !== 'summary')
    .forEach((r) => {
      const month = toMoment(r.start).startOf('month').valueOf()
      counts.set(month, (counts.get(month) || 0) + 1)
    })
  let best = null
  counts.forEach((n, month) => {
    if (!best || n > best.n) best = { month, n }
  })
  return best ? best.month : nowMs
}

/**
 * Applies the plan search, then puts back every kept row's ancestors so the tree grid never meets
 * an orphan. The window only crops bars, never rows, so export and dependencies cover the plan.
 */
export function visibleRows(rows, { term }) {
  const needle = (term || '').trim().toLowerCase()
  const matches = (row) =>
    !needle ||
    [row.item.name, row.item.subject].some((v) => (v || '').toLowerCase().includes(needle))
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const kept = new Set(rows.filter(matches).map((r) => r.key))
  ;[...kept].forEach((key) => {
    let parent = byKey.get(key).parentKey
    while (parent && !kept.has(parent)) {
      kept.add(parent)
      parent = (byKey.get(parent) || {}).parentKey
    }
  })
  return rows.filter((r) => kept.has(r.key))
}

export const formatDay = (ms) => toMoment(ms).format('MMM D')
