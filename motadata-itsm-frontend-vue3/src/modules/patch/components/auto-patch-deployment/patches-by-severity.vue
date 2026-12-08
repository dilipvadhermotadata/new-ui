<template>
  <div class="rounded-lg card-shadow p-6 border border-neutral-lighter">
    <div class="flex items-center justify-between mb-4">
      <div class="text-secondary font-semibold text-lg">
        {{ t('patches_by_severity') }}
      </div>
    </div>
    <template v-if="hasData">
      <div id="severity-chart" class="chart-container" />
    </template>
    <FlotoNoData v-else />
  </div>
</template>

<script setup>
import { computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Highcharts from 'highcharts'
import 'highcharts/highcharts-more'

defineOptions({ name: 'PatchesBySeverity' })

const props = defineProps({
  data: { type: Array, default: () => [] },
})

const { t } = useI18n()

const hasData = computed(() => {
  if (!props.data || props.data.length === 0) return false
  return props.data.some((item) => item.y > 0)
})

function createDonutChart() {
  if (!hasData.value) return

  const existingChart = Highcharts.charts.find(
    (chart) => chart && chart.renderTo && chart.renderTo.id === 'severity-chart'
  )
  if (existingChart) {
    existingChart.destroy()
  }

  Highcharts.chart('severity-chart', {
    chart: {
      type: 'pie',
      backgroundColor: 'transparent',
      height: 300,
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
    tooltip: {
      enabled: true,
      backgroundColor: 'var(--page-background-color)',
      borderColor: 'var(--border-color)',
      style: { color: 'var(--text-color-common-primery)' },
      borderRadius: 4,
      formatter: function () {
        return this.point.name + ': <b>' + this.point.y + '</b>'
      },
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
      pie: {
        innerSize: '60%',
        dataLabels: {
          enabled: false,
        },
        showInLegend: true,
        minSize: 0,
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
    series: [
      {
        name: t('patches_by_severity'),
        data: props.data,
      },
    ],
  })
}

watch(
  () => props.data,
  () => {
    nextTick(createDonutChart)
  },
  { deep: true, immediate: true }
)
</script>

<style scoped>
.chart-container {
  width: 100%;
}
</style>
