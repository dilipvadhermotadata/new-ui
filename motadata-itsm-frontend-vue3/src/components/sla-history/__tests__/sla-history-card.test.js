import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../option-map.js', () => ({
  slaTypeOptions: () => [
    { key: 'sla', text: 'SLA' },
    { key: 'ola', text: 'OLA' },
  ],
  slaTargateTypeOptions: () => [
    { key: 'first_response', text: 'First Response' },
    { key: 'resolution', text: 'Resolution' },
  ],
  slaTargateStatusOptions: () => [
    { key: 'running', text: 'Running' },
    { key: 'achieved', text: 'Met' },
    { key: 'breached', text: 'Breached' },
    { key: 'paused', text: 'Paused' },
    { key: 'canceled', text: 'Canceled' },
  ],
  slaOperationalHourTypeOptions: () => [{ key: 'calendar_hours', text: 'Calendar Hours' }],
}))

vi.mock('@/utils/color', () => ({
  colors: {
    success: 'green',
    error: 'red',
    warning: 'orange',
    'neutral-regular': 'gray',
  },
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount) => `$${amount}`,
  }),
}))

vi.mock('@/filters/duration', () => ({ default: (v) => `${v}ms` }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `date:${v}` }))

vi.mock('@/components/numeric-slider/progress-viewer.vue', () => ({
  default: { name: 'ProgressViewer', template: '<div class="progress-viewer" />' },
}))

import SlaHistoryCard from '../sla-history-card.vue'

const baseItem = {
  id: 1,
  slaName: 'High Priority SLA',
  slaType: 'sla',
  target: 'first_response',
  targetStatus: 'breached',
  updatedBy: 1,
  elapsedTime: 1000,
  dueIn: 0,
  slaPercentage: 100,
  overdue: true,
  startTime: 1,
  lastPauseTime: null,
  stopTime: null,
  pauseDuration: 0,
  breachedDuration: 500,
  technicianGroup: null,
  operationalHourType: 'calendar_hours',
  penaltyAmount: 0,
  currencyId: 1,
  updateCount: 2,
}

describe('SlaHistoryCard', () => {
  it('renders without errors', () => {
    const wrapper = mount(SlaHistoryCard, { props: { item: baseItem } })
    expect(wrapper.exists()).toBe(true)
  })

  it('maps target/type/status keys to their display labels', () => {
    const wrapper = mount(SlaHistoryCard, { props: { item: baseItem } })
    const state = wrapper.vm.$.setupState
    expect(state.targetLabel).toBe('First Response')
    expect(state.typeLabel).toBe('SLA')
    expect(state.statusLabel).toBe('Breached')
  })

  it('maps breached status to the error variant/color', () => {
    const wrapper = mount(SlaHistoryCard, { props: { item: baseItem } })
    const state = wrapper.vm.$.setupState
    expect(state.statusVariant).toBe('error')
    expect(state.statusColor).toBe('red')
  })

  it('maps running status to the warning variant/color', () => {
    const wrapper = mount(SlaHistoryCard, {
      props: { item: { ...baseItem, targetStatus: 'running' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusVariant).toBe('warning')
    expect(state.statusColor).toBe('orange')
  })

  it('maps achieved status to the success variant/color', () => {
    const wrapper = mount(SlaHistoryCard, {
      props: { item: { ...baseItem, targetStatus: 'achieved' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusVariant).toBe('success')
    expect(state.statusColor).toBe('green')
  })

  it('maps canceled status to the neutral variant/color', () => {
    const wrapper = mount(SlaHistoryCard, {
      props: { item: { ...baseItem, targetStatus: 'canceled' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusVariant).toBe('neutral-lighter')
    expect(state.statusColor).toBe('gray')
  })

  it('toggles expanded detail section on header click', async () => {
    const wrapper = mount(SlaHistoryCard, { props: { item: baseItem } })
    expect(wrapper.find('.shc-details').exists()).toBe(false)
    await wrapper.find('.shc-header').trigger('click')
    expect(wrapper.find('.shc-details').exists()).toBe(true)
  })
})
