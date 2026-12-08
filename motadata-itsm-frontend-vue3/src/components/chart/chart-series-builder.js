// import SortBy from 'lodash/sortBy'
import 'moment-timezone'
import { WidgetTypeConstants } from '@components/chart/helper'

/**
 *
 * Sample
 * [
 * {'ping.latency.min.last': 2.1, 'object.ip': '172.1.1.1', interval: 122221220}
 * {'ping.latency.min.last': 2.0, 'object.ip': '172.1.1.1', interval: 122221250}
 * {'ping.latency.min.last': 2.3, 'object.ip': '172.1.1.2', interval: 122221250}
 * ]
 *
 * here interval is millisecond
 */

// async function getTimezone() {
//   return 'Asia/Calcutta'
// }

export default function buildChartSeries(
  result,
  chartType,
  additionalOptions = {},
  isHistorical = false
) {
  if (isHistorical) {
    return buildCategoriesedChartSeries(result, chartType, additionalOptions)
  }
  return buildCategoriesedChartSeries(result, chartType, additionalOptions)
}

/**
 * build topN results for categories
 */
function buildCategoriesedChartSeries(result, chartType, additionalOptions) {
  if (chartType === WidgetTypeConstants.HEAT_MAP) {
    return buildHeatmapSeries(result, additionalOptions)
  }
  if (chartType === WidgetTypeConstants.PIE || chartType === WidgetTypeConstants.DONUT) {
    const series = result.yAxis.datasets.map((item) => {
      return {
        ...item,
        name: item.title,
        widgetId: additionalOptions.widgetId,
        data: item.values.map((item, index) => ({
          name: result.xAxis.keys[index],
          y: item,
        })),
      }
    })
    return { series, categories: result.xAxis.keys }
  }
  const series = result.yAxis.datasets.map((item) => {
    return {
      qualifications: item.qualifications,
      name: item.title,
      widgetId: additionalOptions.widgetId,
      data: item.values.map((i, index) => ({
        y: i,
        // color: result.xAxis.keys[(i, index)] === 'Open' ? 'yellow' : 'red',
      })),
    }
  })
  return { series, categories: result.xAxis.keys }
}

/**
 * One cell per (category, dataset). Cells and qualifications share one order so the
 * drill-down click can keep indexing `qualifications[point.index]`.
 */
function buildHeatmapSeries(result, additionalOptions) {
  const data = []
  const qualifications = []
  result.yAxis.datasets.forEach((dataset, row) => {
    dataset.values.forEach((value, col) => {
      data.push([col, row, value])
      qualifications.push((dataset.qualifications || [])[col])
    })
  })
  const series = [
    { name: result.yAxis.name, widgetId: additionalOptions.widgetId, data, qualifications },
  ]
  return {
    series,
    categories: result.xAxis.keys,
    yCategories: result.yAxis.datasets.map((d) => d.title),
  }
}
