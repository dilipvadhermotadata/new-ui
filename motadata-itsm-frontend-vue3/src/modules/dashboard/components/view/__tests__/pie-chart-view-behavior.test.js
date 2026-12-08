import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => k,
  }),
}))

import PieChartView from '../pie-chart-view.vue'

let resizeCb
beforeEach(() => {
  globalThis.ResizeObserver = class {
    constructor(cb) {
      resizeCb = cb
    }
    observe() {}
    disconnect() {}
  }
})

const ChartStub = defineComponent({
  name: 'Chart',
  props: ['options'],
  setup(_, { expose }) {
    expose({ exportChart: vi.fn((type) => `exported-${type}`) })
    return () => h('div', { class: 'chart' })
  },
})
const Passthrough = (tag = 'div') =>
  defineComponent({
    inheritAttrs: false,
    setup(_, { slots, attrs }) {
      return () => h(tag, { ...attrs }, [slots.trigger?.(), slots.default?.(), slots.menu?.()])
    },
  })
const MButton = defineComponent({
  props: ['disabled'],
  emits: ['click'],
  setup(props, { slots, attrs, emit }) {
    return () =>
      h(
        'button',
        {
          disabled: props.disabled,
          'aria-label': attrs['aria-label'],
          onClick: () => emit('click'),
        },
        slots.default?.()
      )
  },
})
const MRadioGroup = defineComponent({
  props: ['modelValue'],
  emits: ['update:modelValue'],
  setup: () => () => h('div', { class: 'radio' }),
})
const MSelect = defineComponent({
  props: ['value', 'disabled'],
  emits: ['update:value'],
  setup: () => () => h('div', { class: 'select' }),
})

const makePoint = (index, name, y, visible = true) => ({
  index,
  name,
  y,
  visible,
  color: `#00${index}`,
  onMouseOver: vi.fn(),
  onMouseOut: vi.fn(),
  setVisible: vi.fn(),
})

const mountPie = (props = {}) =>
  mount(PieChartView, {
    props: {
      options: { series: [{ data: [{ y: 30 }, { y: 70 }] }] },
      ranking: { mode: 'all', count: 10 },
      ...props,
    },
    global: {
      stubs: {
        Chart: ChartStub,
        MTooltip: Passthrough('div'),
        FlotoDot: true,
        MDropdown: Passthrough('div'),
        MButton,
        MIcon: true,
        MRadioGroup,
        MSelect,
      },
    },
  })

// Drives the options' render hook the way Highcharts would.
const renderChart = async (wrapper, points) => {
  const fakeChart = { series: [{ points }], tooltip: { hide: vi.fn() } }
  wrapper.findComponent(ChartStub).props('options').chart.events.render.call(fakeChart)
  await nextTick()
  return fakeChart
}

