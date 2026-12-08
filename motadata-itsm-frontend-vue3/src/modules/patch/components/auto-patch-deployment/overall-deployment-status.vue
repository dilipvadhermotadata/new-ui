<template>
  <div class="rounded-lg card-shadow p-6 border border-neutral-lighter">
    <div class="text-secondary font-semibold text-lg mb-4">
      {{ t('overall_deployment_status') }}
    </div>
    <template v-if="hasData">
      <div id="overall-deployment-chart" class="chart-container" />
    </template>
    <FlotoNoData v-else />
  </div>
</template>

<script setup>
import { computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Highcharts from 'highcharts'
import 'highcharts/highcharts-more'

defineOptions({ name: 'OverallDeploymentStatus' })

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

  Highcharts.chart('overall-deployment-chart', {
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
        name: t('overall_deployment_status'),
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
