import { h, render } from 'vue'
import Highcharts from 'highcharts'
import { lucideRegistry } from '@ui/components/Icon/lucide-registry'
import { resolveCssVar } from '@/utils/color'
import {
  DAY_MS,
  PLAN_COLUMN_WIDTH,
  dayStart,
  nextDay,
  formatDay,
  toMoment,
  userTimezone,
} from './gantt-timeline'

export const ROW_HEIGHT = 60
export const HEADER_HEIGHT = 44
const TOOLTIP_GAP = 8
const INDENT = 14
const SUMMARY_BAR_WIDTH = 6
const TASK_BAR_WIDTH = 22

// The old chart's export menu, in its order.
export const EXPORT_MENU_ITEMS = [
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
]

// Highcharts writes colours into SVG attributes, where var() is never substituted.
const token = (name) => resolveCssVar(`var(${name})`)
const withAlpha = (color, alpha) => Highcharts.color(color).setOpacity(alpha).get('rgba')

export const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  )

const readTheme = () => ({
  text: token('--detail-text'),
  secondary: token('--detail-text-secondary'),
  faint: token('--detail-text-faint'),
  border: token('--detail-border'),
  soft: token('--detail-border-soft'),
  surface: token('--detail-surface'),
  page: token('--page-background-color'),
  primary: token('--primary'),
  red: token('--secondary-red'),
  yellow: token('--secondary-yellow'),
})

// Highcharts labels are HTML strings, so the glyph MIcon would show is rendered to markup here.
// Highcharts' sanitiser drops viewBox, so CSS scales the native 24px svg instead.
const iconMarkup = new Map()
const lucideIcon = (name, className) => {
  if (!iconMarkup.has(name)) {
    const host = document.createElement('div')
    if (lucideRegistry[name]) render(h(lucideRegistry[name], { size: 24 }), host)
    iconMarkup.set(name, host.innerHTML)
    render(null, host)
  }
  return `<span class="gantt-icon ${className}">${iconMarkup.get(name)}</span>`
}

const titleOf = (row) =>
  row.kind === 'summary' ? row.item.name : row.item.subject || row.item.name

const realEnd = (row) => (row.kind === 'milestone' ? row.start : row.endIncl)

/**
 * Highcharts Gantt options for the planning timeline. `rows` are the searched plan rows (ancestors
 * included), `timeline` the drawn window, `lookups` resolve status / priority / assignee per row,
 * `text` carries the translated strings, and `onOpen` / `onSelect` call back into Vue.
 */