describe('PieChartView', () => {
  let wrapper
  afterEach(() => wrapper?.unmount())

  it('disables the built-in legend and enables it for exports only', () => {
    wrapper = mountPie({
      options: { series: [{ data: [] }], exporting: { chartOptions: { title: 'x' } } },
    })
    const opts = wrapper.findComponent(ChartStub).props('options')
    expect(opts.legend).toEqual({ enabled: false })
    expect(opts.exporting.chartOptions).toEqual({ title: 'x', legend: { enabled: true } })
    expect(opts.chart.spacing).toEqual([0, 0, 0, 0])
  })

  it('adds the formatted total as the centre title only when showTotal is set', () => {
    wrapper = mountPie({
      showTotal: true,
      options: { series: [{ data: [{ y: 1200 }, { y: 34 }, {}] }] },
    })
    const title = wrapper.findComponent(ChartStub).props('options').title
    expect(title.text).toContain((1234).toLocaleString())
    expect(title.text).toContain('total')

    const plain = mountPie()
    expect(plain.findComponent(ChartStub).props('options').title).toBeUndefined()
    plain.unmount()
  })

  it('chains the caller render hook with this bound to the chart', () => {
    const render = vi.fn()
    wrapper = mountPie({ options: { series: [{ data: [] }], chart: { events: { render } } } })
    const fake = { series: [{ points: [] }] }
    wrapper.findComponent(ChartStub).props('options').chart.events.render.call(fake)
    expect(render.mock.contexts[0]).toBe(fake)
  })

  it('lists each point with its share and colour once the chart renders', async () => {
    wrapper = mountPie()
    expect(wrapper.text()).not.toContain('%')
    await renderChart(wrapper, [makePoint(0, 'Open', 30), makePoint(1, 'Closed', 70)])
    const text = wrapper.text()
    expect(text).toContain('Open')
    expect(text).toContain('30.00%')
    expect(text).toContain('70.00%')
    expect(text).toContain('hide_from_chart')
  })

  it('shows 0.00% for every slice when the total is zero', async () => {
    wrapper = mountPie({ options: { series: [{ data: [{ y: 0 }] }] } })
    await renderChart(wrapper, [makePoint(0, 'Empty', 0)])
    expect(wrapper.text()).toContain('0.00%')
  })

  it('hover highlights a visible point and dims the others; leave clears it', async () => {
    wrapper = mountPie()
    const points = [makePoint(0, 'A', 30), makePoint(1, 'B', 70)]
    const fake = await renderChart(wrapper, points)
    const rows = wrapper.findAll('span.cursor-pointer')

    await rows[0].trigger('mouseenter')
    expect(points[0].onMouseOver).toHaveBeenCalled()
    expect(rows[0].classes()).not.toContain('opacity-40')
    expect(rows[1].classes()).toContain('opacity-40')

    await rows[0].trigger('mouseleave')
    expect(points[0].onMouseOut).toHaveBeenCalled()
    expect(fake.tooltip.hide).toHaveBeenCalledWith(0)
    expect(rows[1].classes()).not.toContain('opacity-40')
  })

  it('does not highlight a hidden point, and offers to show it', async () => {
    wrapper = mountPie()
    const hidden = makePoint(0, 'A', 30, false)
    await renderChart(wrapper, [hidden, makePoint(1, 'B', 70)])
    const row = wrapper.find('span.cursor-pointer')
    expect(row.classes()).toContain('opacity-40')
    expect(wrapper.text()).toContain('show_on_chart')
    await row.trigger('mouseenter')
    expect(hidden.onMouseOver).not.toHaveBeenCalled()
  })

  it('clicking a row toggles that point on the chart', async () => {
    wrapper = mountPie()
    const points = [makePoint(0, 'A', 30)]
    await renderChart(wrapper, points)
    await wrapper.find('span.cursor-pointer').trigger('click')
    expect(points[0].setVisible).toHaveBeenCalled()
  })

  describe('legend pagination', () => {
    const many = Array.from({ length: 5 }, (_, i) => makePoint(i, `P${i}`, 10))

    it('pages by the list height and moves with the next/previous buttons', async () => {
      wrapper = mountPie()
      resizeCb([{ contentRect: { height: 44 } }])
      await renderChart(wrapper, many)

      expect(wrapper.text()).toContain('1 / 3')
      expect(wrapper.findAll('span.cursor-pointer')).toHaveLength(2)
      const prev = wrapper.find('button[aria-label="previous"]')
      const next = wrapper.find('button[aria-label="next"]')
      expect(prev.attributes('disabled')).toBeDefined()

      await next.trigger('click')
      await next.trigger('click')
      expect(wrapper.text()).toContain('3 / 3')
      expect(wrapper.findAll('span.cursor-pointer')).toHaveLength(1)
      expect(next.attributes('disabled')).toBeDefined()

      await prev.trigger('click')
      expect(wrapper.text()).toContain('2 / 3')
    })

    it('shows everything and no pager before the list has been measured', async () => {
      wrapper = mountPie()
      await renderChart(wrapper, many)
      expect(wrapper.findAll('span.cursor-pointer')).toHaveLength(5)
      expect(wrapper.find('button[aria-label="next"]').exists()).toBe(false)
    })

    it('clamps to the last page when the list grows taller', async () => {
      wrapper = mountPie()
      resizeCb([{ contentRect: { height: 44 } }])
      await renderChart(wrapper, many)
      const next = wrapper.find('button[aria-label="next"]')
      await next.trigger('click')
      await next.trigger('click')

      resizeCb([{ contentRect: { height: 66 } }])
      await nextTick()
      expect(wrapper.text()).toContain('2 / 2')
    })

    it('goes back to page one when new options arrive', async () => {
      wrapper = mountPie()
      resizeCb([{ contentRect: { height: 44 } }])
      await renderChart(wrapper, many)
      await wrapper.find('button[aria-label="next"]').trigger('click')
      expect(wrapper.text()).toContain('2 / 3')

      await wrapper.setProps({ options: { series: [{ data: [{ y: 1 }] }] } })
      expect(wrapper.text()).toContain('1 / 3')
    })
  })

  describe('ranking chip', () => {
    it('is hidden when the pie is not rankable', () => {
      wrapper = mountPie({ rankable: false })
      expect(wrapper.find('.radio').exists()).toBe(false)
    })

    it.each([
      ['all', 5, 20, 'all_count:{"count":20}'],
      ['top', 10, 7, 'top_n_of:{"count":7,"total":7}'],
      ['top', 5, 20, 'top_n_of:{"count":5,"total":20}'],
      ['bottom', 10, 20, 'bottom_n_of:{"count":10,"total":20}'],
    ])('labels mode=%s count=%s over %s slices', (mode, count, sliceCount, label) => {
      wrapper = mountPie({ rankable: true, sliceCount, ranking: { mode, count } })
      expect(wrapper.text()).toContain(label)
    })

    it('emits the whole ranking with the changed mode or count', () => {
      wrapper = mountPie({ rankable: true, sliceCount: 20, ranking: { mode: 'top', count: 10 } })
      wrapper.findComponent(MRadioGroup).vm.$emit('update:modelValue', 'bottom')
      wrapper.findComponent(MSelect).vm.$emit('update:value', 25)
      expect(wrapper.emitted('update:ranking')).toEqual([
        [{ mode: 'bottom', count: 10 }],
        [{ mode: 'top', count: 25 }],
      ])
    })

    it('disables the count select while showing all', () => {
      wrapper = mountPie({ rankable: true, sliceCount: 20, ranking: { mode: 'all', count: 10 } })
      expect(wrapper.findComponent(MSelect).props('disabled')).toBe(true)
    })
  })

  it('forwards exportChart to the chart', () => {
    wrapper = mountPie()
    expect(wrapper.vm.exportChart('png')).toBe('exported-png')
  })

  it('stops observing the list on unmount', () => {
    const disconnect = vi.fn()
    globalThis.ResizeObserver = class {
      observe() {}
      disconnect = disconnect
    }
    wrapper = mountPie()
    wrapper.unmount()
    expect(disconnect).toHaveBeenCalled()
  })
})
