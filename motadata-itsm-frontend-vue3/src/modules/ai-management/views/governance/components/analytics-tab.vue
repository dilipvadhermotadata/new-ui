<template>
  <FlotoFixedView class="bg-neutral-lightest">
    <FlotoPageHeader class="px-4 dashboard-page-header">
      <template #after-title>
        <div class="inline-flex items-center">
          <small>
            {{ datetime(dataFilter.startDate) }} -
            {{ datetime(dataFilter.endDate) }}
          </small>
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                class="mx-2"
                :shadow="false"
                :aria-label="tc('filter')"
                @click="showTimeFilter = !showTimeFilter"
              >
                <MIcon name="filter" size="md" />
              </MButton>
            </template>
            {{ tc('filter') }}
          </MTooltip>
          <MTooltip>
            <template #trigger>
              <MButton
                shape="circle"
                variant="neutral-lighter"
                :shadow="false"
                class="mr-1"
                :aria-label="tc('refresh')"
                @click="handleRefresh"
              >
                <MIcon name="sync" size="md" />
              </MButton>
            </template>
            {{ tc('refresh') }}
          </MTooltip>
        </div>
      </template>
      <template #additional-rows>
        <FlotoExpand>
          <MCol v-if="showTimeFilter" :size="12" class="mb-1">
            <LocationTimePicker
              v-model="dataFilter"
              @change="handleFilterChanged"
              @close="showTimeFilter = false"
            />
          </MCol>
        </FlotoExpand>
      </template>
    </FlotoPageHeader>

    <!-- Content Area -->
    <FlotoScrollView>
      <div class="flex flex-1 flex-col py-2">
        <MRow :gutter="0">
          <MCol :size="12" class="mb-4">
            <GridLayout
              :key="layoutRefreshCount"
              :layout="gridLayout"
              class="dashboard-view-container"
              :col-num="12"
              :row-height="110"
              :is-draggable="false"
              :is-resizable="false"
              :is-mirrored="false"
              :margin="[8, 8]"
              :use-css-transforms="true"
              :auto-size="true"
            >
              <GridItem
                v-for="item in gridLayout"
                :key="item.i"
                :x="item.x"
                :y="item.y"
                :w="item.w"
                :h="item.h"
                :i="item.i"
              >
                <!-- KPI Card -->
                <FlotoContentLoader
                  v-if="item.type === 'kpi'"
                  :loading="loading"
                  skeleton="kpi"
                  class="h-full"
                  :class="{ 'kpi-skeleton-inset': loading }"
                >
                  <KpiView
                    :dashlet="{ name: item.name }"
                    :value="formatNumber(item.value)"
                    :filters="dataFilter"
                    :disabled="true"
                    :dashboard-can-manage="false"
                    :show-refresh="false"
                  />
                </FlotoContentLoader>

                <!-- Widget Card -->
                <div v-if="item.type === 'widget'" class="widget-card flex flex-col h-full">
                  <FlotoContentLoader :loading="loading" skeleton="chart" class="h-full">
                    <div class="flex flex-col h-full">
                      <div class="flex justify-between items-center mb-2">
                        <h5 class="mb-0 font-medium">{{ item.name }}</h5>
                      </div>
                      <MDivider class="!mt-1 mb-2" />
                      <div class="flex-1 min-h-0 w-full">
                        <ChartOptions
                          v-if="item.chartData"
                          :data="item.chartData.series"
                          :widget-type="item.visualizationType"
                          :widget="item"
                          :categories="item.chartData.categories"
                          :vertical="item.visualizationType === WidgetTypeConstants.VERTICAL_BAR"
                        >
                          <template #default="{ options }">
                            <Chart :options="options" class="h-full w-full" />
                          </template>
                        </ChartOptions>
                      </div>
                    </div>
                  </FlotoContentLoader>
                </div>
              </GridItem>
            </GridLayout>
          </MCol>
        </MRow>
      </div>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { GridLayout, GridItem } from 'vue-grid-layout-v3'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment-timezone'
import LocationTimePicker from '@/modules/dashboard/components/location-time-filter.vue'
import Chart from '@/components/chart/chart.vue'
import ChartOptions from '@/components/chart/options/chart-options.vue'
import { WidgetTypeConstants } from '@/components/chart/helper'
import buildChartSeries from '@/components/chart/chart-series-builder'
import datetime from '@/filters/datetime'
import { getAiDashboardDataApi } from '@/modules/ai-management/ai-management-api.js'
import KpiView from '@/modules/dashboard/components/view/kpi-view.vue'
import { formatNumber } from '@/modules/ai-management/utils'

