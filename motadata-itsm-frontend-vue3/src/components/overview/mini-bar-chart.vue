<template>
  <HighchartComponent class="mini-bar-chart" :highcharts="hc" :options="chartOptions" />
</template>

<script setup>
import { computed } from 'vue'
import Highcharts from 'highcharts'
import HighchartComponent from '@components/chart/highchart.vue'
import { resolveCssVar } from '@/utils/color'

defineOptions({ name: 'MiniBarChart' })

const LABEL_STYLE = {
  fontSize: resolveCssVar('var(--text-caption)'),
  color: resolveCssVar('var(--neutral-regular)'),
}

const props = defineProps({
  // [{ label: String, count: Number, color: String }]
  bars: { type: Array, required: true },
})

const hc = computed(() => Highcharts)

const chartOptions = computed(() => ({
  chart: {
    type: 'column',
    height: 90,
    backgroundColor: 'transparent',
    spacing: [8, 0, 0, 0],
  },
  title: { text: null },
  credits: { enabled: false },
  exporting: { enabled: false },
  legend: { enabled: false },
  xAxis: {
    categories: props.bars.map((bar) => bar.label),
    lineColor: resolveCssVar('var(--border-color-opacity)'),
    labels: { style: LABEL_STYLE },
  },
  // The reference draws a real value axis with gridlines; `visible: false` left
  // the bars floating with nothing to read them against.
  yAxis: {
    title: { text: null },
    min: 0,
    allowDecimals: false,
    gridLineColor: resolveCssVar('var(--border-color-opacity)'),
    labels: { style: LABEL_STYLE },
  },
  // Static graphic, as the reference is: every value is already printed as a
  // data label on its own bar, so a hover has nothing to add.
  tooltip: { enabled: false },
  plotOptions: {
    column: {
      borderRadius: 3,
      pointPadding: 0.2,
      groupPadding: 0.1,
      dataLabels: {
        enabled: true,
        style: { ...LABEL_STYLE, fontWeight: '600', textOutline: 'none' },
      },
      states: { hover: { enabled: false }, inactive: { opacity: 1 } },
    },
  },
  series: [
    {
      name: '',
      colorByPoint: true,
      // Callers pass design tokens; Highcharts writes these onto the SVG `fill`
      // attribute, where `var()` is not substituted.
      data: props.bars.map((bar) => ({ y: bar.count || 0, color: resolveCssVar(bar.color) })),
    },
  ],
}))
</script>

<style lang="less" scoped>
.mini-bar-chart {
  width: 100%;
}
</style>
