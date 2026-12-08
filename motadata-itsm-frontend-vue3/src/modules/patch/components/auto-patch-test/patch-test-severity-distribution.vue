<template>
  <div class="rounded-lg card-shadow p-6 border border-neutral-lighter">
    <div class="text-secondary font-semibold text-lg mb-4">
      {{ t('patch_test_severity_distribution') }}
    </div>
    <template v-if="hasData">
      <div id="patch-test-severity-distribution-chart" class="chart-container" />
    </template>
    <FlotoNoData v-else />
  </div>
</template>

<script setup>
import { watch, nextTick, computed } from 'vue'
import Highcharts from 'highcharts'
import 'highcharts/highcharts-more'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'PatchTestSeverityDistribution' })

const props = defineProps({
  data: { type: Array, default: () => [] },
})

const { t } = useI18n()

const hasData = computed(() => {
  if (!props.data || props.data.length === 0) return false
  // Check if all values are 0
  return props.data.some((item) => item.y > 0)
})

const renderChart = () => {
  if (!hasData.value) return
  Highcharts.chart('patch-test-severity-distribution-chart', {
    chart: {
      type: 'pie',
      backgroundColor: 'transparent',
      height: 300,
    },
    exporting: { enabled: false },
    navigation: { buttonOptions: { enabled: false } },
    credits: { enabled: false },
    title: { text: null },
    tooltip: {
      enabled: true,
      backgroundColor: 'var(--page-background-color)',
      borderColor: 'var(--border-color)',
      style: { color: 'var(--text-color-common-primery)' },
      borderRadius: 4,
      formatter: function () {
        return `${this.point.name}: <b>${Number(this.point.y).toLocaleString()}</b>`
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
      pie: {
        innerSize: '60%',
        dataLabels: { enabled: false },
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
    series: [
      {
        name: t('patch_test_severity_distribution'),
        data: props.data,
      },
    ],
  })
}

watch(
  () => props.data,
  () => {
    nextTick(renderChart)
  },
  { deep: true, immediate: true }
)
</script>

<style scoped>
.chart-container {
  width: 100%;
}
</style>
