import { describe, it, expect } from 'vitest'
import { getWidgetTypeGroups } from '../widget-types'

const i18n = { t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }
const groups = getWidgetTypeGroups(i18n)
const allTypes = groups.flatMap((g) => g.types)

describe('getWidgetTypeGroups', () => {
  it('lays out the drawer groups in order', () => {
    expect(groups.map((g) => g.key)).toEqual([
      'statistics',
      'coverage',
      'multi_series',
      'advanced',
      'non_chart',
      'group',
    ])
  })

  it('gives every type a key, label, icon and tab', () => {
    allTypes.forEach((type) => {
      expect(type.key).toBeTruthy()
      expect(type.text).toBeTruthy()
      expect(type.icon).toBeTruthy()
      expect(['widget', 'kpi', 'shortcut', 'free_text', 'group']).toContain(type.tab)
    })
  })

  it('uses unique keys across groups', () => {
    const keys = allTypes.map((t) => t.key)
    expect(new Set(keys).size).toBe(keys.length)
  })

  // The picker only hands the widget form a visualization it can actually build.
  it('marks every selectable chart with a visualization type', () => {
    allTypes
      .filter((type) => type.supported !== false && type.tab === 'widget')
      .forEach((type) => expect(type.visulizationType).toBeTruthy())
  })

  // combo, gauge, histogram and funnel wait on new widget query fields from the server
  it('keeps the server-backed charts and the non-chart types selectable', () => {
    const selectable = allTypes.filter((t) => t.supported !== false).map((t) => t.key)
    expect(selectable).toEqual([
      'line',
      'bar',
      'column',
      'pie',
      'donut',
      'stacked',
      'grouped',
      'multi_line',
      'heatmap',
      'kpi',
      'shortcut',
      'free_text',
      'empty_group',
    ])
  })

  // the dashboard lowercases visualizationType on the way in, so anything else never matches
  it('uses lowercase visualization types so they survive the dashlet transform', () => {
    allTypes
      .filter((type) => type.visulizationType && type.supported !== false)
      .forEach((type) => expect(type.visulizationType).toBe(type.visulizationType.toLowerCase()))
  })
})
