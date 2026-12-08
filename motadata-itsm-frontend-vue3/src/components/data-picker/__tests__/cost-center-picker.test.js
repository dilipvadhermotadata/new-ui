import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/purchase-management/api/cost-center-api', () => ({
  getCostCentersApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'IT' },
      { id: 2, name: 'HR' },
    ],
  }),
}))

import CostCenterPicker from '@components/data-picker/cost-center-picker.vue'
import { getCostCentersApi } from '@/modules/purchase-management/api/cost-center-api'

describe('CostCenterPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(CostCenterPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('fetches cost centers on mount', async () => {
    wrap()
    await flushPromises()
    expect(getCostCentersApi).toHaveBeenCalledWith({ transform: false })
  })

  it('maps items with key = id', async () => {
    const w = wrap()
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options[0]).toMatchObject({ id: 1, name: 'IT', key: 1 })
  })

  it('handles error gracefully', async () => {
    getCostCentersApi.mockRejectedValueOnce(new Error('fail'))
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const w = wrap()
    await flushPromises()
    expect(w.vm.$.setupState.options).toEqual([])
    spy.mockRestore()
  })
})