export function buildGanttOptions({
  rows,
  timeline,
  lookups,
  text,
  onOpen,
  onSelect,
  nowMs,
  seriesName,
}) {
  const theme = readTheme()
  const byKey = new Map(rows.map((r) => [r.key, r]))
  const statusColor = (row) => (lookups.status(row) || {}).color
  const colorOf = (row) => {
    if (row.kind === 'milestone') return theme.yellow
    if (row.overdue) return theme.red
    // The colour picked on the task row wins, as it did on the old chart.
    return row.item.color || statusColor(row) || theme.primary
  }

  // The old chart's row name, which the data table and CSV/XLS still key their rows by.
  const exportName = (row) =>
    row.kind === 'summary'
      ? row.item.name
      : `${row.item.name}: ${row.item.subject || ''} (${lookups.assignee(row) || text.unassigned})`

  const dependencyOf = (row) =>
    (row.item.predecessors || []).map((id) => `task-${id}`).filter((key) => byKey.has(key))

  const toPoint = (row) => {
    const base = {
      id: row.key,
      parent: row.parentKey || undefined,
      name: exportName(row),
      rowKey: row.key,
    }
    // Per point: Gantt colours by point from the palette, which a series colour cannot override.
    if (row.kind === 'summary') {
      return {
        ...base,
        start: row.startMs,
        end: row.endMs,
        pointWidth: SUMMARY_BAR_WIDTH,
        color: withAlpha(theme.secondary, 0.5),
      }
    }
    const color = colorOf(row)
    if (row.kind === 'milestone') {
      return {
        ...base,
        start: row.startMs + DAY_MS / 2,
        milestone: true,
        color,
        dependency: dependencyOf(row),
      }
    }
    return {
      ...base,
      start: row.startMs,
      end: row.endMs,
      color: withAlpha(color, 0.25),
      completed: { amount: row.progress / 100, fill: color },
      dependency: dependencyOf(row),
    }
  }

  // Collapsing stays Highcharts' (clicking the label toggles it); its triangle is hidden by CSS
  // and this chevron turns on the label's collapsed class instead.
  // Task rows keep the slot empty when they have no children, so dots line up per level.
  const chevron = (hasChildren, keepSlot = false) => {
    if (hasChildren) return lucideIcon('chevron-down', 'gantt-pl__chevron')
    return keepSlot ? '<span class="gantt-icon"></span>' : ''
  }

  const planLabel = (row, hasChildren) => {
    if (!row) return ''
    if (row.kind === 'summary') {
      return `<div class="gantt-pl gantt-pl--summary" style="width:${PLAN_COLUMN_WIDTH - 40}px">
        ${chevron(hasChildren)}
        <span class="gantt-pl__name">${escapeHtml(row.item.name)}</span>
        ${row.overdue ? '<span class="gantt-pl__alert"></span>' : ''}
        <span class="gantt-pl__count">${escapeHtml(text.itemCount(row.childCount))}</span>
        <span class="gantt-pl__pct">${row.progress}%</span>
      </div>`
    }
    const color = colorOf(row)
    const width = PLAN_COLUMN_WIDTH - 60 - row.depth * INDENT
    const marker =
      row.kind === 'milestone'
        ? '<span class="gantt-pl__diamond"></span>'
        : `<span class="gantt-pl__dot" style="background:${color}"></span>`
    const overdue = row.overdue
      ? `<span class="gantt-pl__sep">·</span><span class="gantt-pl__overdue">${escapeHtml(text.overdue)}</span>`
      : ''
    const progress =
      row.kind === 'milestone' ? '' : `<span class="gantt-pl__pct">${row.progress}%</span>`
    const bar =
      row.kind === 'milestone'
        ? ''
        : `<span class="gantt-pl__track"><span style="width:${row.progress}%;background:${color}"></span></span>`
    return `<div class="gantt-pl" data-gantt-row="${escapeHtml(row.key)}" style="width:${width}px">
      <span class="gantt-pl__line">${chevron(hasChildren, true)}${marker}<span class="gantt-pl__name">${escapeHtml(titleOf(row))}</span></span>
      <span class="gantt-pl__meta"><span class="gantt-pl__id">${escapeHtml(row.item.name)}</span>${overdue}${progress}</span>
      ${bar}
    </div>`
  }

  const barLabel = (row) => {
    const sameDay = dayStart(row.start) === dayStart(row.endIncl)
    const range =
      row.kind === 'milestone' || sameDay
        ? formatDay(row.start)
        : `${formatDay(row.start)} – ${formatDay(row.endIncl)}`
    const cut =
      row.kind !== 'milestone' && row.endMs > timeline.endMs ? `  → ${formatDay(row.endIncl)}` : ''
    const dot = row.kind === 'milestone' ? '' : `<span style="color:${colorOf(row)}">●</span> `
    return `${dot}${range}${cut}`
  }

  const tipIcon = (row) =>
    row.kind === 'milestone'
      ? '<span class="gantt-tip__diamond"></span>'
      : lucideIcon(row.kind === 'summary' ? 'layers' : 'list-checks', 'gantt-tip__glyph')

  const tooltip = (row) => {
    const isSummary = row.kind === 'summary'
    const isMilestone = row.kind === 'milestone'
    const line = (label, value) =>
      `<div class="gantt-tip__row"><span class="gantt-tip__label">${escapeHtml(label)}</span><span class="gantt-tip__value">${value}</span></div>`
    const swatch = (entry) =>
      entry
        ? `<span class="gantt-tip__swatch" style="background:${entry.color || theme.faint}"></span>${escapeHtml(entry.name)}`
        : ''
    const status = lookups.status(row)
    const priority = lookups.priority(row)
    const assignee = lookups.assignee(row)
    const dates = isMilestone
      ? formatDay(row.start)
      : `${formatDay(row.start)} – ${formatDay(row.endIncl)}`
    return `<div class="gantt-tip">
      <div class="gantt-tip__head">
        <span class="gantt-tip__icon gantt-tip__icon--${row.kind}">${tipIcon(row)}</span>
        <div class="gantt-tip__titles">
          ${isSummary ? '' : `<div class="gantt-tip__id">${escapeHtml(row.item.name)}</div>`}
          <div class="gantt-tip__title">${escapeHtml(titleOf(row))}</div>
        </div>
      </div>
      <div class="gantt-tip__body">
        ${isSummary ? '' : line(text.assignee, assignee ? escapeHtml(assignee) : `<span class="gantt-tip__muted">${escapeHtml(text.unassigned)}</span>`)}
        ${!isSummary && status ? line(text.status, swatch(status)) : ''}
        ${!isSummary && priority ? line(text.priority, swatch(priority)) : ''}
        ${line(isMilestone ? text.date : text.startEnd, dates)}
        ${isMilestone ? '' : line(text.progress, `<span class="${row.overdue ? 'gantt-tip__overdue' : ''}">${row.progress}%${row.overdue ? ` · ${escapeHtml(text.overdue)}` : ''}</span>`)}
      </div>
    </div>`
  }

  const today = dayStart(nowMs)
  const showToday = today >= timeline.startMs && today <= timeline.lastDayMs
  const isQuarter = timeline.tickGrain === 'quarter'
  const tickPositions = isQuarter ? timeline.sundays : timeline.days

  const dayHeader = (ms) => {
    const m = toMoment(ms)
    const weekday = timeline.tickGrain === 'week' ? m.format('ddd') : m.format('dd').charAt(0)
    const isWeekend = m.day() === 0 || m.day() === 6
    const state = dayStart(ms) === today ? 'today' : isWeekend ? 'weekend' : ''
    return `<div class="gantt-day"><span class="gantt-day__name">${weekday}</span><span class="gantt-day__date gantt-day__date--${state || 'plain'}">${m.date()}</span></div>`
  }

  const dayText = (ms) => {
    const m = toMoment(ms)
    return isQuarter ? formatDay(ms) : `${m.format('dd').charAt(0)} ${m.date()}`
  }

  // Bars are drawn on whole days; the table and CSV/XLS give each task its real start and end.
  const byExportName = new Map(rows.map((r) => [exportName(r), r]))
  const restoreRealTimes = (event, chart) => {
    const format = chart.options.exporting?.csv?.dateFormat || '%Y-%m-%d %H:%M:%S'
    event.dataRows.forEach((dataRow) => {
      const row = byExportName.get(dataRow.name)
      if (!row) return
      dataRow[1] = chart.time.dateFormat(format, row.start)
      dataRow[2] = chart.time.dateFormat(format, realEnd(row))
    })
  }

  // A phase row is tinted across the plan column and the timeline. Painted per render, not as
  // plot bands: collapsing a phase moves every row below it.
  const paintPhaseRows = (chart) => {
    ;(chart.ganttPhaseBands || []).forEach((band) => band.destroy())
    const axis = chart.yAxis[0]
    const nodes = axis.treeGrid?.mapOfPosToGridNode || {}
    const fixed = chart.scrollablePlotArea?.fixedRenderer
    chart.ganttPhaseBands = (axis.tickPositions || []).flatMap((pos) => {
      const row = byKey.get(nodes[pos]?.id)
      if (row?.kind !== 'summary') return []
      const top = Math.round(Math.min(axis.toPixels(pos - 0.5), axis.toPixels(pos + 0.5)))
      const height = Math.round(Math.abs(axis.toPixels(pos + 0.5) - axis.toPixels(pos - 0.5)))
      const band = (renderer, x, width) =>
        renderer.rect(x, top, width, height).attr({ fill: theme.surface, zIndex: 0 }).add()
      return [
        band(chart.renderer, chart.plotLeft, chart.plotWidth),
        ...(fixed ? [band(fixed, 0, chart.plotLeft)] : [band(chart.renderer, 0, chart.plotLeft)]),
      ]
    })
  }

  // Full screen keeps the fixed row height otherwise, leaving most of the screen empty.
  const fitRowsToScreen = (chart) => {
    const count = rows.length || 1
    const height = Math.max(ROW_HEIGHT, Math.floor((window.screen.height - HEADER_HEIGHT) / count))
    chart.yAxis[0].update({ staticScale: height })
  }

  return {
    time: { timezone: userTimezone() },
    chart: {
      marginLeft: PLAN_COLUMN_WIDTH,
      spacing: [0, 0, 0, 0],
      backgroundColor: theme.page,
      style: { fontFamily: 'inherit' },
      // opacity 1: the fixed plan column must hide the bars scrolling beneath it.
      scrollablePlotArea: {
        minWidth: PLAN_COLUMN_WIDTH + timeline.timelineWidth,
        scrollPositionX: 0,
        opacity: 1,
      },
      zooming: { type: 'x' },
      events: {
        // Our own zoom state redraws the chart; Highcharts' built-in zoom stays out of it.
        selection(event) {
          const axis = event.xAxis && event.xAxis[0]
          if (axis) onSelect(axis.min, axis.max)
          return false
        },
        render() {
          const chart = this
          paintPhaseRows(chart)
          // The fixed plan column's mask is sized before the row-height pass settles the chart's
          // height, so it lags a render behind and the bottom rows bleed through once it grows.
          setTimeout(() => chart.container && chart.scrollablePlotArea?.applyFixed())
        },
        exportData(event) {
          restoreRealTimes(event, this)
        },
        // Only once the browser grants it: a refused request never fires fullscreenClose.
        fullscreenOpen() {
          const chart = this
          document.addEventListener(
            'fullscreenchange',
            () => document.fullscreenElement === chart.renderTo && fitRowsToScreen(chart),
            { once: true }
          )
        },
        fullscreenClose() {
          this.yAxis[0].update({ staticScale: ROW_HEIGHT })
        },
      },
    },
    title: { text: null },
    credits: { enabled: false },
    accessibility: { enabled: false },
    exporting: {
      enabled: true,
      sourceWidth: PLAN_COLUMN_WIDTH + timeline.timelineWidth,
      buttons: {
        // Kept but hidden (gantt-view's CSS) and opened from the Vue header: with no button,
        // Highcharts resets its listener list each redraw and leaks the menu's document handler.
        contextButton: {
          menuItems: EXPORT_MENU_ITEMS,
        },
      },
      // HTML labels cannot be drawn into an image; exports get the old chart's plain text.
      chartOptions: {
        xAxis: [
          {
            labels: {
              useHTML: false,
              formatter() {
                return dayText(this.value)
              },
            },
          },
        ],
        yAxis: {
          grid: {
            columns: [
              {
                title: { useHTML: false, text: seriesName || text.plan },
                labels: {
                  useHTML: false,
                  formatter() {
                    const node = this.axis.treeGrid?.mapOfPosToGridNode?.[this.pos]
                    const row = byKey.get(node && node.id)
                    return row ? exportName(row) : ''
                  },
                },
              },
            ],
          },
        },
      },
    },
    navigator: { enabled: false },
    scrollbar: { enabled: false },
    rangeSelector: { enabled: false },
    tooltip: {
      useHTML: true,
      // Its own layer: inside the chart the HTML day header and the fixed plan column paint over it.
      outside: true,
      className: 'gantt-tooltip',
      padding: 12,
      borderRadius: 8,
      borderColor: theme.border,
      backgroundColor: theme.page,
      shadow: { color: token('--neutral-shadow-light'), offsetY: 8, width: 12 },
      hideDelay: 50,
      formatter() {
        const row = byKey.get(this.point.options.rowKey)
        return row ? tooltip(row) : false
      },
      // Highcharts' own placement lands the card off the bar on this scrollable, outside-rendered
      // chart; anchor on the hovered bar's screen box and sit centred above it instead.
      positioner(width, height, point) {
        const rect = this.chart.hoverPoint?.graphic?.element?.getBoundingClientRect?.()
        if (!rect) return this.getPosition(width, height, point)
        const { left, top } = this.chart.pointer.getChartPosition()
        const { scrollLeft = 0, scrollTop = 0 } =
          this.chart.scrollablePlotArea?.scrollingContainer || {}
        const maxX = document.documentElement.clientWidth - width - TOOLTIP_GAP
        const x = Math.min(Math.max(rect.left + rect.width / 2 - width / 2, TOOLTIP_GAP), maxX)
        const fitsAbove = rect.top - height - TOOLTIP_GAP >= 0
        const y = fitsAbove ? rect.top - height - TOOLTIP_GAP : rect.bottom + TOOLTIP_GAP
        return {
          x: x + window.scrollX - left - scrollLeft,
          y: y + window.scrollY - top - scrollTop,
        }
      },
    },
    xAxis: [
      {
        type: 'datetime',
        min: timeline.startMs,
        max: timeline.endMs,
        tickPositioner: () => tickPositions,
        grid: { enabled: true, borderColor: theme.border, cellHeight: HEADER_HEIGHT },
        gridLineColor: theme.soft,
        gridLineWidth: 1,
        labels: {
          useHTML: true,
          align: isQuarter ? 'left' : 'center',
          x: isQuarter ? 8 : 0,
          formatter() {
            return isQuarter
              ? `<span class="gantt-week">${formatDay(this.value)}</span>`
              : dayHeader(this.value)
          },
        },
        plotBands: isQuarter
          ? []
          : timeline.days
              .filter((ms) => [0, 6].includes(toMoment(ms).day()))
              .map((ms) => ({ from: ms, to: nextDay(ms), color: theme.surface, zIndex: 0 })),
        plotLines: showToday
          ? [{ value: today + DAY_MS / 2, color: theme.primary, width: 1, zIndex: 3 }]
          : [],
      },
    ],
    yAxis: {
      type: 'treegrid',
      staticScale: ROW_HEIGHT,
      gridLineColor: theme.soft,
      grid: {
        borderColor: theme.border,
        columns: [
          {
            // Drawn by gantt-view in one row with the search icon, so the two line up.
            title: { text: '' },
            labels: {
              useHTML: true,
              indentation: INDENT,
              formatter() {
                const node = this.axis.treeGrid?.mapOfPosToGridNode?.[this.pos]
                return planLabel(byKey.get(node && node.id), node?.descendants > 0)
              },
            },
          },
        ],
      },
    },
    plotOptions: {
      series: {
        animation: false,
        borderRadius: 4,
        cursor: 'pointer',
        dataLabels: {
          enabled: true,
          useHTML: false,
          align: 'left',
          verticalAlign: 'bottom',
          inside: false,
          crop: false,
          overflow: 'allow',
          y: -18,
          style: {
            fontSize: token('--text-caption'),
            fontWeight: '500',
            color: theme.secondary,
            textOutline: 'none',
          },
          formatter() {
            const row = byKey.get(this.point.options.rowKey)
            return row && row.kind !== 'summary' ? barLabel(row) : ''
          },
        },
        point: {
          events: {
            click() {
              const row = byKey.get(this.options.rowKey)
              if (row && row.kind !== 'summary') onOpen(row)
            },
          },
        },
      },
    },
    // One series, as the old chart had: the data table and CSV get a single column set.
    series: [
      {
        name: seriesName || text.plan,
        pointWidth: TASK_BAR_WIDTH,
        data: rows.map(toPoint),
      },
    ],
  }
}
