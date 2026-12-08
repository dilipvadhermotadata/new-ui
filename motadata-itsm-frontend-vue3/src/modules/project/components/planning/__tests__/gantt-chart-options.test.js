import { describe, it, expect, vi } from 'vitest'

vi.mock('@utils/auth', () => ({ getCurrentUser: () => ({}) }))
// jsdom has no theme: resolve each token to a fixed colour keyed by its name.
const TOKENS = {
  '--secondary-red': '#dc2626',
  '--secondary-yellow': '#f59e0b',
  '--primary': '#3d8bd0',
  '--detail-text-secondary': '#64748b',
  '--text-caption': '12px',
}
vi.mock('@/utils/color', () => ({
  resolveCssVar: (value) => TOKENS[value.slice(4, -1)] || '#000000',
}))

import { ChevronDown, Layers, ListChecks } from '@lucide/vue'
import { lucideRegistry } from '@ui/components/Icon/lucide-registry'
import { buildRows, buildTimeline, visibleRows } from '../gantt-timeline'
import { EXPORT_MENU_ITEMS, buildGanttOptions, escapeHtml } from '../gantt-chart-options'

// The app registers these asynchronously at boot; the chart renders whatever MIcon would.
Object.assign(lucideRegistry, {
  'chevron-down': ChevronDown,
  layers: Layers,
  'list-checks': ListChecks,
})

const day = (y, m, d) => new Date(y, m - 1, d).getTime()

const plan = [
  {
    id: 's1',
    type: 'summary_task',
    name: 'Phase <one>',
    completion: '40',
    timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 20) },
    children: [
      {
        taskId: 1,
        type: 'task',
        name: 'TA-1',
        subject: 'Alpha <img src=x>',
        statusId: 2,
        completion: '50',
        technicianId: 5,
        timeRange: { startTime: day(2026, 3, 2), endTime: day(2026, 3, 10) },
      },
      {
        taskId: 2,
        type: 'task',
        name: 'TA-2',
        subject: 'Beta',
        statusId: 2,
        completion: '0',
        predecessors: [1, 404],
        timeRange: { startTime: day(2026, 3, 11), endTime: day(2026, 4, 4) },
      },
      {
        taskId: 3,
        type: 'task',
        name: 'TA-3',
        subject: 'Gate',
        taskTypeId: 99,
        statusId: 2,
        timeRange: { startTime: day(2026, 3, 15), endTime: day(2026, 3, 15) },
      },
    ],
  },
]

const NOW = day(2026, 3, 12) + 3600e3

const build = (overrides = {}) => {
  const rows = buildRows(plan, { milestoneId: 99, isClosed: () => false, nowMs: NOW })
  const timeline = buildTimeline('month', day(2026, 3, 1))
  const callbacks = { onOpen: vi.fn(), onSelect: vi.fn() }
  const options = buildGanttOptions({
    rows: visibleRows(rows, { term: '', timeline }),
    timeline,
    nowMs: NOW,
    lookups: {
      status: () => ({ name: 'Open', color: '#22a06b' }),
      priority: () => ({ name: 'High', color: '#f97316' }),
      assignee: (row) => (row.item.technicianId ? 'Kavita Rao' : undefined),
    },
    text: {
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
    },
    seriesName: 'PRJ-1: Rollout',
    ...callbacks,
    ...overrides,
  })
  return { options, timeline, ...callbacks }
}

const pointsOf = (options) =>
  Object.fromEntries(options.series.flatMap((s) => s.data).map((p) => [p.id, p]))

