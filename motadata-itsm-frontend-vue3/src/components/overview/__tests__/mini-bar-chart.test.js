import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import MiniBarChart from '../mini-bar-chart.vue'
import HighchartComponent from '@components/chart/highchart.vue'

describe('MiniBarChart', () => {
  const mountComponent = (bars) => shallowMount(MiniBarChart, { props: { bars } })

  it('passes a category and data point per bar', () => {
    const wrapper = mountComponent([
      { label: 'Success', count: 4, color: 'green' },
      { label: 'Failed', count: 2, color: 'red' },
    ])
    const options = wrapper.findComponent(HighchartComponent).props('options')
    expect(options.xAxis.categories).toEqual(['Success', 'Failed'])
    expect(options.series[0].data).toEqual([
      { y: 4, color: 'green' },
      { y: 2, color: 'red' },
    ])
  })

  it('defaults a missing count to zero', () => {
    const wrapper = mountComponent([{ label: 'Success', color: 'green' }])
    const options = wrapper.findComponent(HighchartComponent).props('options')
    expect(options.series[0].data).toEqual([{ y: 0, color: 'green' }])
  })

  it('renders a column chart with no legend', () => {
    const wrapper = mountComponent([{ label: 'Success', count: 1, color: 'green' }])
    const options = wrapper.findComponent(HighchartComponent).props('options')
    expect(options.chart.type).toBe('column')
    expect(options.legend.enabled).toBe(false)
  })
})
