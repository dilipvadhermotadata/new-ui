<template>
  <div class="rounded-lg card-shadow p-6 border border-neutral-lighter">
    <div class="text-secondary font-semibold text-lg mb-4">
      {{ t('patch_test_results_over_time') }}
    </div>
    <template v-if="hasData">
      <div id="patch-test-results-over-time-chart" class="chart-container"></div>
    </template>
    <FlotoNoData v-else />
  </div>
</template>

<script setup>
import { watch, nextTick, computed } from 'vue'
import Highcharts from 'highcharts'
import 'highcharts/highcharts-more'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchTestResultsOverTime' })

const props = defineProps({
  data: { type: Array, default: () => [] },
})

const { t } = useI18n()

// Every office carries the same execution-status points in the same order, so one stacked series
// per status is built by walking the first office's points.
const seriesPoints = computed(() => props.data?.[0]?.points || [])

const hasData = computed(() =>
  (props.data || []).some((item) => (item.points || []).some((point) => point.y > 0))
)

const chartSeries = computed(() =>
  seriesPoints.value.map((point) => ({
    name: point.name,
    color: point.color,
    data: props.data.map((item) => (item.points || []).find((p) => p.key === point.key)?.y || 0),
  }))
)

const formatNumber = (num) => {
  if (num === null || num === undefined) return '0'
  return Number(num).toLocaleString()
}

function createStackedBarChart() {
  if (!hasData.value) return

  const categories = props.data.map((item) => item.name)

  Highcharts.chart('patch-test-results-over-time-chart', {
    chart: {
      type: 'column',
      backgroundColor: 'transparent',
      animation: false,
      height: 400,
    },
    exporting: { enabled: false },
    navigation: { buttonOptions: { enabled: false } },
    credits: { enabled: false },
    title: { text: null },
    xAxis: {
      categories,
      labels: { style: { color: 'var(--text-color-common-primery)' } },
    },
    yAxis: {
      min: 0,
      title: { text: t('count') },
      labels: { style: { color: 'var(--text-color-common-primery)' } },
      gridLineColor: 'var(--border-color)',
    },
    tooltip: {
      enabled: true,
      shared: true,
      backgroundColor: 'var(--page-background-color)',
      borderColor: 'var(--border-color)',
      style: { color: 'var(--text-color-common-primery)' },
      borderRadius: 4,
      formatter() {
        const points = this.points || [this]
        let tooltip = `<b>${this.category}</b><br/>`
        points.forEach((point) => {
          tooltip += `<span style="color:${point.color}">${point.series.name}: <b>${formatNumber(point.y)}</b></span><br/>`
        })
        return tooltip
      },
    },
    legend: {
      enabled: true,
      align: 'center',
      verticalAlign: 'bottom',
      layout: 'horizontal',
      itemStyle: { color: 'var(--text-color-common-primery)' },
      symbolRadius: 3,
    },
    plotOptions: {
      column: {
        stacking: 'normal',
        animation: false,
        dataLabels: {
          enabled: false,
        },
        showInLegend: true,
        states: {
          hover: {
            enabled: false,
          },
          inactive: {
            opacity: 1,
          },
        },
      },
    },
    series: chartSeries.value,
  })
}

watch(
  () => props.data,
  () => {
    nextTick(createStackedBarChart)
  },
  { deep: true, immediate: true }
)
</script>

<style scoped>
.chart-container {
  width: 100%;
}
</style>
