import { describe, it, expect, vi } from 'vitest'

// No user timezone: the helpers fall back to the runner's local zone, which these dates use too.
const auth = vi.hoisted(() => ({ user: {} }))
vi.mock('@utils/auth', () => ({ getCurrentUser: () => auth.user }))

import {
  DAY_MS,
  buildRows,
  buildTimeline,
  busiestMonthAnchor,
  grainRange,
  nextDay,
  shiftAnchor,
  snapRange,
  visibleRows,
  zoomAround,
  zoomOut,
} from '../gantt-timeline'

const day = (y, m, d) => new Date(y, m - 1, d).getTime()

const hierarchy = [
  {
    id: 's1',
    type: 'summary_task',
    name: 'Phase one',
    completion: '40',
    timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 20) },
    children: [
      {
        taskId: 1,
        type: 'task',
        name: 'TA-1',
        subject: 'Alpha',
        statusId: 2,
        completion: '50',
        timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 10) },
        children: [
          {
            taskId: 3,
            type: 'task',
            name: 'TA-3',
            subject: 'Gamma',
            statusId: 9,
            completion: '100',
            timeRange: { startTime: day(2026, 3, 3), endTime: day(2026, 3, 4) },
          },
        ],
      },
      {
        taskId: 2,
        type: 'task',
        name: 'TA-2',
        subject: 'Gate',
        taskTypeId: 99,
        statusId: 2,
        timeRange: { startTime: day(2026, 3, 15), endTime: day(2026, 3, 15) },
      },
    ],
  },
  { taskId: 4, type: 'task', name: 'TA-4', subject: 'Undated', timeRange: {} },
]

const rowsAt = (nowMs) =>
  buildRows(hierarchy, { milestoneId: 99, isClosed: (i) => i.statusId === 9, nowMs })

