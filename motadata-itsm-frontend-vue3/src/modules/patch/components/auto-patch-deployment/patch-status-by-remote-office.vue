<template>
  <div class="rounded-lg card-shadow p-6 border border-neutral-lighter">
    <div class="text-secondary font-semibold text-lg mb-4">
      {{ t('patch_status_by_remote_office') }}
    </div>
    <template v-if="hasData">
      <div id="remote-office-chart" class="chart-container"></div>
    </template>
    <FlotoNoData v-else />
  </div>
</template>

<script setup>
import { computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Highcharts from 'highcharts'
import 'highcharts/highcharts-more'

defineOptions({ name: 'PatchStatusByRemoteOffice' })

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

function createStackedBarChart() {
  if (!hasData.value) return

  const categories = props.data.map((item) => item.name)

  Highcharts.chart('remote-office-chart', {
    chart: {
      type: 'column',
      backgroundColor: 'transparent',
      height: 400,
      animation: false,
    },
    exporting: {
      enabled: false,
    },
    navigation: {
      buttonOptions: {
        enabled: false,
      },
    },
    credits: {
      enabled: false,
    },
    title: {
      text: null,
    },
    xAxis: {
      categories: categories,
      labels: {
        style: {
          color: 'var(--text-color-common-primery)',
        },
      },
    },
    yAxis: {
      min: 0,
      title: {
        text: 'Count',
      },
      labels: {
        style: {
          color: 'var(--text-color-common-primery)',
        },
      },
      gridLineColor: 'var(--border-color)',
    },
    tooltip: {
      enabled: true,
      backgroundColor: 'var(--page-background-color)',
      borderColor: 'var(--border-color)',
      style: { color: 'var(--text-color-common-primery)' },
      borderRadius: 4,
      formatter: function () {
        const points = this.points || [this]
        let tooltip = '<b>' + this.category + '</b><br/>'
        points.forEach((point) => {
          tooltip +=
            '<span style="color:' +
            point.color +
            '">' +
            point.series.name +
            ': <b>' +
            point.y +
            '</b><br/></span></br> '
        })
        return tooltip
      },
      shared: true,
    },
    legend: {
      enabled: true,
      align: 'center',
      verticalAlign: 'bottom',
      layout: 'horizontal',
      itemStyle: { color: 'var(--page-text-color)' },
      itemMarginBottom: 4,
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
            brightness: 0,
            opacity: 1,
            borderColor: null,
            animation: false,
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
