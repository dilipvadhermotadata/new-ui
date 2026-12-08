<template>
  <MModal
    :open="isDrawerOpen"
    :width="width"
    overlay-class-name="scrollable-modal hide-header"
    :z-index="10002"
    :mask-style="{ zIndex: 10001 }"
    @hide="isDrawerOpen = false"
  >
    <template v-slot:title>
      {{ tc('Chart') }}
    </template>
    <template v-slot:trigger>
      <span />
    </template>
    <div class="!flex flex-col min-w-0">
      <div class="inline-flex items-center justify-end">
        <small>
          {{ datetime(dataFilter.startDate) }} -
          {{ datetime(dataFilter.endDate) }}
        </small>
        <MButton
          shape="circle"
          variant="transparent"
          :shadow="false"
          @click="showTimeFilter = !showTimeFilter"
        >
          <MIcon name="filter" />
        </MButton>
      </div>
      <FlotoExpand class="min-w-0">
        <MCol v-if="showTimeFilter" :size="12" class="mb-1 px-2">
          <ChartTimeFilter
            v-model="dataFilter"
            @change="handleDataFilterChange"
            @close="showTimeFilter = false"
          />
        </MCol>
      </FlotoExpand>
      <MRow>
        <MCol>
          <ChartOptions
            v-if="data"
            :key="renderCount"
            date-time
            hide-x-axis
            :data="data.series"
            widget-type="line"
            :widget="{ name: 'chart', hasDateTime: true }"
            :enable-export="false"
          >
            <template v-slot="{ options }">
              <Chart
                v-if="options.series.length"
                :options="{
                  ...options,
                  yAxis: {
                    labels: {
                      format: `{value} ${chartDetails.isMemory ? tc('mb') : '%'}`,
                    },
                    title: {
                      text: chartDetails.isMemory ? tc('value_in_mb') : tc('value_in_percent'),
                    },
                  },
                  plotOptions: {
                    series: {
                      dataLabels: {
                        allowOverlap: false,
                        enabled: true,
                        color: 'var(--page-text-color)',
                        shadow: false,
                        style: {
                          fontWeight: 'normal',
                          textOutline: 'none',
                        },
                        format: `{y} ${chartDetails.isMemory ? tc('mb') : '%'}`,
                        filter: { operator: '>', property: 'y', value: 0 },
                      },
                    },
                  },
                }"
                class="flex-1 h-full w-full"
              />
              <div v-else class="flex flex-col flex-1 items-center justify-center">
                <MLoader />
                <h5>Building Chart...</h5>
              </div>
            </template>
          </ChartOptions>
        </MCol>
      </MRow>
    </div>
    <template v-slot:footer>
      <MButton id="done-btn" outline class="mx-1" @click="isDrawerOpen = false">
        {{ t('done') }}
      </MButton>
    </template>
  </MModal>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import Moment from 'moment'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import Chart from '@components/chart/chart.vue'
import ChartOptions from '@components/chart/options/chart-options.vue'
import { getApplicationStabilityMonitoringChartApi } from '../../api/application-stability-monitoring'
import ChartTimeFilter from './chart-time-filter.vue'

defineOptions({ name: 'ChartDetailsDrawer' })

const props = defineProps({
  chartDetails: { type: Object, default: undefined },
})

const { t, tc } = useI18n()

const width = window.innerWidth - 500
const renderCount = ref(1)
const data = ref(undefined)
const isDrawerOpen = ref(false)
const showTimeFilter = ref(false)
const dataFilter = ref({
  timeType: 'today',
  startDate: Moment().startOf('day').unix() * 1000,
  endDate: Moment().endOf('day').unix() * 1000,
})

watch(
  () => props.chartDetails,
  () => {
    fetchData()
  }
)

function handleDataFilterChange($event) {
  dataFilter.value = $event
  nextTick(() => {
    fetchData()
  })
}

function fetchData() {
  return getApplicationStabilityMonitoringChartApi(
    props.chartDetails.systemMonitoringType,
    dataFilter.value
  ).then(({ objectList }) => {
    isDrawerOpen.value = true
    const seriesData = []
    if (props.chartDetails.systemMonitoringType === 'serviceops') {
      if (
        (props.chartDetails.field === 'memoryPercentage' ||
          props.chartDetails.field === 'cpuPercentage') &&
        props.chartDetails.serviceType
      ) {
        objectList.forEach((i) => {
          const value = (i.services.find((s) => s.name === props.chartDetails.serviceType) || {})[
            props.chartDetails.field
          ]
          seriesData.push(Array.of(i.createdTime, value))
        })
      } else {
        if (props.chartDetails.isMemory) {
          objectList.forEach((i) => {
            seriesData.push(
              Array.of(
                i.createdTime,
                +(i.serverProperties[props.chartDetails.field] / (1000 * 1000)).toFixed(2)
              )
            )
          })
        } else {
          objectList.forEach((i) => {
            seriesData.push(Array.of(i.createdTime, i.serverProperties[props.chartDetails.field]))
          })
        }
      }
    }
    data.value = {
      series: [
        {
          type: 'area',
          name: tc(props.chartDetails.field),
          data: seriesData,
        },
      ],
    }
    renderCount.value++
  })
}
</script>
