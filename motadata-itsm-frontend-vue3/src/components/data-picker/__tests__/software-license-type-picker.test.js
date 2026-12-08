import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const fetchSoftwareLicenseType = vi.fn().mockResolvedValue()
const softwareLicenseTypeOptions = ref([
  { id: 1, name: 'Perpetual', key: 1 },
  { id: 2, name: 'Subscription', key: 2 },
])

vi.mock('@/state/software-license-type/helpers', () => ({
  useSoftwareLicenseTypeComputed: () => ({ softwareLicenseTypeOptions }),
  useSoftwareLicenseTypeMethods: () => ({ fetchSoftwareLicenseType }),
}))

import SoftwareLicenseTypePicker from '@components/data-picker/software-license-type-picker.vue'

describe('SoftwareLicenseTypePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (props = {}) =>
    mount(SoftwareLicenseTypePicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('fetches license types on mount', async () => {
    wrap()
    await flushPromises()
    expect(fetchSoftwareLicenseType).toHaveBeenCalled()
  })

  it('maps items with key = id', async () => {
    const w = wrap()
    await flushPromises()
    const options = w.vm.$.setupState.options
    expect(options[0]).toMatchObject({ id: 1, name: 'Perpetual', key: 1 })
  })
})
