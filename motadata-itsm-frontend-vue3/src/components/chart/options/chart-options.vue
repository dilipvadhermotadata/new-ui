<script setup>
// AIDEV-NOTE: Migrated from Vue 2 - 2025-01-24
// Original: Vue 2 Options API component
// Changes: Converted to Composition API with script setup
// Verified: Props, emits, computed properties, and methods preserved

import { computed } from 'vue'
import Moment from 'moment'
import Merge from 'lodash/merge'
import getChartCommonOptions, { pointPercentage } from './chart-common-options'
import { WidgetTypeConstants, FontSizeMap } from '@components/chart/helper'
import { downloadWidgetApi } from '@src/modules/dashboard/dashboard-api.js'

// Props definition
const props = defineProps({
  widgetType: { type: String, default: 'line' },
  height: { type: Number, default: undefined },
  isAvailabilityChart: { type: Boolean, default: false },
  vertical: { type: Boolean, default: false },
  stacked: { type: Boolean, default: false },
  dateTime: { type: Boolean, default: false },
  categories: { type: Array, default: undefined },
  chartType: { type: String, default: 'line' },
  unit: { type: String, default: undefined },
  enableLegend: { type: Boolean, default: false },
  disableDataPointClick: { type: Boolean, default: false },
  // eslint-disable-next-line
  enableDataLabels: { type: Boolean, default: true },
  maxY: { type: Number, default: undefined },
  hideXAxis: { type: Boolean, default: false },
  legendOptions: {
    type: Object,
    default() {
      return {}
    },
  },
  // eslint-disable-next-line
  useInstanceInTooltip: { type: Boolean, default: true },
  // eslint-disable-next-line
  enableExport: { type: Boolean, default: true },
  data: {
    type: [Array, Object],
    required: true,
  },
  additionalSeries: {
    type: [Array, Object],
    default() {
      return []
    },
  },
  widget: {
    type: Object,
    default() {
      return {
        widgetProperties: {},
      }
    },
  },
  // eslint-disable-next-line
  allowDecimal: { type: Boolean, default: true },
  alertSeries: { type: [Array, Object], default: undefined },
  pieInnerSize: { type: String, default: undefined },
  // heatmap rows; columns come from `categories`
  yCategories: { type: Array, default: undefined },
  markOutsideRange: { type: Boolean, default: false },
  // eslint-disable-next-line
  serverSideZoom: { type: Boolean, default: true },
  filters: {
    type: Object,
    default() {
      return {}
    },
  },
  enabledCustomDownload: { type: Boolean, default: false },
  // Optional formatting context; avoid Vue warnings when accessed in options
  timezone: { type: String, default: undefined },
  dateFormat: { type: String, default: 'YYYY-MM-DD' },
})

// Emits definition
const emit = defineEmits(['downloadXLS', 'downloadCSV'])

// Computed properties
const appliedChartType = computed(() => {
  const widgetType = props.widgetType
  if (widgetType === WidgetTypeConstants.STACKED_COLUMN) {
    return 'column'
  } else if (widgetType === WidgetTypeConstants.GROUPED_BAR) {
    return 'bar'
  } else if (widgetType === WidgetTypeConstants.HEAT_MAP) {
    return 'heatmap'
  } else if ([WidgetTypeConstants.PIE, WidgetTypeConstants.DONUT].indexOf(widgetType) >= 0) {
    return 'pie'
  } else if ([WidgetTypeConstants.LINE, WidgetTypeConstants.MULTI_LINE].indexOf(widgetType) >= 0) {
    return 'spline'
  }
  if (
    [
      WidgetTypeConstants.STACKED_VERTICAL_BAR,
      WidgetTypeConstants.VERTICAL_BAR,
      WidgetTypeConstants.STACKED_HORIZONTAL_BAR,
      WidgetTypeConstants.HORIZONTAL_BAR,
      WidgetTypeConstants.HORIZONTAL,
    ].indexOf(widgetType) >= 0
  ) {
    return props.vertical ? 'column' : 'bar'
  } else if (widgetType === WidgetTypeConstants.STACKED_AREA) {
    return 'areaspline'
  } else if (widgetType === WidgetTypeConstants.SANKEY) {
    return 'sankey'
  } else if (widgetType === WidgetTypeConstants.STACKED_LINE) {
    return 'spline'
  } else if (widgetType === WidgetTypeConstants.AREA) {
    return 'areaspline'
  }
  if (props.chartType === 'line') {
    return 'spline'
  } else if (props.chartType === 'area') {
    return 'areaspline'
  }
  return props.chartType
})

