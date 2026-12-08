<template>
  <div class="h-full w-full flex bg-white p-4">
    <div v-if="noData" class="flex flex-col flex-1">
      <FlotoNoData class="w-full">
        <template v-slot:message>
          {{ tc('no_chart_data') }}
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
import { getSurveyRespondePreviewOnlyApi } from '@modules/user-survey/user-survey-api'
import { WidgetTypeConstants } from '@components/chart/helper.js'

defineOptions({ name: 'SurveyResponseChartRender' })

const route = useRoute()
const { tc } = useI18n()

const type = ref(undefined)
const data = ref(undefined)
const noData = ref(false)
const widget = ref({})

const vertical = computed(() => {
  if ([WidgetTypeConstants.VERTICAL_BAR].indexOf(type.value) >= 0) {
    return true
  }
  return false
})

const getQuestionChart = (query) => {
  return getSurveyRespondePreviewOnlyApi(query)
    .then((response) => {
      noData.value = response.data.noData
      widget.value = Object.freeze(response.widget)
      type.value = query.chartType

      data.value = buildChartSeries(response.data, type.value, {
        widgetId: response.widget.id,
      })
    })
    .catch(() => {
      noData.value = true
    })
}

onMounted(() => {
  const query = route.query

  if (!query.token || !query.widgetId) {
    throw new Error('Params token, widgetId is required')
  }

  getQuestionChart(query)
})
</script>
