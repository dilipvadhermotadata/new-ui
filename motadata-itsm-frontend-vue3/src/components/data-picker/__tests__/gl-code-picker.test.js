import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/modules/purchase-management/api/gl-code-api', () => ({
  getGlCodesApi: vi.fn().mockResolvedValue({
    items: [
      { id: 1, glCode: 'GL-001' },
      { id: 2, glCode: 'GL-002' },
    ],
  }),
}))

import GlCodePicker from '@components/data-picker/gl-code-picker.vue'
import { getGlCodesApi } from '@/modules/purchase-management/api/gl-code-api'

describe('GlCodePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(GlCodePicker).exists()).toBe(true)
  })

  it('fetches GL codes on mount', async () => {
    mount(GlCodePicker)
    await flushPromises()
    expect(getGlCodesApi).toHaveBeenCalledWith({ transform: false })
  })

  it('maps items with key=id, name=glCode', async () => {
    const w = mount(GlCodePicker)
    await flushPromises()
    expect(w.vm.$.setupState.options[0]).toMatchObject({ key: 1, name: 'GL-001' })
  })
})
