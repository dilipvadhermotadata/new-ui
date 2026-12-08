import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import VendorPicker from '../vendor-picker.vue'

const loadVendorPage = vi.fn()
const resolveVendors = vi.fn()
const searchVendors = vi.fn()

vi.mock('@/state/vendor/helpers', () => ({
  useVendorMethods: () => ({ loadVendorPage, resolveVendors, searchVendors }),
}))

describe('VendorPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadVendorPage.mockResolvedValue([
      { id: 1, text: 'Vendor A' },
      { id: 2, text: 'Vendor B' },
    ])
    resolveVendors.mockImplementation((ids) =>
      Promise.resolve(ids.map((id) => ({ id, text: `Vendor ${id}` })))
    )
    searchVendors.mockResolvedValue({ items: [] })
  })

  const wrap = (props = {}) => mount(VendorPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('transformVendor maps items with key from id', () => {
    const wrapper = wrap()
    const transform = wrapper.vm.$.setupState.transformVendor
    const result = transform({
      items: [{ id: 10, text: 'V1', extra: 'x' }],
    })
    expect(result[0]).toMatchObject({ key: 10, text: 'V1' })
  })

  it('resolves an initial value through the store, page first', async () => {
    const wrapper = wrap({ modelValue: 2 })
    const result = await wrapper.vm.$.setupState.searchVendor('', [])

    expect(loadVendorPage).toHaveBeenCalledTimes(1)
    expect(resolveVendors).toHaveBeenCalledWith([2])
    // Selected row first, rest of the page after, no duplicate.
    expect(result.items.map((i) => i.id)).toEqual([2, 1])
  })

  it('searchVendor skips the follow-up call for already-resolved names', async () => {
    const wrapper = wrap({ modelValue: 1 })
    const fn = wrapper.vm.$.setupState.searchVendor
    await fn('', [])
    expect(loadVendorPage).toHaveBeenCalledTimes(1)

    // The throttled trailing search re-runs once the value has resolved.
    const result = await fn('', [{ id: 1, text: 'Vendor 1' }])
    expect(loadVendorPage).toHaveBeenCalledTimes(1)
    expect(result.items).toEqual([{ id: 1, text: 'Vendor 1' }])
  })

  it('searchVendor answers a later open from the page, selected rows first', async () => {
    const wrapper = wrap({ modelValue: 1 })
    const fn = wrapper.vm.$.setupState.searchVendor
    await fn('', [])

    const result = await fn('', [{ id: 9, text: 'Unknown Vendor' }])

    expect(loadVendorPage).toHaveBeenCalledTimes(2)
    expect(result.items.map((i) => i.id)).toEqual([1, 2])
  })

  it('searchVendor fetches by name when user types', async () => {
    const wrapper = wrap()
    await wrapper.vm.$.setupState.searchVendor('Dell', [])
    expect(searchVendors).toHaveBeenCalledWith({ displayName: 'Dell', selectedName: [] }, 1000)
  })

  it('unassignedValue is 0', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$.setupState.unassignedValue).toBe(0)
  })
})
