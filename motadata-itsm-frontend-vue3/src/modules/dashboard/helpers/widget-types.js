import { WidgetTypeConstants } from '@/components/chart/helper'

/**
 * The Add Widget drawer's catalogue, grouped the way the drawer lays it out.
 *
 * `tab` picks the selector/form a card opens; `visulizationType` pre-fills the chart shape.
 * `supported: false` marks a type the widget form cannot build yet — the card still shows so
 * the catalogue is complete, but it is not selectable. Adding a chart type is a new entry
 * here (plus its `widget-*` glyph in `src/assets/icons/lucide-custom.js`); enabling one is
 * flipping its flag.
 */
export function getWidgetTypeGroups({ t, tc, __tc }) {
  return [
    {
      key: 'statistics',
      label: t('statistics'),
      types: [
        {
          key: 'line',
          text: t('line'),
          icon: 'widget-line',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.LINE,
        },
        {
          key: 'bar',
          text: t('bar'),
          icon: 'widget-bar',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.HORIZONTAL_BAR,
        },
        {
          key: 'column',
          text: t('column'),
          icon: 'widget-column',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.VERTICAL_BAR,
        },
      ],
    },
    {
      key: 'coverage',
      label: t('coverage'),
      types: [
        {
          key: 'pie',
          text: t('pie'),
          icon: 'widget-pie',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.PIE,
        },
        {
          key: 'donut',
          text: t('donut'),
          icon: 'widget-donut',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.DONUT,
        },
      ],
    },
    {
      key: 'multi_series',
      label: t('multi_series'),
      types: [
        {
          key: 'stacked',
          text: t('stacked'),
          icon: 'widget-stacked-bar',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.STACKED_COLUMN,
        },
        {
          key: 'grouped',
          text: t('grouped'),
          icon: 'widget-stacked-hbar',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.GROUPED_BAR,
        },
        {
          key: 'multi_line',
          text: t('multi_line'),
          icon: 'widget-multi-line',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.MULTI_LINE,
        },
        {
          key: 'combo',
          text: t('combo'),
          icon: 'widget-combo',
          tab: 'widget',
          supported: false,
        },
      ],
    },
    {
      key: 'advanced',
      label: t('advanced'),
      types: [
        {
          key: 'gauge',
          text: t('gauge'),
          icon: 'widget-gauge',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.GAUGE,
          supported: false,
        },
        {
          key: 'histogram',
          text: t('histogram'),
          icon: 'widget-histogram',
          tab: 'widget',
          supported: false,
        },
        {
          key: 'heatmap',
          text: t('heatmap'),
          icon: 'widget-heatmap',
          tab: 'widget',
          visulizationType: WidgetTypeConstants.HEAT_MAP,
        },
        {
          key: 'funnel',
          text: t('funnel'),
          icon: 'widget-funnel',
          tab: 'widget',
          supported: false,
        },
      ],
    },
    {
      key: 'non_chart',
      label: t('non_chart'),
      types: [
        { key: 'kpi', text: __tc('kpi'), icon: 'widget-kpi', tab: 'kpi' },
        { key: 'shortcut', text: tc('shortcut'), icon: 'widget-shortcut', tab: 'shortcut' },
        {
          key: 'free_text',
          text: t('free_text'),
          icon: 'widget-free-text',
          tab: 'free_text',
        },
      ],
    },
    {
      key: 'group',
      label: t('empty_group'),
      types: [
        {
          key: 'empty_group',
          text: t('empty_group'),
          icon: 'widget-empty-group',
          tab: 'group',
        },
      ],
    },
  ]
}

/** The chart groups only — the widget form picks a visualization, not a widget kind. */
export function getChartTypeGroups(i18n) {
  return getWidgetTypeGroups(i18n).filter(
    (group) => group.key !== 'non_chart' && group.key !== 'group'
  )
}

const VISUALIZATION_ICONS = {
  [WidgetTypeConstants.LINE]: 'widget-line',
  [WidgetTypeConstants.MULTI_LINE]: 'widget-multi-line',
  [WidgetTypeConstants.AREA]: 'widget-area',
  [WidgetTypeConstants.HORIZONTAL_BAR]: 'widget-bar',
  [WidgetTypeConstants.GROUPED_BAR]: 'widget-stacked-hbar',
  [WidgetTypeConstants.VERTICAL_BAR]: 'widget-column',
  [WidgetTypeConstants.STACKED_COLUMN]: 'widget-stacked-bar',
  [WidgetTypeConstants.PIE]: 'widget-pie',
  [WidgetTypeConstants.DONUT]: 'widget-donut',
  [WidgetTypeConstants.GAUGE]: 'widget-gauge',
  [WidgetTypeConstants.HEAT_MAP]: 'widget-heatmap',
}

/** Icon for a saved dashlet in the library list — chart shape for widgets, kind for the rest. */
export function getDashletIcon({ type, visulizationType }) {
  if (type === 'kpi') return 'widget-kpi'
  if (type === 'shortcut') return 'widget-shortcut'
  return VISUALIZATION_ICONS[visulizationType] || 'widget-bar'
}

/**
 * Chart types a tile can switch to: the buildable members of its own catalogue group,
 * so a pie only ever becomes a donut. A lone sibling means there is nothing to switch to.
 */
export function getSiblingChartTypes(i18n, visulizationType) {
  const group = getChartTypeGroups(i18n).find((g) =>
    g.types.some((type) => type.visulizationType === visulizationType)
  )
  const siblings = (group?.types || [])
    .filter((type) => type.visulizationType && type.supported !== false)
    .map(({ visulizationType: value, icon, text }) => ({ value, icon, text }))
  return siblings.length > 1 ? siblings : []
}

// which empty-preview drawing a chart's visualisation gets; unlisted ones fall back to the column art
export const EMPTY_PREVIEW_KINDS = {
  [WidgetTypeConstants.LINE]: 'line',
  [WidgetTypeConstants.HORIZONTAL_BAR]: 'bar',
  [WidgetTypeConstants.VERTICAL_BAR]: 'column',
  [WidgetTypeConstants.PIE]: 'pie',
  [WidgetTypeConstants.DONUT]: 'donut',
  [WidgetTypeConstants.STACKED_COLUMN]: 'stack',
  [WidgetTypeConstants.GROUPED_BAR]: 'grouped',
  [WidgetTypeConstants.MULTI_LINE]: 'multiline',
  [WidgetTypeConstants.GAUGE]: 'gauge',
  [WidgetTypeConstants.HEAT_MAP]: 'heatmap',
}