describe('gantt-timeline', () => {
  describe('grainRange', () => {
    it('starts a week on Sunday', () => {
      const { start, end } = grainRange('week', day(2026, 3, 11))
      expect(start).toBe(day(2026, 3, 8))
      expect(end).toBe(day(2026, 3, 14))
    })

    it('spans the whole month and quarter', () => {
      expect(grainRange('month', day(2026, 3, 11))).toEqual({
        start: day(2026, 3, 1),
        end: day(2026, 3, 31),
      })
      expect(grainRange('quarter', day(2026, 5, 11))).toEqual({
        start: day(2026, 4, 1),
        end: day(2026, 6, 30),
      })
    })

    it('steps the anchor by one grain', () => {
      expect(shiftAnchor('week', day(2026, 3, 11), 1)).toBe(day(2026, 3, 18))
      expect(shiftAnchor('month', day(2026, 3, 11), -1)).toBe(day(2026, 2, 11))
      expect(shiftAnchor('quarter', day(2026, 3, 11), 1)).toBe(day(2026, 6, 11))
    })
  })

  describe('buildTimeline', () => {
    it('sizes each grain at its own day width', () => {
      expect(buildTimeline('week', day(2026, 3, 11)).timelineWidth).toBe(7 * 120)
      expect(buildTimeline('month', day(2026, 3, 11)).timelineWidth).toBe(31 * 76)
      expect(buildTimeline('quarter', day(2026, 1, 11)).timelineWidth).toBe(90 * 18)
    })

    it('lists the Sundays a quarter is ticked on', () => {
      const { sundays } = buildTimeline('quarter', day(2026, 1, 11))
      expect(sundays[0]).toBe(day(2026, 1, 4))
      expect(sundays.every((ms) => new Date(ms).getDay() === 0)).toBe(true)
    })

    it('draws a free zoom with the grain its length suggests', () => {
      const zoom = { start: day(2026, 3, 1), end: day(2026, 3, 6) + DAY_MS - 1 }
      const timeline = buildTimeline('month', day(2026, 3, 1), zoom)
      expect(timeline.days).toHaveLength(6)
      expect(timeline.tickGrain).toBe('week')
      expect(timeline.timelineWidth).toBe(Math.round(timeline.spanMs / DAY_MS) * 120)
    })
  })

  describe('zoom', () => {
    const month = buildTimeline('month', day(2026, 3, 11))

    it('snaps a drag selection out to whole days', () => {
      const { start, end } = snapRange(day(2026, 3, 5) + 5 * 3600e3, day(2026, 3, 3) + 3600e3)
      expect(start).toBe(day(2026, 3, 3))
      expect(end).toBe(day(2026, 3, 6) - 1)
    })

    it('zooms in around the cursor and caps at a year', () => {
      const zoomedIn = zoomAround(month, 0.5, -200)
      expect(zoomedIn.end - zoomedIn.start).toBeLessThan(month.spanMs)
      const zoomedOut = zoomAround(month, 0.5, 100000)
      expect(zoomedOut.end + 1 - zoomedOut.start).toBe(366 * DAY_MS)
    })

    it('doubles the days on a double-click', () => {
      const range = zoomOut(month)
      expect(Math.round((range.end + 1 - range.start) / DAY_MS)).toBe(62)
    })
  })

  describe('buildRows', () => {
    it('flattens the plan in order with depth, skipping undated items', () => {
      const rows = rowsAt(day(2026, 3, 1))
      expect(rows.map((r) => [r.key, r.kind, r.depth])).toEqual([
        ['summary-s1', 'summary', 0],
        ['task-1', 'task', 1],
        ['task-3', 'task', 2],
        ['task-2', 'milestone', 1],
      ])
    })

    it('flags open, unfinished work past its end, never a milestone or closed task', () => {
      const rows = rowsAt(day(2026, 3, 16))
      const overdue = Object.fromEntries(rows.map((r) => [r.key, r.overdue]))
      expect(overdue).toEqual({
        'summary-s1': false,
        'task-1': true,
        'task-3': false,
        'task-2': false,
      })
    })

    it('spans a summary without dates from its children', () => {
      const [summary] = buildRows([{ ...hierarchy[0], timeRange: {} }], {
        milestoneId: 99,
        isClosed: () => false,
      })
      expect(summary.start).toBe(day(2026, 3, 2))
      expect(summary.endIncl).toBe(day(2026, 3, 15))
    })

    it('opens on the month holding the most work', () => {
      expect(busiestMonthAnchor(rowsAt(0))).toBe(day(2026, 3, 1))
      expect(busiestMonthAnchor([], 123)).toBe(123)
    })
  })

  describe('visibleRows', () => {
    const rows = rowsAt(0)
    const march = buildTimeline('month', day(2026, 3, 11))
    const keysOf = (opts) => visibleRows(rows, { timeline: march, ...opts }).map((r) => r.key)

    it('keeps the ancestors of a search match so the tree has no orphans', () => {
      expect(keysOf({ term: 'gamma' })).toEqual(['summary-s1', 'task-1', 'task-3'])
      expect(keysOf({ term: 'gate' })).toEqual(['summary-s1', 'task-2'])
    })

    it('keeps everything in the window when nothing is searched', () => {
      expect(keysOf({ term: '' })).toEqual(['summary-s1', 'task-1', 'task-3', 'task-2'])
    })

    it('keeps items outside the window so export and dependencies cover the whole plan', () => {
      const april = buildTimeline('month', day(2026, 4, 11))
      expect(visibleRows(rows, { term: '', timeline: april })).toHaveLength(rows.length)
    })
  })

  describe('across a DST change', () => {
    // US clocks spring forward on 2026-03-08 (a 23h day) and fall back on 2026-11-01 (25h).
    const inNewYork = (fn) => {
      auth.user = { timezone: 'America/New_York' }
      try {
        fn()
      } finally {
        auth.user = {}
      }
    }

    it('steps to the next calendar midnight, not 24h later', () => {
      inNewYork(() => {
        const springDay = new Date('2026-03-08T05:00:00Z').getTime()
        expect(nextDay(springDay) - springDay).toBe(23 * 36e5)
        const fallDay = new Date('2026-11-01T04:00:00Z').getTime()
        expect(nextDay(fallDay) - fallDay).toBe(25 * 36e5)
      })
    })

    it('steps several calendar days at once across the change', () => {
      inNewYork(() => {
        const start = new Date('2026-03-05T05:00:00Z').getTime()
        expect(nextDay(start, 7) - start).toBe(7 * 24 * 36e5 - 36e5)
        expect(nextDay(start, 0)).toBe(start)
      })
    })

    it('counts whole calendar days in a week window that holds the change', () => {
      inNewYork(() => {
        const t = buildTimeline('week', new Date('2026-03-08T17:00:00Z').getTime())
        expect(t.days).toHaveLength(7)
        expect(t.endMs).toBe(nextDay(t.lastDayMs))
      })
    })
  })
})
