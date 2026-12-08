<template>
  <div class="h-full w-full flex bg-white p-4">
    <div v-if="data?.noData" class="flex flex-col flex-1">
      <FlotoNoData class="w-full">
        <template v-slot:message>
          {{ tc('no_data') }}
        </template>
      </FlotoNoData>
    </div>
    <ChartOptions
      v-else-if="data"
      :key="type"
      :data="data.series"
      :widget-type="type"
      :widget="widget"
      :vertical="vertical"
      :enable-export="false"
      :categories="(data || {}).categories || []"
      :y-categories="data.yCategories"
    >
      <template v-slot="{ options }">
        <Chart v-if="options.series.length" :options="options" class="flex-1 h-full w-full" />
        <div v-else class="flex flex-col flex-1 items-center justify-center">
          <MPlaceholder />
          <h5>Building Chart...</h5>
        </div>
      </template>
    </ChartOptions>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Chart from '@components/chart/chart.vue'
import ChartOptions from '@components/chart/options/chart-options.vue'
import buildChartSeries from '@components/chart/chart-series-builder.js'
import { getReportPreviewOnlyApi } from '@modules/reports/reports-api'
import { WidgetTypeConstants } from '@components/chart/helper.js'
import constants from '@constants'

defineOptions({ name: 'DashboardChartRender' })

const route = useRoute()
const { tc } = useI18n()

const type = ref(undefined)
const data = ref(undefined)
const widget = ref({})

const vertical = computed(() => {
  if ([WidgetTypeConstants.VERTICAL_BAR].indexOf(type.value) >= 0) {
    return true
  }
  return false
})

const getReportChart = (query) => {
  const requestedQuery = {
    ...query,
    ...(query.startDate ? { startDate: +query.startDate } : {}),
    ...(query.endDate ? { endDate: +query.endDate } : {}),
  }

  return getReportPreviewOnlyApi(constants.DASHBOARD, requestedQuery)
    .then((preview) => {
      type.value = query.chartType

      if (preview.noData) {
        data.value = preview
      } else {
        data.value = buildChartSeries(preview, type.value)
      }
    })
    .catch(() => {
      data.value = { noData: true }
    })
}

onMounted(() => {
  const query = route.query

  if (!query.moduleName || !query.token || !query.reportId) {
    throw new Error('Params moduleName, token, reportId is required')
  }

  getReportChart(query)
})
</script>
