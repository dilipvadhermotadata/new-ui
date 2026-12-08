import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/auth', () => ({ getCurrentUser: () => ({}) }))
const TOKENS = {
  '--secondary-red': '#dc2626',
  '--secondary-yellow': '#f59e0b',
  '--primary': '#3d8bd0',
  '--detail-text-faint': '#999999',
  '--detail-text-secondary': '#64748b',
  '--text-caption': '12px',
}
vi.mock('@/utils/color', () => ({
  resolveCssVar: (value) => TOKENS[value.slice(4, -1)] || '#000000',
}))

import { buildRows, buildTimeline, visibleRows } from '../gantt-timeline'
import { buildGanttOptions } from '../gantt-chart-options'

const day = (y, m, d) => new Date(y, m - 1, d).getTime()
const NOW = day(2026, 3, 12) + 3600e3

const plan = [
  {
    id: 's1',
    type: 'summary_task',
    name: 'Phase',
    completion: '40',
    timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 20) },
    children: [
      {
        taskId: 1,
        type: 'task',
        name: 'TA-1',
        subject: 'Alpha',
        completion: '50',
        timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 10) },
      },
      {
        taskId: 2,
        type: 'task',
        name: 'TA-2',
        subject: '',
        completion: '10',
        technicianId: 5,
        timeRange: { startTime: day(2026, 3, 14), endTime: day(2026, 3, 14) },
      },
      {
        taskId: 3,
        type: 'task',
        name: 'TA-3',
        subject: 'Gate',
        taskTypeId: 99,
        timeRange: { startTime: day(2026, 3, 15), endTime: day(2026, 3, 15) },
      },
    ],
  },
]

const text = {
  plan: 'Plan',
  overdue: 'Overdue',
  unassigned: 'Unassigned',
  assignee: 'Assignee',
  status: 'Status',
  priority: 'Priority',
  date: 'Date',
  startEnd: 'Start – End',
  progress: 'Progress',
  itemCount: (n) => `${n} items`,
}

function build({ grain = 'month', zoom, lookups = {}, nowMs = NOW, seriesName, omitText } = {}) {
  const rows = buildRows(plan, { milestoneId: 99, isClosed: () => false, nowMs })
  const timeline = buildTimeline(grain, day(2026, 3, 1), zoom)
  const options = buildGanttOptions({
    rows: visibleRows(rows, { term: '' }),
    timeline,
    nowMs,
    seriesName,
    lookups: {
      status: () => undefined,
      priority: () => undefined,
      assignee: () => undefined,
      ...lookups,
    },
    text: omitText ? { ...text, plan: 'Fallback plan' } : text,
    onOpen: vi.fn(),
    onSelect: vi.fn(),
  })
  return { options, timeline }
}

const labelFor = (options, key, descendants = 0) =>
  options.yAxis.grid.columns[0].labels.formatter.call({
    pos: 0,
    axis: { treeGrid: { mapOfPosToGridNode: { 0: key ? { id: key, descendants } : undefined } } },
  })
const tipFor = (options, key) =>
  options.tooltip.formatter.call({ point: { options: { rowKey: key } } })
const dayHeader = (options, ms) => options.xAxis[0].labels.formatter.call({ value: ms })
const barLabel = (options, key) =>
  options.plotOptions.series.dataLabels.formatter.call({ point: { options: { rowKey: key } } })