const options = computed(() => {
  const isStacked = props.stacked || props.widgetType === WidgetTypeConstants.STACKED_COLUMN
  const isHeatmap = appliedChartType.value === 'heatmap'
  const pieInnerSize =
    props.pieInnerSize || (props.widgetType === WidgetTypeConstants.DONUT ? '60%' : undefined)
  const categories = props.categories
  const height = props.height
  const dateTime = props.dateTime
  const labelProperty = (props.widget.widgetProperties || {}).labelProperty || {}
  const chartOptions = (props.widget.widgetProperties || {}).chartOptions || {}
  const unit = props.unit
  const allowDecimal = props.allowDecimal
  const enableLegend = props.enableLegend
  const disableDataPointClick = props.disableDataPointClick
  const enableDataLabels = props.enableDataLabels
  const enableExport = props.enableExport
  const hideXAxis = props.hideXAxis
  let data = props.data || []
  // stacked labels sit inside the segments, where a rotated label is taller than the
  // segment and collides with the one above it
  const hasRotatedLabels = enableDataLabels && appliedChartType.value === 'column' && !isStacked
  const options = getChartCommonOptions(
    [
      ...data,
      ...(props.additionalSeries && Array.isArray(props.additionalSeries)
        ? props.additionalSeries
        : [props.additionalSeries]),
    ],
    props.widget.widgetProperties,
    {
      hasDateTime: dateTime,
      timezone: props.timezone,
      dateFormat: props.dateFormat,
      serverSideZoom: props.serverSideZoom,
      unit: props.unit,
      useInstanceInTooltip: props.useInstanceInTooltip,
      // with labels off, the share they would print moves into the tooltip
      percentInTooltip: !enableDataLabels,
    }
  )
  const appliedOptions = Merge(options, {
    chart: {
      type: appliedChartType.value,
      ...(dateTime ? { zoomType: 'x' } : {}),
      ...(height ? { height } : {}),
    },
    ...(props.widget?.showLegend === false
      ? { legend: { enabled: false } }
      : enableLegend
        ? {
            legend: {
              enabled: true,
              verticalAlign: 'bottom',
              ...props.legendOptions,
            },
          }
        : {}),
    xAxis: {
      ...(categories && !dateTime
        ? {
            categories,
          }
        : {}),
      ...(dateTime
        ? {
            type: 'datetime',
          }
        : {}),
      ...(!isNaN(labelProperty.rotation)
        ? {
            labels: {
              rotation: +labelProperty.rotation,
            },
          }
        : {}),
      ...(hideXAxis
        ? {
            visible: false,
          }
        : {}),
    },
    yAxis: {
      ...(unit
        ? {
            labels: {
              format: `{value} ${unit || ''}`,
            },
          }
        : {}),
      ...(props.maxY
        ? {
            max: props.maxY,
          }
        : {}),
      ...(allowDecimal
        ? {
            allowDecimal: allowDecimal,
          }
        : {}),
    },
    plotOptions: {
      series: {
        centerInCategory: true,
        ...(isStacked ? { stacking: 'normal' } : {}),
        ...(['bar', 'column'].includes(appliedChartType.value)
          ? {
              minPointLength: appliedChartType.value === 'bar' ? 2 : 1,
            }
          : {}),
        ...(enableDataLabels
          ? {
              dataLabels: {
                enabled: true,
                filter: { operator: '>', property: 'y', value: 0 },
                // vertical labels so adjacent columns don't collide. Highcharts never
                // justifies a rotated label back into the plot, so crop would drop the
                // tallest column's label entirely. allowOverlap because the rotated
                // bounding box is wider than the text: adjacent columns overlap it by a
                // pixel or two on narrow charts and Highcharts drops one of the labels.
                ...(hasRotatedLabels
                  ? { rotation: -90, y: -6, crop: false, overflow: 'allow', allowOverlap: true }
                  : {}),
                formatter: function () {
                  const index = this.point.index
                  const formattedValues = this.point.series.userOptions.formattedValues
                  const value =
                    formattedValues && formattedValues.length
                      ? formattedValues[index]
                      : this.point.y
                  return `${value} (${pointPercentage(this.point).toFixed(1)}%)`
                },
              },
            }
          : {}),
        point: {
          events: {
            ...(disableDataPointClick
              ? {
                  click: null,
                }
              : {}),
            mouseOver: function (event) {
              if (Array.isArray(event.target.series.options.isOutOfRange)) {
                if (event.target.series.options.isOutOfRange[event.target.index]) {
                  event.target.update({ color: 'var(--secondary-red)' })
                } else {
                  event.target.update({ color: event.target.series.color })
                }
              }
            },
          },
        },
      },
      areasplinerange: {
        marker: {
          enabled: true,
        },
      },
      pie: {
        allowPointSelect: true,
        cursor: 'pointer',
        ...(pieInnerSize ? { innerSize: pieInnerSize } : {}),
        dataLabels: {
          enabled: enableDataLabels,
          formatter: function () {
            const index = this.point.index
            const formattedValues = this.point.series.userOptions.formattedValues
            const value =
              formattedValues && formattedValues.length ? formattedValues[index] : this.point.y
            const percentage = this.point.percentage.toFixed(1)
            return `${this.point.name}: ${value} (${percentage}%)`
          },
          rotation: isNaN(labelProperty.rotation) ? 0 : labelProperty.rotation,
          style: {
            fontWeight: 'normal',
            fontSize: FontSizeMap['small'],
            ...(labelProperty.ellipsisEnabled
              ? {
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                }
              : {}),
          },
        },
        showInLegend: true,
      },
    },
    // cells carry `value`, not `y`: the shared label/tooltip formatters read the wrong number
    ...(isHeatmap
      ? {
          yAxis: { categories: props.yCategories || [], title: { text: undefined } },
          colorAxis: { min: 0, minColor: '#e6f5f3', maxColor: '#0d9488' },
          plotOptions: {
            heatmap: {
              borderWidth: 1,
              borderColor: 'var(--page-background-color)',
              dataLabels: {
                enabled: enableDataLabels,
                formatter: function () {
                  return this.point.value
                },
              },
            },
          },
          tooltip: {
            formatter: function () {
              const row = (props.yCategories || [])[this.point.y]
              return `${this.point.category}<br/>${row}: <b>${this.point.value}</b>`
            },
          },
        }
      : {}),
    ...(enableExport
      ? {
          exporting: {
            enabled: true,
            fallbackToExportServer: false,
            // TODO: need to handle error fallback here !!
            filename: props.widget.name,
            ...(props.enabledCustomDownload
              ? {
                  menuItemDefinitions: {
                    downloadXLS: {
                      textKey: 'downloadXLS',
                      onclick: () => downloadWidget('excel', 'xlsx'),
                    },
                    downloadCSV: {
                      textKey: 'downloadCSV',
                      onclick: () => downloadWidget('csv', 'csv'),
                    },
                  },
                }
              : {}),
          },
        }
      : // Highcharts turns the context button on by default once the module is imported,
        // so opting out has to be said explicitly. API methods stay available either way.
        { exporting: { enabled: false } }),
  })
  return Merge(appliedOptions, chartOptions)
})

// Methods
const downloadWidget = (type, extension) => {
  return downloadWidgetApi(props.filters, props.widget.id, type).then((data) => {
    import('file-saver').then((FS) =>
      FS.saveAs(
        data,
        `${props.widget.name}-${Moment().format('ddd_MMM_DD_YYYY_hhmmA')}.${extension}`
      )
    )
    return data
  })
}

// Render function - Vue 3 uses slots differently
// This component provides options to its children via slots
// The render function is replaced by the template or slot usage
</script>

<template>
  <slot :options="options" />
</template>
