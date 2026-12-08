<template>
  <!-- Keyed on the data: the wrapper only redraws on an options change, it does
       not apply them, so values that arrive after mount need a fresh chart. -->
  <HighchartComponent
    :key="sliceKey"
    class="mini-donut-chart"
    :highcharts="hc"
    :options="chartOptions"
  />
</template>

<script setup>
import { computed } from 'vue'
import Highcharts from 'highcharts'
import HighchartComponent from '@components/chart/highchart.vue'
import { resolveCssVar } from '@/utils/color'

defineOptions({ name: 'MiniDonutChart' })

const props = defineProps({
  // [{ value: Number, color: String }]
  values: { type: Array, required: true },
})

const hc = computed(() => Highcharts)

// Matches the reference's own 160px ring; the .ob-donut box in
// asset-overview.less is sized to agree with it.
const DIAMETER = 160

// An all-zero breakdown left Highcharts with an empty series, which drew no
// ring at all and fell back to its own "No data to display" label — clipped
// inside the chart box. A flat placeholder ring keeps the centre total readable.
const slices = computed(() => {
  // resolveCssVar: Highcharts writes these onto the SVG `fill` attribute, where
  // `var()` is not substituted.
  const real = props.values
    .filter((v) => v.value > 0)
    .map((v) => ({ y: v.value, color: resolveCssVar(v.color) }))
  if (real.length) return real
  return [{ y: 1, color: resolveCssVar('var(--neutral-lightest)') }]
})

const sliceKey = computed(() => slices.value.map((s) => `${s.y}:${s.color}`).join('|'))

const chartOptions = computed(() => ({
  chart: {
    type: 'pie',
    height: DIAMETER,
    width: DIAMETER,
    backgroundColor: 'transparent',
    spacing: [0, 0, 0, 0],
  },
  title: { text: null },
  credits: { enabled: false },
  exporting: { enabled: false },
  legend: { enabled: false },
  // The reference donut is a static graphic — the counts are already spelled
  // out in the legend beside it, so there is nothing a hover could add.
  tooltip: { enabled: false },
  plotOptions: {
    pie: {
      // Reference ring: r=40 at stroke-width 16 in a 100-unit box, i.e. a 96%
      // outer diameter with a 67% hole.
      size: '96%',
      innerSize: '67%',
      borderWidth: 0,
      // Highcharts 12 rounds pie corners by 3px by default, which bevels every
      // segment end and opens a gap between them; the reference ring is flat.
      borderRadius: 0,
      dataLabels: { enabled: false },
      enableMouseTracking: false,
      states: { hover: { enabled: false }, inactive: { opacity: 1 } },
    },
  },
  series: [
    {
      name: '',
      data: slices.value,
    },
  ],
}))
</script>

<style lang="less" scoped>
.mini-donut-chart {
  width: 100%;
  height: 100%;
}
</style>