describe('buildGanttOptions behaviour', () => {
  describe('points', () => {
    it('falls back to the primary colour and the plan title when nothing else applies', () => {
      const { options } = build({ omitText: true })
      const task = options.series[0].data.find((p) => p.id === 'task-1')
      expect(task.completed.fill).toBe('#dc2626')
      const open = build({ nowMs: day(2026, 1, 1) }).options.series[0].data.find(
        (p) => p.id === 'task-1'
      )
      expect(open.completed.fill).toBe('#3d8bd0')
      expect(options.series[0].name).toBe('Fallback plan')
      expect(options.exporting.chartOptions.yAxis.grid.columns[0].title.text).toBe('Fallback plan')
    })

    it('names an untitled task with just its id and the assignee fallback', () => {
      const { options } = build({
        lookups: { assignee: (r) => (r.item.technicianId ? 'Ravi' : undefined) },
      })
      const names = Object.fromEntries(options.series[0].data.map((p) => [p.id, p.name]))
      expect(names['task-2']).toBe('TA-2:  (Ravi)')
      expect(names['task-1']).toBe('TA-1: Alpha (Unassigned)')
    })

    it('puts a milestone half a day into its date, with no end', () => {
      const point = build().options.series[0].data.find((p) => p.id === 'task-3')
      expect(point.start).toBe(day(2026, 3, 15) + 864e5 / 2)
      expect(point.end).toBeUndefined()
    })
  })

  describe('plan column', () => {
    it('renders nothing for a tick with no row', () => {
      expect(labelFor(build().options, undefined)).toBe('')
      expect(labelFor(build().options, 'task-404')).toBe('')
    })

    it('draws a milestone with a diamond and neither progress nor bar', () => {
      const html = labelFor(build().options, 'task-3')
      expect(html).toContain('gantt-pl__diamond')
      expect(html).not.toContain('gantt-pl__pct')
      expect(html).not.toContain('gantt-pl__track')
    })

    it('draws a task with its id, progress, bar and the overdue flag', () => {
      const html = labelFor(build().options, 'task-1')
      expect(html).toContain('gantt-pl__dot')
      expect(html).toContain('50%')
      expect(html).toContain('gantt-pl__track')
      expect(html).toContain('gantt-pl__overdue')
      expect(html).toContain('Overdue')
      expect(html).toContain('width:206px')
    })

    it('shows no overdue flag on work that is not late', () => {
      const html = labelFor(build({ nowMs: day(2026, 1, 1) }).options, 'task-1')
      expect(html).not.toContain('gantt-pl__overdue')
    })

    it('flags an overdue phase', () => {
      expect(labelFor(build({ nowMs: day(2026, 4, 1) }).options, 'summary-s1')).toContain(
        'gantt-pl__alert'
      )
      expect(labelFor(build({ nowMs: day(2026, 1, 1) }).options, 'summary-s1')).not.toContain(
        'gantt-pl__alert'
      )
    })
  })

  describe('timeline header', () => {
    const header = (grain, d) => {
      const { options } = build({ grain })
      return dayHeader(options, day(2026, 3, d))
    }

    it.each([
      ['week', 'Thu'],
      ['month', 'T'],
    ])('%s grain names the weekday as %s', (grain, name) => {
      expect(header(grain, 5)).toContain(`gantt-day__name">${name}<`)
    })

    it.each([
      [12, 'today'],
      [14, 'weekend'],
      [7, 'weekend'],
      [10, 'plain'],
    ])('March %i is styled %s', (d, state) => {
      expect(header('month', d)).toContain(`gantt-day__date--${state}`)
    })

    it('a quarter view ticks on Sundays and labels them by date', () => {
      const { options, timeline } = build({ grain: 'quarter' })
      expect(options.xAxis[0].tickPositioner()).toEqual(timeline.sundays)
      expect(options.xAxis[0].plotBands).toEqual([])
      expect(options.xAxis[0].labels.align).toBe('left')
      expect(options.xAxis[0].labels.x).toBe(8)
      expect(dayHeader(options, day(2026, 3, 8))).toBe('<span class="gantt-week">Mar 8</span>')
    })

    it('a day view centres its labels', () => {
      const { options } = build({ grain: 'week' })
      expect(options.xAxis[0].labels.align).toBe('center')
      expect(options.xAxis[0].labels.x).toBe(0)
    })

    it('omits the today line when today is outside the window', () => {
      expect(build({ nowMs: day(2027, 1, 1) }).options.xAxis[0].plotLines).toEqual([])
    })

    it.each([
      ['month', 'T 5'],
      ['quarter', 'Mar 5'],
    ])('exported %s labels read %s', (grain, label) => {
      const { options } = build({ grain })
      const fmt = options.exporting.chartOptions.xAxis[0].labels.formatter
      expect(fmt.call({ value: day(2026, 3, 5) })).toBe(label)
    })

    it('uses free-zoom grain for the tick density', () => {
      const zoom = { start: day(2026, 3, 1), end: day(2026, 3, 5) }
      const { options, timeline } = build({ zoom })
      expect(timeline.tickGrain).toBe('week')
      expect(dayHeader(options, day(2026, 3, 5))).toContain('gantt-day__name">Thu<')
    })
  })

  describe('export labels', () => {
    const exportLabel = (options, key) =>
      options.exporting.chartOptions.yAxis.grid.columns[0].labels.formatter.call({
        pos: 0,
        axis: { treeGrid: { mapOfPosToGridNode: { 0: key ? { id: key } : undefined } } },
      })

    it('exports the row name, or nothing for an unknown tick', () => {
      const { options } = build()
      expect(exportLabel(options, 'summary-s1')).toBe('Phase')
      expect(exportLabel(options, 'task-1')).toBe('TA-1: Alpha (Unassigned)')
      expect(exportLabel(options, undefined)).toBe('')
      expect(exportLabel(options, 'task-404')).toBe('')
    })
  })

  describe('bar labels', () => {
    it('shows a single date for a one-day task, with a coloured dot', () => {
      const label = barLabel(build().options, 'task-2')
      expect(label).toContain('●')
      expect(label).toContain('Mar 14')
      expect(label).not.toContain('–')
    })

    it('shows a range for a multi-day task, none for a phase, a bare date for a milestone', () => {
      const { options } = build()
      expect(barLabel(options, 'task-1')).toContain('Mar 2 – Mar 10')
      expect(barLabel(options, 'summary-s1')).toBe('')
      expect(barLabel(options, 'task-404')).toBe('')
      expect(barLabel(options, 'task-3')).toBe('Mar 15')
    })
  })

  describe('tooltip', () => {
    it('is hidden for a point with no row', () => {
      expect(tipFor(build().options, 'task-404')).toBe(false)
    })

    it('marks an unassigned task and omits status and priority when unknown', () => {
      const html = tipFor(build().options, 'task-1')
      expect(html).toContain('gantt-tip__muted')
      expect(html).toContain('Unassigned')
      expect(html).not.toContain('gantt-tip__swatch')
    })

    it('shows status and priority swatches, falling back to the faint colour', () => {
      const html = tipFor(
        build({
          lookups: {
            status: () => ({ name: 'Open', color: '#22a06b' }),
            priority: () => ({ name: 'High' }),
            assignee: () => 'Kavita',
          },
        }).options,
        'task-1'
      )
      expect(html).toContain('background:#22a06b')
      expect(html).toContain('background:#999999')
      expect(html).toContain('Kavita')
      expect(html).not.toContain('gantt-tip__muted')
    })

    it('a phase shows only dates and progress, a milestone only its date', () => {
      const { options } = build()
      const phase = tipFor(options, 'summary-s1')
      expect(phase).not.toContain('Assignee')
      expect(phase).not.toContain('gantt-tip__id')
      expect(phase).toContain('Start – End')
      expect(phase).toContain('Progress')
      const milestone = tipFor(options, 'task-3')
      expect(milestone).toContain('>Date<')
      expect(milestone).not.toContain('Progress')
    })

    it('does not mark progress overdue on work that is on time', () => {
      const html = tipFor(build({ nowMs: day(2026, 1, 1) }).options, 'task-1')
      expect(html).not.toContain('gantt-tip__overdue')
      expect(html).not.toContain('Overdue')
    })
  })

  describe('export rows and selection', () => {
    it('ignores a selection with no x axis', () => {
      const { options } = build()
      const onSelect = vi.fn()
      expect(options.chart.events.selection.call({}, {})).toBe(false)
      expect(onSelect).not.toHaveBeenCalled()
    })

    it('leaves unknown data rows alone when restoring real export times', () => {
      const { options } = build()
      const chart = {
        options: { exporting: {} },
        time: { dateFormat: (fmt, ms) => `${fmt}|${ms}` },
      }
      const event = { dataRows: [{ name: 'nope', 1: 'a', 2: 'b' }] }
      options.chart.events.exportData.call(chart, event)
      expect(event.dataRows[0]).toMatchObject({ 1: 'a', 2: 'b' })
    })

    it('restores the real start and end of a known row with the configured date format', () => {
      const { options } = build()
      const chart = {
        options: { exporting: { csv: { dateFormat: '%d' } } },
        time: { dateFormat: (fmt, ms) => `${fmt}|${ms}` },
      }
      const row = { name: 'TA-1: Alpha (Unassigned)' }
      options.chart.events.exportData.call(chart, { dataRows: [row] })
      expect(row[1]).toBe(`%d|${day(2026, 3, 2)}`)
      expect(row[2]).toBe(`%d|${day(2026, 3, 10)}`)
    })
  })
})
