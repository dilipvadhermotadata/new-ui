<template>
  <MRow :gutter="0" :style="{ height: '300px' }">
    <MCol :size="6">
      <div
        class="pr-2 flex flex-col flex-1 min-h-0 h-full border-neutral-lighter border-r border-solid border-t-0 border-b-0 border-l-0"
      >
        <div class="widget-container flex flex-col flex-1 min-h-0">
          <MRow v-if="loading" class="flex-1">
            <MCol class="flex flex-col flex-1 items-center justify-center">
              <MIcon name="spinner-third" class="fa-spin text-primary" size="2x" />
            </MCol>
          </MRow>
          <template v-else>
            <div class="flex justify-between items-center">
              <div class="mr-1 min-w-0">
                <h5 class="text-ellipsis mb-0 font-normal">{{ widget.name }}</h5>
              </div>
              <div class="flex items-center justify-end">
                <MTooltip v-if="widget.description">
                  <template v-slot:trigger>
                    <a class="ml-2">
                      <MIcon class="text-primary" name="info-circle" />
                    </a>
                  </template>
                  {{ widget.description }}
                </MTooltip>
                <MDropdown ref="dropdownMenuRef">
                  <template v-slot:trigger>
                    <MButton
                      variant="transparent"
                      class="text-neutral"
                      :shadow="false"
                      shape="circle"
                    >
                      <MIcon name="ellipsis-v" size="lg" />
                    </MButton>
                  </template>
                  <template v-slot:menu>
                    <MMenu class="action-menu p-1-5">
                      <MMenuItem
                        v-for="option in visulizationTypeOptions"
                        :key="option.value"
                        @click="() => handleVisulizationTypeChange(option.value)"
                      >
                        <MIcon
                          v-if="typeof option.icon === 'string'"
                          :name="option.icon"
                          size="lg"
                          :class="{
                            'text-neutral-light': widget.visulizationType !== option.value,
                          }"
                        />
                        {{ option.text }}
                      </MMenuItem>
                    </MMenu>
                  </template>
                </MDropdown>
              </div>
            </div>
            <div v-if="!error && !noData" class="my-2 flex-1 min-h-0 w-full">
              <ChartOptions
                v-if="chartData"
                :key="widget.visulizationType"
                :data="chartData.series"
                :widget-type="widget.visulizationType"
                :widget="widget"
                :vertical="vertical"
                disable-data-point-click
                :categories="(chartData || {}).categories || []"
              >
                <template v-slot="{ options }">
                  <Chart
                    v-if="options.series.length"
                    :options="options"
                    class="flex-1 h-full w-full"
                  />
                  <div v-else class="flex flex-col flex-1 items-center justify-center">
                    <MLoader />
                    <h5>Building Chart...</h5>
                  </div>
                </template>
              </ChartOptions>
            </div>
            <div v-if="noData" class="no-data flex-1">
              <FlotoNoData size="small" class="h-100" />
            </div>
            <FlotoLoadError
              v-if="error"
              size="small"
              :message="
                error.response && error.response.status === 404
                  ? error.response.data.userMessage
                  : undefined
              "
              :authorization-error="error.response && error.response.status === 403"
            >
              <MButton v-if="error.response && error.response.status !== 404" @click="getData">
                {{ t('reload') }}
              </MButton>
            </FlotoLoadError>
          </template>
        </div>
      </div>
    </MCol>
    <!-- for overall response data -->
    <MCol v-if="questionInfo.type === 'overall'" :size="6" class="px-2">
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ widget.description }} </b>
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ tc('total_request', 2) }}: </b>
          {{ questionInfo.totalRequests }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('responded') }}: </b>
          {{ questionInfo.respondedRequests }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('notresponded') }}: </b>
          {{ questionInfo.notRespondedRequests }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('waiting_for_response') }}: </b>
          {{ questionInfo.waitingForResponse }}
        </div>
      </div>
    </MCol>
    <MCol v-else :size="6" class="px-2">
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ tc('question') }}: </b>
          {{ widget.description }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('overall_response') }}: </b>
          {{ questionInfo.totalRequests }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('question_answered') }}: </b>
          {{ questionInfo.respondedRequests }}
        </div>
      </div>
      <div class="flex flex-1 mb-2">
        <div>
          <b> {{ __tc('question_notanswered') }}: </b>
          {{ questionInfo.notRespondedRequests }}
        </div>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { WidgetTypeConstants } from '@/components/chart/helper'
import buildChartSeries from '@/components/chart/chart-series-builder'
import { getSurveyQuestionPreviewApi, updateQuestionWidgetApi } from '../user-survey-api'
import Chart from '@/components/chart/chart.vue'
import ChartOptions from '@/components/chart/options/chart-options.vue'

defineOptions({ name: 'QuestionWidgetView' })

const props = defineProps({
  dashlet: { type: Object, required: true },
  filters: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  isOutOfSync: { type: Boolean, default: false },
})

const { t, tc, __t, __tc } = useI18n()

const chartData = ref(null)
const widget = ref({})
const questionInfo = ref({})
const loading = ref(true)
const noData = ref(false)
const error = ref(null)
const dropdownMenuRef = ref(null)

const visulizationTypeOptions = [
  {
    icon: 'dashboard-pie-chart',
    value: 'pie',
    text: __t('pie-chart'),
  },
  {
    icon: 'dashboard-column-chart',
    value: 'column',
    text: __t('column-chart'),
  },
  {
    icon: 'dashboard-bar-chart',
    value: 'bar',
    text: __t('bar-chart'),
  },
]

const widgetType = computed(() => {
  return widget.value.visulizationType
})

const vertical = computed(() => {
  if ([WidgetTypeConstants.VERTICAL_BAR].indexOf(widgetType.value) >= 0) {
    return true
  }
  return false
})

function handleVisulizationTypeChange(type) {
  return updateQuestionWidgetApi(props.dashlet.id, type).then(() => {
    getData()
  })
}

function getData() {
  loading.value = true
  noData.value = false
  chartData.value = null
  error.value = null
  getSurveyQuestionPreviewApi(props.dashlet.id, props.filters)
    .then((data) => {
      loading.value = false
      widget.value = Object.freeze(data.widget)
      questionInfo.value = Object.freeze(data.questionInfo)
      nextTick(() => {
        if (data.data.noData) {
          noData.value = true
        } else {
          chartData.value = buildChartSeries(data.data, data.widget.visulizationType, {
            widgetId: data.widget.id,
          })
        }
      })
    })
    .catch((e) => {
      loading.value = false
      error.value = e
    })
}

watch(
  () => props.filters,
  () => {
    getData()
  }
)

watch(
  () => props.isOutOfSync,
  () => {
    if (props.isOutOfSync) {
      getData()
    }
  }
)

// created
if (widget.value.id !== props.dashlet.id) {
  getData()
}
</script>