describe('buildGanttOptions', () => {
  it('keeps one series named after the project, phases drawn thin', () => {
    const { options } = build()
    expect(options.series).toHaveLength(1)
    expect(options.series[0].name).toBe('PRJ-1: Rollout')
    expect(options.series[0].pointWidth).toBe(22)
    const points = pointsOf(options)
    expect(points['summary-s1'].pointWidth).toBe(6)
    expect(points['task-1'].pointWidth).toBeUndefined()
  })

  it('names points as the old chart did', () => {
    const points = pointsOf(build().options)
    expect(points['summary-s1'].name).toBe('Phase <one>')
    expect(points['task-1'].name).toBe('TA-1: Alpha <img src=x> (Kavita Rao)')
    expect(points['task-2'].name).toBe('TA-2: Beta (Unassigned)')
  })

  it('nests work under its phase for the tree grid', () => {
    const points = pointsOf(build().options)
    expect(points['task-1'].parent).toBe('summary-s1')
    expect(points['summary-s1'].parent).toBeUndefined()
  })

  it('draws a status-coloured track with the progress filled in', () => {
    const points = pointsOf(build().options)
    expect(points['task-2'].color).toBe('rgba(34,160,107,0.25)')
    expect(points['task-2'].completed).toEqual({ amount: 0, fill: '#22a06b' })
  })

  it("uses the task's own colour over its status colour, as the old chart did", () => {
    const rows = buildRows(plan, { milestoneId: 99, isClosed: () => false, nowMs: NOW })
    rows.find((r) => r.key === 'task-2').item.color = '#16a34a'
    const points = pointsOf(build({ rows }).options)
    expect(points['task-2'].completed.fill).toBe('#16a34a')
  })

  it('turns overdue work red and leaves milestones amber', () => {
    const points = pointsOf(build().options)
    expect(points['task-1'].completed.fill).toBe('#dc2626')
    expect(points['task-3']).toMatchObject({ milestone: true, color: '#f59e0b' })
  })

  it('keeps only dependencies whose predecessor is on the chart', () => {
    expect(pointsOf(build().options)['task-2'].dependency).toEqual(['task-1'])
  })

  it('frames the window and widens the scroll area to its day density', () => {
    const { options, timeline } = build()
    expect(options.xAxis[0].min).toBe(timeline.startMs)
    expect(options.xAxis[0].max).toBe(timeline.endMs)
    expect(options.xAxis[0].tickPositioner()).toEqual(timeline.days)
    expect(options.chart.scrollablePlotArea.minWidth).toBe(280 + 31 * 76)
    expect(options.chart.scrollablePlotArea.opacity).toBe(1)
  })

  it('shades weekends and draws today mid-day', () => {
    const { options } = build()
    expect(options.xAxis[0].plotBands.length).toBe(9)
    expect(options.xAxis[0].plotLines).toEqual([
      expect.objectContaining({ value: day(2026, 3, 12) + 864e5 / 2 }),
    ])
  })

  it('hands a drag selection to Vue instead of zooming itself', () => {
    const { options, onSelect } = build()
    const result = options.chart.events.selection({ xAxis: [{ min: 1, max: 2 }] })
    expect(result).toBe(false)
    expect(onSelect).toHaveBeenCalledWith(1, 2)
  })

  it('opens tasks and milestones on click, never a phase', () => {
    const { options, onOpen } = build()
    const click = options.plotOptions.series.point.events.click
    click.call({ options: { rowKey: 'summary-s1' } })
    expect(onOpen).not.toHaveBeenCalled()
    click.call({ options: { rowKey: 'task-3' } })
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ key: 'task-3' }))
  })

  it("restores the old chart's export menu", () => {
    const { options } = build()
    expect(options.exporting.enabled).toBe(true)
    // Kept (and hidden by CSS): without it Highcharts leaks the menu's document listener.
    expect(options.exporting.buttons.contextButton.enabled).not.toBe(false)
    expect(options.exporting.buttons.contextButton.menuItems).toEqual(EXPORT_MENU_ITEMS)
    expect(EXPORT_MENU_ITEMS).toEqual([
      'viewFullscreen',
      'printChart',
      'separator',
      'downloadPNG',
      'downloadJPEG',
      'downloadSVG',
      'separator',
      'downloadCSV',
      'downloadXLS',
      'viewData',
      'downloadPDF',
    ])
  })

  // HTML labels flatten to run-together text in an exported image.
  it('exports plain-text labels', () => {
    const { options } = build()
    const exported = options.exporting.chartOptions
    const column = exported.yAxis.grid.columns[0]
    expect(column.title).toEqual({ useHTML: false, text: 'PRJ-1: Rollout' })
    expect(column.labels.useHTML).toBe(false)
    const label = column.labels.formatter.call({
      pos: 0,
      axis: { treeGrid: { mapOfPosToGridNode: { 0: { id: 'task-1' } } } },
    })
    expect(label).toBe('TA-1: Alpha <img src=x> (Kavita Rao)')
    expect(exported.xAxis[0].labels.useHTML).toBe(false)
    expect(exported.xAxis[0].labels.formatter.call({ value: day(2026, 3, 2) })).toBe('M 2')
  })

  it('gives the data table each task its real start and end', () => {
    const { options } = build()
    const dataRow = ['TA-2: Beta (Unassigned)', 'day', 'day', 'y']
    dataRow.name = 'TA-2: Beta (Unassigned)'
    const chart = {
      options: {},
      time: { dateFormat: (fmt, ms) => `${fmt}|${ms}` },
    }
    options.chart.events.exportData.call(chart, { dataRows: [['DateTime'], dataRow] })
    expect(dataRow[1]).toBe(`%Y-%m-%d %H:%M:%S|${day(2026, 3, 11)}`)
    expect(dataRow[2]).toBe(`%Y-%m-%d %H:%M:%S|${day(2026, 4, 4)}`)
  })

  it('fills the screen in full screen and restores the row height after', () => {
    const { options } = build()
    const update = vi.fn()
    const chart = { renderTo: {}, yAxis: [{ update }] }
    options.chart.events.fullscreenOpen.call(chart)
    Object.defineProperty(document, 'fullscreenElement', {
      value: chart.renderTo,
      configurable: true,
    })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(update.mock.calls[0][0].staticScale).toBeGreaterThanOrEqual(60)
    options.chart.events.fullscreenClose.call(chart)
    expect(update).toHaveBeenLastCalledWith({ staticScale: 60 })
    delete document.fullscreenElement
  })

  it('leaves the rows alone when the browser refuses full screen', () => {
    const { options } = build()
    const update = vi.fn()
    options.chart.events.fullscreenOpen.call({ renderTo: {}, yAxis: [{ update }] })
    document.dispatchEvent(new Event('fullscreenchange'))
    expect(update).not.toHaveBeenCalled()
  })

  // Inside the chart the HTML day header and the fixed plan column paint over it.
  it('floats the tooltip in its own layer', () => {
    const { options } = build()
    expect(options.tooltip).toMatchObject({ outside: true, className: 'gantt-tooltip' })
  })

  it('leaves the PLAN title to the view so it lines up with the search icon', () => {
    expect(build().options.yAxis.grid.columns[0].title.text).toBe('')
  })

  it('tints each visible phase row across both panes, replacing the last paint', () => {
    const { options } = build()
    const rects = []
    const renderer = () => ({
      rect: vi.fn(() => {
        const el = { attr: () => el, add: () => el, destroy: vi.fn() }
        rects.push(el)
        return el
      }),
    })
    const chart = {
      renderer: renderer(),
      scrollablePlotArea: { fixedRenderer: renderer() },
      plotLeft: 280,
      plotWidth: 900,
      yAxis: [
        {
          tickPositions: [0, 1],
          treeGrid: { mapOfPosToGridNode: { 0: { id: 'summary-s1' }, 1: { id: 'task-1' } } },
          toPixels: (v) => 44 + v * 60,
        },
      ],
    }
    options.chart.events.render.call(chart)
    expect(chart.renderer.rect).toHaveBeenCalledWith(280, 14, 900, 60)
    expect(chart.scrollablePlotArea.fixedRenderer.rect).toHaveBeenCalledWith(0, 14, 280, 60)
    expect(rects).toHaveLength(2)
    options.chart.events.render.call(chart)
    expect(rects[0].destroy).toHaveBeenCalled()
  })

  // The mask is sized before the row-height pass settles the chart's height.
  it('re-applies the fixed plan column after each render so its mask matches the chart', () => {
    vi.useFakeTimers()
    const { options } = build()
    const applyFixed = vi.fn()
    const chart = {
      container: {},
      renderer: { rect: () => ({ attr: () => ({ add: () => ({}) }) }) },
      scrollablePlotArea: { applyFixed },
      plotLeft: 280,
      plotWidth: 900,
      yAxis: [{ tickPositions: [], treeGrid: { mapOfPosToGridNode: {} }, toPixels: () => 0 }],
    }
    options.chart.events.render.call(chart)
    expect(applyFixed).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(applyFixed).toHaveBeenCalledTimes(1)
    vi.useRealTimers()
  })

  describe('html', () => {
    const labelFor = (options, key) => {
      const pos = 0
      const formatter = options.yAxis.grid.columns[0].labels.formatter
      return formatter.call({
        pos,
        axis: { treeGrid: { mapOfPosToGridNode: { [pos]: { id: key } } } },
      })
    }

    it('escapes user text in the plan column', () => {
      const html = labelFor(build().options, 'task-1')
      expect(html).toContain('Alpha &lt;img src=x&gt;')
      expect(html).not.toContain('<img')
      expect(labelFor(build().options, 'summary-s1')).toContain('Phase &lt;one&gt;')
    })

    const labelWithKids = (options, key, descendants) =>
      options.yAxis.grid.columns[0].labels.formatter.call({
        pos: 0,
        axis: { treeGrid: { mapOfPosToGridNode: { 0: { id: key, descendants } } } },
      })

    it('draws a chevron only on rows that collapse, keeping task dots aligned', () => {
      const { options } = build()
      expect(labelWithKids(options, 'summary-s1', 3)).toContain('gantt-pl__chevron')
      const leaf = labelWithKids(options, 'task-2', 0)
      expect(leaf).not.toContain('gantt-pl__chevron')
      expect(leaf).toContain('<span class="gantt-icon"></span>')
    })

    it('puts a type icon in the tooltip', () => {
      const { options } = build()
      const tip = (key) => options.tooltip.formatter.call({ point: { options: { rowKey: key } } })
      expect(tip('task-1')).toContain('lucide-list-checks')
      expect(tip('summary-s1')).toContain('lucide-layers')
      expect(tip('task-3')).toContain('gantt-tip__diamond')
    })

    it('places the tooltip centred above the hovered bar', () => {
      const { options } = build()
      // jsdom lays nothing out, so the viewport clamp needs a real width.
      Object.defineProperty(document.documentElement, 'clientWidth', {
        value: 1440,
        configurable: true,
      })
      const rect = { left: 300, top: 400, width: 200, bottom: 420 }
      const chart = {
        hoverPoint: { graphic: { element: { getBoundingClientRect: () => rect } } },
        pointer: { getChartPosition: () => ({ left: 100, top: 50 }) },
        scrollablePlotArea: { scrollingContainer: { scrollLeft: 120, scrollTop: 0 } },
      }
      const pos = options.tooltip.positioner.call({ chart }, 266, 180, {})
      // viewport x 267, y 212 → minus chart offset and scroll (Highcharts adds those back)
      expect(pos).toEqual({ x: 267 - 100 - 120, y: 212 - 50 })
    })

    it('flips the tooltip below a bar near the top of the viewport', () => {
      const { options } = build()
      const rect = { left: 300, top: 40, width: 200, bottom: 60 }
      const chart = {
        hoverPoint: { graphic: { element: { getBoundingClientRect: () => rect } } },
        pointer: { getChartPosition: () => ({ left: 0, top: 0 }) },
      }
      const pos = options.tooltip.positioner.call({ chart }, 266, 180, {})
      expect(pos.y).toBe(68)
    })

    it('falls back to the default placement without a hovered graphic', () => {
      const { options } = build()
      const getPosition = vi.fn(() => ({ x: 1, y: 2 }))
      const pos = options.tooltip.positioner.call({ chart: {}, getPosition }, 10, 10, {})
      expect(getPosition).toHaveBeenCalledWith(10, 10, {})
      expect(pos).toEqual({ x: 1, y: 2 })
    })

    it('labels a phase with its count, progress and overdue flag', () => {
      const html = labelFor(build().options, 'summary-s1')
      expect(html).toContain('3 items')
      expect(html).toContain('40%')
    })

    it('describes a bar in the tooltip', () => {
      const { options } = build()
      const html = options.tooltip.formatter.call({ point: { options: { rowKey: 'task-1' } } })
      expect(html).toContain('Kavita Rao')
      expect(html).toContain('High')
      expect(html).toContain('50% · Overdue')
    })

    it('labels a bar that runs past the window with its real end', () => {
      const { options } = build()
      const label = options.plotOptions.series.dataLabels.formatter.call({
        point: { options: { rowKey: 'task-2' } },
      })
      expect(label).toContain('→ Apr 4')
    })
  })

  it('escapes every html-significant character', () => {
    expect(escapeHtml(`<a href="x">'&'</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;'
    )
  })
})

describe('data label font', () => {
  it('reads the caption size from the theme token', () => {
    expect(build().options.plotOptions.series.dataLabels.style.fontSize).toBe('12px')
  })
})
