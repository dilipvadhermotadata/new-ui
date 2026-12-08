import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/patch/patch-api', () => ({
  searchOsApplicationApi: vi.fn().mockResolvedValue({ items: [] }),
}))

import OsApplicationPicker from '@components/data-picker/os-application-picker.vue'

describe('OsApplicationPicker', () => {
  const wrap = (props = {}) => mount(OsApplicationPicker, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has unassignedValue of 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('transformVendor maps items correctly', () => {
    const w = wrap()
    const result = w.vm.$.setupState.transformVendor({
      items: [{ id: 1, name: 'Windows' }],
    })
    expect(result[0]).toMatchObject({ text: 'Windows', key: 1 })
  })

  it('isDirty starts as false', () => {
    expect(wrap().vm.$.setupState.isDirty).toBe(false)
  })

  it('searchOsApplication fetches by ids when modelValue set', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'A' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchOsApplication('', [])
    expect(searchOsApplicationApi).toHaveBeenCalled()
  })

  it('searchOsApplication filters non-numeric ids', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockResolvedValueOnce({ items: [] })
    const w = wrap({ modelValue: 'abc' })
    await w.vm.$.setupState.searchOsApplication('', [])
    // filteredIds becomes [] for non-numeric
    expect(searchOsApplicationApi).toHaveBeenCalledWith({ ids: [] }, undefined, 1, 0, undefined, {
      archived: true,
    })
  })

  it('searchOsApplication does name search after isDirty', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'A' }] })
    searchOsApplicationApi.mockResolvedValueOnce({ items: [{ id: 2, name: 'B' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchOsApplication('', [])
    const result = await w.vm.$.setupState.searchOsApplication('test', [{ text: 'X' }])
    expect(result.items).toBeDefined()
  })

  it('searchOsApplication handles API error', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockRejectedValueOnce(new Error('fail'))
    const w = wrap({ modelValue: 1 })
    const result = await w.vm.$.setupState.searchOsApplication('', [])
    expect(result).toEqual({ items: [] })
  })

  it('searchOsApplication search-mode handles API error', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockRejectedValueOnce(new Error('boom'))
    const w = wrap()
    const result = await w.vm.$.setupState.searchOsApplication('test', [])
    expect(result).toEqual({ items: [] })
  })

  it('watch modelValue resets isDirty and selectedValueOptions', async () => {
    const w = wrap({ modelValue: 1 })
    const state = w.vm.$.setupState
    state.isDirty = true
    state.selectedValueOptions = [{ id: 1 }]
    await w.setProps({ modelValue: 2 })
    await w.vm.$nextTick()
    expect(state.isDirty).toBe(false)
    expect(state.selectedValueOptions).toEqual([])
  })

  it('handles immediateSearch true (passes undefined size)', async () => {
    const { searchOsApplicationApi } = await import('@/modules/patch/patch-api')
    searchOsApplicationApi.mockResolvedValueOnce({ items: [] })
    const w = wrap({ immediateSearch: true })
    await w.vm.$.setupState.searchOsApplication('test', [])
    expect(searchOsApplicationApi).toHaveBeenCalledWith(
      { name: 'test', selectedName: [] },
      undefined,
      undefined,
      0
    )
  })
})
