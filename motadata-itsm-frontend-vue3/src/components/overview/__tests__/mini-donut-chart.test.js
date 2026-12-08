import { describe, it, expect } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import MiniDonutChart from '../mini-donut-chart.vue'
import HighchartComponent from '@components/chart/highchart.vue'

describe('MiniDonutChart', () => {
  const mountComponent = (values) => shallowMount(MiniDonutChart, { props: { values } })

  it('draws one placeholder slice when every value is zero', () => {
    const wrapper = mountComponent([
      { value: 0, color: 'red' },
      { value: 0, color: 'blue' },
    ])
    const [slice, ...rest] = wrapper.findComponent(HighchartComponent).props('options')
      .series[0].data
    expect(rest).toHaveLength(0)
    expect(slice.color).not.toBe('red')
  })

  it('includes a data point per non-zero value', () => {
    const wrapper = mountComponent([
      { value: 3, color: 'red' },
      { value: 0, color: 'blue' },
      { value: 1, color: 'green' },
    ])
    const options = wrapper.findComponent(HighchartComponent).props('options')
    expect(options.series[0].data).toEqual([
      { y: 3, color: 'red' },
      { y: 1, color: 'green' },
    ])
  })

  it('renders a donut (pie with innerSize) with no legend', () => {
    const wrapper = mountComponent([{ value: 1, color: 'red' }])
    const options = wrapper.findComponent(HighchartComponent).props('options')
    expect(options.chart.type).toBe('pie')
    // r=40 at stroke-width 16 in the reference's 100-unit box.
    expect(options.plotOptions.pie.size).toBe('96%')
    expect(options.plotOptions.pie.innerSize).toBe('67%')
    expect(options.legend.enabled).toBe(false)
  })

  // The reference donut is static — every count is already in the legend
  // beside it, so nothing is hoverable and no tooltip is offered.
  it('is inert: no tooltip and no mouse tracking', () => {
    const options = mountComponent([{ value: 1, color: 'red' }])
      .findComponent(HighchartComponent)
      .props('options')
    expect(options.tooltip.enabled).toBe(false)
    expect(options.plotOptions.pie.enableMouseTracking).toBe(false)
  })

  it('sizes the chart to the reference 160px ring', () => {
    const options = mountComponent([{ value: 1, color: 'red' }])
      .findComponent(HighchartComponent)
      .props('options')
    expect(options.chart.width).toBe(160)
    expect(options.chart.height).toBe(160)
  })

  // Highcharts 12 bevels pie-segment ends by default; the reference ring is flat.
  it('disables the default pie segment corner rounding', () => {
    const options = mountComponent([{ value: 1, color: 'red' }])
      .findComponent(HighchartComponent)
      .props('options')
    expect(options.plotOptions.pie.borderRadius).toBe(0)
  })

  // The capacity cards mount before their totals load; without a rebuild the
  // ring stayed on the empty placeholder it first drew.
  it('rebuilds the chart when values arrive after mount', async () => {
    const wrapper = mountComponent([
      { value: 0, color: 'green' },
      { value: 0, color: 'grey' },
    ])
    const emptyKey = wrapper.vm.$.setupState.sliceKey
    const firstChart = wrapper.findComponent(HighchartComponent).vm
    await wrapper.setProps({
      values: [
        { value: 50, color: 'green' },
        { value: 50, color: 'grey' },
      ],
    })
    expect(wrapper.vm.$.setupState.sliceKey).not.toBe(emptyKey)
    const chart = wrapper.findComponent(HighchartComponent)
    expect(chart.vm).not.toBe(firstChart)
    expect(chart.props('options').series[0].data).toEqual([
      { y: 50, color: 'green' },
      { y: 50, color: 'grey' },
    ])
  })

  it('keeps the same chart when the values are unchanged', async () => {
    const values = [{ value: 2, color: 'green' }]
    const wrapper = mountComponent(values)
    const firstChart = wrapper.findComponent(HighchartComponent).vm
    await wrapper.setProps({ values: [{ value: 2, color: 'green' }] })
    expect(wrapper.findComponent(HighchartComponent).vm).toBe(firstChart)
  })
})
