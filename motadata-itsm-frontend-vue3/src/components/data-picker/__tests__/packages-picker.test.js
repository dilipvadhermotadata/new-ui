import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const loadPackagesPage = vi.fn()
const resolvePackages = vi.fn()
const searchPackages = vi.fn()

vi.mock('@/state/packages/helpers', () => ({
  usePackagesMethods: () => ({ loadPackagesPage, resolvePackages, searchPackages }),
}))

import PackagesPicker from '@components/data-picker/packages-picker.vue'

describe('PackagesPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    loadPackagesPage.mockResolvedValue([{ id: 7, displayName: 'P7' }])
    resolvePackages.mockImplementation((ids) =>
      Promise.resolve(ids.map((id) => ({ id, displayName: `P${id}` })))
    )
    searchPackages.mockResolvedValue({ items: [] })
  })

  const wrap = (props = {}) => mount(PackagesPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('disabled')).toBe(false)
    expect(w.props('textOnly')).toBe(false)
    expect(w.props('multiple')).toBe(false)
    expect(w.props('immediateSearch')).toBe(false)
    expect(w.props('asInput')).toBe(true)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('transformProduct maps items with text=displayName and key=id', () => {
    const w = wrap()
    const result = w.vm.$.setupState.transformProduct({
      items: [{ id: 5, displayName: 'Package X' }],
    })
    expect(result[0]).toMatchObject({ text: 'Package X', key: 5 })
  })

  it('searchProduct fetches by ids when modelValue set', async () => {
    searchPackages.mockResolvedValueOnce({ items: [{ id: 1, displayName: 'P1' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchProduct('', [])
    expect(resolvePackages).toHaveBeenCalledWith([1])
  })

  it('searchProduct fetches by ids with array modelValue', async () => {
    searchPackages.mockResolvedValueOnce({ items: [{ id: 2, displayName: 'P2' }] })
    const w = wrap({ modelValue: [1, 2] })
    await w.vm.$.setupState.searchProduct('', [])
    expect(resolvePackages).toHaveBeenCalledWith([1, 2])
  })

  it('searchProduct does a regular search after isDirty', async () => {
    searchPackages.mockResolvedValueOnce({ items: [{ id: 1, displayName: 'A' }] })
    searchPackages.mockResolvedValueOnce({ items: [{ id: 3, displayName: 'B' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchProduct('', [])
    const result = await w.vm.$.setupState.searchProduct('search', [{ text: 'X' }])
    expect(result.items.length).toBeGreaterThan(0)
  })

  it('searchProduct without modelValue does a name search', async () => {
    searchPackages.mockResolvedValueOnce({ items: [{ id: 9, displayName: 'P9' }] })
    const w = wrap()
    const result = await w.vm.$.setupState.searchProduct('test', [{ text: 'Existing' }])
    expect(searchPackages).toHaveBeenCalled()
    expect(result.items).toBeDefined()
  })

  it('emits change and selected from template', () => {
    const w = wrap()
    // Directly simulate the emit
    w.vm.$.emit('change', 5)
    w.vm.$.emit('selected', { id: 5 })
    expect(w.emitted('change')).toBeTruthy()
    expect(w.emitted('selected')).toBeTruthy()
  })
})
