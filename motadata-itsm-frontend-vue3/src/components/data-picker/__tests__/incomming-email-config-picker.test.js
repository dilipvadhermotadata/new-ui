import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/it-infrastructure/it-infrastructure-api', () => ({
  getIncomingEmailConfigsApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, name: 'Config A' },
      { id: 2, name: 'Config B' },
    ],
  }),
}))

import IncommingEmailConfigPicker from '@components/data-picker/incomming-email-config-picker.vue'

describe('IncommingEmailConfigPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}) => mount(IncommingEmailConfigPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has searchable default true', () => {
    expect(wrap().props('searchable')).toBe(true)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('fetches configs on mount', async () => {
    const { getIncomingEmailConfigsApi } = await import('@/modules/it-infrastructure/it-infrastructure-api')
    wrap()
    await flushPromises()
    expect(getIncomingEmailConfigsApi).toHaveBeenCalled()
  })

  it('maps items with key=id', async () => {
    const w = wrap({ modelValue: 1 })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1 })
  })

  it('emits change with 0 when modelValue not in items', async () => {
    const w = wrap({ modelValue: 999 })
    await flushPromises()
    expect(w.emitted('change')).toBeTruthy()
    expect(w.emitted('change')[0]).toEqual([0])
  })
})
