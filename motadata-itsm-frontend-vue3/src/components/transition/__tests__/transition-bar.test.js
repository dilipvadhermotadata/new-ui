import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id-' + Math.random().toString(36).slice(2, 8)),
}))

import TransitionBar from '../transition-bar.vue'
import duration from '@/filters/duration'

describe('TransitionBar', () => {
  const defaultProps = {
    stackData: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The global MTooltip stub drops slot content; segments live in #trigger.
  const MTooltipStub = {
    name: 'MTooltip',
    template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
  }

  const mountComponent = (props = {}) => {
    return shallowMount(TransitionBar, {
      props: { ...defaultProps, ...props },
      global: { stubs: { MTooltip: MTooltipStub } },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders stacked bar container', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.stacked-bar').exists()).toBe(true)
  })

  it('renders no stack elements when stackData is empty', () => {
    const wrapper = mountComponent({ stackData: [] })
    expect(wrapper.findAll('.stack').length).toBe(0)
  })

  it('renders stack elements for each item in stackData', async () => {
    const wrapper = mountComponent({
      stackData: [
        { transitionFieldName: 'Open', totalDuration: 100 },
        { transitionFieldName: 'Closed', totalDuration: 200 },
      ],
    })
    await nextTick()
    expect(wrapper.findAll('.stack').length).toBe(2)
  })

  it('calculates width percentages correctly', async () => {
    const wrapper = mountComponent({
      stackData: [
        { transitionFieldName: 'Open', totalDuration: 100 },
        { transitionFieldName: 'Closed', totalDuration: 300 },
      ],
    })
    await nextTick()
    const stacks = wrapper.findAll('.stack')
    expect(stacks[0].attributes('style')).toContain('25%')
    expect(stacks[1].attributes('style')).toContain('75%')
  })

  it('paints each segment with the colour supplied by the parent', async () => {
    const wrapper = mountComponent({
      stackData: [
        { transitionFieldName: 'Open', totalDuration: 100, color: '#ff0000' },
        { transitionFieldName: 'Closed', totalDuration: 100, color: '#00ff00' },
      ],
    })
    await nextTick()
    const stacks = wrapper.findAll('.stack')
    expect(stacks[0].attributes('style')).toContain('rgb(255, 0, 0)')
    expect(stacks[1].attributes('style')).toContain('rgb(0, 255, 0)')
  })

  it('does not produce NaN widths when every duration is zero', async () => {
    const wrapper = mountComponent({
      stackData: [{ transitionFieldName: 'Open', totalDuration: 0 }],
    })
    await nextTick()
    expect(wrapper.find('.stack').attributes('style')).not.toContain('NaN')
  })

  it('sets tooltip with field name and duration', async () => {
    const wrapper = mountComponent({
      stackData: [{ transitionFieldName: 'Open', totalDuration: 100 }],
    })
    await nextTick()
    expect(wrapper.find('.stub-MTooltip').text()).toBe(`Open: ${duration(100)}`.trim())
  })
})
