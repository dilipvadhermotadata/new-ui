import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/asset-management/api/manage-baseline-api', () => ({
  getManageBaselineApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, displayName: 'Baseline A' },
      { id: 2, displayName: 'Baseline B' },
    ],
  }),
}))

import ManageBaselinePicker from '@components/data-picker/manage-baseline-picker.vue'

describe('ManageBaselinePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(ManageBaselinePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has searchable default true', () => {
    expect(wrap().props('searchable')).toBe(true)
  })

  it('fetches baselines on mount with status published', async () => {
    const { getManageBaselineApi } = await import('@/modules/asset-management/api/manage-baseline-api')
    wrap()
    await flushPromises()
    expect(getManageBaselineApi).toHaveBeenCalledWith({ status: 'published' })
  })

  it('maps items with key=id and text=displayName', async () => {
    const w = wrap()
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Baseline A' })
  })

  it('selectedValue getter returns modelValue', () => {
    const w = wrap({ modelValue: 1 })
    expect(w.vm.$.setupState.selectedValue).toBe(1)
  })
})
