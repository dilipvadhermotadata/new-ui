<template>
  <HighchartComponent class="mini-progress-list w-full" :highcharts="hc" :options="chartOptions" />
</template>

<script setup>
import { computed } from 'vue'
import Highcharts from 'highcharts'
import HighchartComponent from '@components/chart/highchart.vue'
import { resolveCssVar } from '@/utils/color'

defineOptions({ name: 'MiniProgressList' })

const props = defineProps({
  // [{ label: String, count: Number, color: String }]
  rows: { type: Array, required: true },
})

const hc = computed(() => Highcharts)

// Resolved once: Highcharts writes these into SVG attributes and style strings,
// neither of which substitutes `var()`.
const LABEL_COLOR = resolveCssVar('var(--detail-text-secondary)')
const VALUE_COLOR = resolveCssVar('var(--detail-text)')
const TRACK_COLOR = resolveCssVar('var(--neutral-lightest)')
// Reference label column: an 8px dot + 6px gap + a 68px name.
const LABEL_WIDTH = 82
const LABEL_FONT = resolveCssVar('var(--text-sm)')
const VALUE_FONT = resolveCssVar('var(--text-body)')

// Each bar is its share of the whole, not of the biggest row — the reference
// measures 66/74 = 89.2% for Missing, so the largest bar stops short of the
// track end. The 1 floor keeps an all-zero breakdown from collapsing the axis.
const total = computed(() => props.rows.reduce((sum, r) => sum + (r.count || 0), 0) || 1)

// Highcharts sizes the right gutter from the value labels it has measured, so
// the counts hung over the card edge on a reflow into a narrower card. A fixed
// column reserves the room up front and, unlike a digit-derived width, keeps
// the track the same length whether a card reads 1 or 64. It only grows for
// counts too wide to fit, which no longer fit either way.
const VALUE_GUTTER = computed(() => {
  const digits = Math.max(...props.rows.map((r) => String(r.count || 0).length), 1)
  return Math.max(44, digits * 9 + 10)
})

const colorByLabel = computed(() =>
  Object.fromEntries(props.rows.map((r) => [r.label, resolveCssVar(r.color)]))
)

// A `linkedTo` axis does not inherit the categories it mirrors, so its label
// formatter is handed the tick index rather than the category name.
const rowAt = (ctx) => props.rows[typeof ctx.pos === 'number' ? ctx.pos : ctx.value]

const chartOptions = computed(() => ({
  chart: {
    type: 'bar',
    height: props.rows.length * 30 + 10,
    backgroundColor: 'transparent',
    spacing: [0, 0, 0, 0],
    marginRight: VALUE_GUTTER.value,
  },
  title: { text: null },
  credits: { enabled: false },
  exporting: { enabled: false },
  legend: { enabled: false },
  xAxis: [
    // Category side: the series colour as a dot, then the label. An axis label
    // has no marker of its own and Highcharts' SVG text supports only inline
    // styling (no box model), so a real round dot needs useHTML.
    {
      categories: props.rows.map((row) => row.label),
      lineWidth: 0,
      tickWidth: 0,
      labels: {
        useHTML: true,
        formatter() {
          const dot = `<span style="width:8px;height:8px;border-radius:9999px;flex-shrink:0;background:${colorByLabel.value[this.value]}"></span>`
          // Fixed width, so every label box is the same size. Highcharts
          // right-aligns a left-side axis against the plot edge; equal boxes
          // therefore share a left edge too, which is what lines the dots up.
          // Setting `align: 'left'` instead collapses the gutter Highcharts
          // reserves and the labels land on top of the bars.
          return `<span style="display:inline-flex;align-items:center;gap:6px;width:${LABEL_WIDTH}px;font-size:${LABEL_FONT};color:${LABEL_COLOR}">${dot}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${this.value}</span></span>`
        },
      },
    },
    // Value side: a linked mirror of the same axis on the right, so each count
    // sits in a fixed column rather than travelling with the end of its bar
    // (which is what dataLabels would do). Plain text, so no useHTML needed —
    // the styling all fits in `labels.style`.
    {
      linkedTo: 0,
      opposite: true,
      lineWidth: 0,
      tickWidth: 0,
      labels: {
        // Centred in the reserved column, so the gap either side of a count
        // stays put as its width changes.
        align: 'center',
        x: VALUE_GUTTER.value / 2,
        style: { fontSize: VALUE_FONT, fontWeight: '600', color: VALUE_COLOR },
        formatter() {
          return String(rowAt(this)?.count || 0)
        },
      },
    },
  ],
  yAxis: {
    visible: false,
    min: 0,
    max: total.value,
    // Highcharts otherwise rounds the axis out to the next whole tick, so a
    // 64-total card ended its track well short of a 1-total one sitting beside
    // it. Pinned to [0, total], every card's rail is the same length.
    startOnTick: false,
    endOnTick: false,
    minPadding: 0,
    maxPadding: 0,
  },
  // Static graphic, as the reference is: each count is already spelled out in
  // the axis column on the right.
  tooltip: { enabled: false },
  plotOptions: {
    bar: {
      // Both series occupy the same slot rather than sitting side by side —
      // this is what puts the value bar ON the track instead of beside it.
      grouping: false,
      // Fixed 8px rail, as the reference draws it — left to Highcharts the bars
      // divide up the plot height and render twice that. borderRadius is half
      // the thickness, which rounds the ends into a pill.
      pointWidth: 8,
      borderWidth: 0,
      // `where: 'all'` — Highcharts rounds only the bar's far end by default,
      // which left the start square and the short bars reading as tabs rather
      // than the reference's pills.
      borderRadius: { radius: 4, scope: 'point', where: 'all' },
      states: { hover: { enabled: false }, inactive: { opacity: 1 } },
    },
  },
  series: [
    {
      name: 'track',
      data: props.rows.map(() => total.value),
      color: TRACK_COLOR,
      enableMouseTracking: false,
      zIndex: 0,
    },
    {
      name: '',
      colorByPoint: true,
      // Callers pass design tokens; Highcharts writes these onto the SVG `fill`
      // attribute, where `var()` is not substituted.
      data: props.rows.map((row) => ({ y: row.count || 0, color: resolveCssVar(row.color) })),
      zIndex: 1,
    },
  ],
}))
</script>