defineOptions({
  name: 'GovernanceAnalyticsTab',
})

// Composables
const { tc } = useI18n()

// Reactive data
const layoutRefreshCount = ref(1)
const loading = ref(false)
const showTimeFilter = ref(false)

// Time filter data
const dataFilter = ref({
  timeType: 'today',
  autorefreshMin: 0,
  startDate: moment().startOf('day').unix() * 1000,
  endDate: moment().endOf('day').unix() * 1000,
})

// Analytics data
const analyticsData = ref({
  kpis: [],
  widgets: [],
})

const placeholderLayout = [
  { x: 0, y: 0, w: 2, h: 1, i: 'ph-kpi-1', type: 'kpi' },
  { x: 2, y: 0, w: 2, h: 1, i: 'ph-kpi-2', type: 'kpi' },
  { x: 4, y: 0, w: 2, h: 1, i: 'ph-kpi-3', type: 'kpi' },
  { x: 6, y: 0, w: 2, h: 1, i: 'ph-kpi-4', type: 'kpi' },
  { x: 8, y: 0, w: 2, h: 1, i: 'ph-kpi-5', type: 'kpi' },
  { x: 10, y: 0, w: 2, h: 1, i: 'ph-kpi-6', type: 'kpi' },
  { x: 0, y: 1, w: 6, h: 4, i: 'ph-widget-1', type: 'widget' },
  { x: 6, y: 1, w: 6, h: 4, i: 'ph-widget-2', type: 'widget' },
]

const gridLayout = computed(() => {
  const layout = []
  let currentY = 0

  // Render KPIs (6 in a row)
  if (analyticsData.value.kpis && analyticsData.value.kpis.length > 0) {
    analyticsData.value.kpis.forEach((kpi, index) => {
      layout.push({
        x: (index % 6) * 2,
        y: Math.floor(index / 6),
        w: 2,
        h: 1,
        i: `kpi-${kpi.id}`,
        type: 'kpi',
        name: kpi.name,
        value: kpi.value,
      })
    })
    currentY = Math.ceil(analyticsData.value.kpis.length / 6)
  }

  // Render Widgets
  if (analyticsData.value.widgets && analyticsData.value.widgets.length > 0) {
    analyticsData.value.widgets.forEach((widget, index) => {
      let visualizationType = WidgetTypeConstants.VERTICAL_BAR
      if (widget.visualizationType === 'line') {
        visualizationType = WidgetTypeConstants.LINE
      } else if (widget.visualizationType === 'bar') {
        visualizationType = WidgetTypeConstants.VERTICAL_BAR
      }

      layout.push({
        x: (index % 2) * 6,
        y: currentY + Math.floor(index / 2) * 4,
        w: 6,
        h: 4,
        i: `widget-${widget.id}`,
        type: 'widget',
        name: widget.name,
        visualizationType: visualizationType,
        chartData: widget.chartData ? buildChartSeries(widget.chartData, visualizationType) : null,
        // Preserve any existing widgetProperties from API,
        // but override tooltip formatter for this analytics view only
        widgetProperties: {
          ...(widget.widgetProperties || {}),
          chartOptions: {
            ...((widget.widgetProperties || {}).chartOptions || {}),
            tooltip: {
              ...(widget.widgetProperties?.chartOptions?.tooltip || {}),
              formatter: function () {
                const point = this.point || {}
                const category = point.category ?? point.name ?? ''
                const label = category ? `${category} : ` : ''
                return `${this.series.name} <b>${label}${this.y}</b><br />`
              },
            },
          },
        },
      })
    })
  }

  // Show placeholder skeleton layout while loading with no data
  if (loading.value && layout.length === 0) {
    return placeholderLayout
  }

  return layout
})

const handleFilterChanged = (newFilter) => {
  dataFilter.value = newFilter
  loadAnalyticsData()
}

const handleRefresh = () => {
  layoutRefreshCount.value++
  loadAnalyticsData()
}

const loadAnalyticsData = async () => {
  try {
    loading.value = true
    const response = await getAiDashboardDataApi(dataFilter.value)
    analyticsData.value = response
  } catch (error) {
  } finally {
    loading.value = false
  }
}

// Lifecycle
onMounted(() => {
  loadAnalyticsData()
})
</script>

<style scoped>
/* match the KPI cards' .widget-container inset (dashboard.less) */
.widget-card {
  padding: 0.5rem 1rem;
}

/* KpiView (and its .widget-container padding) is unmounted while loading */
.kpi-skeleton-inset {
  padding: 0.5rem 1rem;
}
</style>
