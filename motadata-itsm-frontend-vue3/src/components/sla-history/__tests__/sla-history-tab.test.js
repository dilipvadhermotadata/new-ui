import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGetSlaHistory = vi.fn()
const mockGetSlaTotalPenaltyApi = vi.fn()

vi.mock('../sla-history-api', () => ({
  getSlaHistory: (...args) => mockGetSlaHistory(...args),
  getSlaTotalPenaltyApi: (...args) => mockGetSlaTotalPenaltyApi(...args),
}))

vi.mock('../option-map.js', () => ({
  slaTypeOptions: () => [
    { key: 'response', text: 'Response' },
    { key: 'resolution', text: 'Resolution' },
  ],
  slaTargateTypeOptions: () => [{ key: 'met', text: 'Met' }],
  slaTargateStatusOptions: () => [{ key: 'completed', text: 'Completed' }],
  slaOperationalHourTypeOptions: () => [{ key: '24x7', text: '24x7' }],
}))

vi.mock('@/utils/color', () => ({
  colors: { success: 'green', 'secondary-yellow': 'yellow', warning: 'orange', error: 'red' },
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

import SlaHistoryTab from '../sla-history-tab.vue'

describe('SlaHistoryTab', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSlaTotalPenaltyApi.mockResolvedValue(150)
    mockGetSlaHistory.mockResolvedValue({ items: [], total: 0 })
  })

  it('renders without errors', () => {
    const wrapper = mount(SlaHistoryTab, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('fetches total penalty on mount', async () => {
    mount(SlaHistoryTab, {
      props: { resourceId: 42, moduleName: 'incident' },
    })
    await vi.waitFor(() => {
      expect(mockGetSlaTotalPenaltyApi).toHaveBeenCalledWith('incident', 42)
    })
  })

  it('sets totalPenaltyAmount from API response', async () => {
    const wrapper = mount(SlaHistoryTab, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.$.setupState.totalPenaltyAmount).toBe(150)
    })
  })

  it('getSlaHistoryData calls getSlaHistory with correct args', async () => {
    mockGetSlaHistory.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount(SlaHistoryTab, {
      props: { resourceId: 5, moduleName: 'problem' },
    })
    const state = wrapper.vm.$.setupState
    const result = await state.getSlaHistoryData(10, 0)
    expect(mockGetSlaHistory).toHaveBeenCalledWith('problem', 5, 10, 0)
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('getSlaHistoryData returns empty on API error', async () => {
    mockGetSlaHistory.mockRejectedValue(new Error('Network error'))
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(SlaHistoryTab, {
      props: { resourceId: 1, moduleName: 'request' },
    })
    const state = wrapper.vm.$.setupState
    const result = await state.getSlaHistoryData(10, 0)
    expect(result).toEqual({ items: [], total: 0 })
    consoleSpy.mockRestore()
  })
})
