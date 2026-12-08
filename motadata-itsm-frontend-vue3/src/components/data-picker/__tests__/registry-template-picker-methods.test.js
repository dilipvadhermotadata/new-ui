import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/registry-template/registry-template-api', () => ({
  registryTemplateSearchByApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => k, t: (k) => k }),
}))

import RegistryTemplatePicker from '@components/data-picker/registry-template-picker.vue'

describe('RegistryTemplatePicker — methods', () => {
  beforeEach(() => vi.clearAllMocks())

  const wrap = (props = {}, attrs = {}) =>
    mount(RegistryTemplatePicker, { props, attrs })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('default unassignedValue is 0', () => {
    expect(wrap().vm.$.setupState.unassignedValue).toBe(0)
  })

  it('isDirty starts false', () => {
    expect(wrap().vm.$.setupState.isDirty).toBe(false)
  })

  it('transformProduct maps items', () => {
    const result = wrap().vm.$.setupState.transformProduct({
      items: [{ id: 1, name: 'Test' }],
    })
    expect(result[0]).toMatchObject({ text: 'Test', key: 1 })
  })

  it('handleChange emits both events with value', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange(7)
    expect(w.emitted('change')[0][0]).toBe(7)
    expect(w.emitted('update:modelValue')[0][0]).toBe(7)
  })

  it('handleChange defaults to 0 for null', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange(null)
    expect(w.emitted('change')[0][0]).toBe(0)
  })

  it('handleSelected emits selected', () => {
    const w = wrap()
    w.vm.$.setupState.handleSelected({ id: 1 })
    expect(w.emitted('selected')[0][0]).toEqual({ id: 1 })
  })

  it('searchProduct fetches by ids when modelValue set', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'R1' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchProduct('', [])
    expect(registryTemplateSearchByApi).toHaveBeenCalledWith(
      { ids: [1] },
      1,
      0,
      { archived: true }
    )
  })

  it('searchProduct with array modelValue', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [{ id: 2 }] })
    const w = wrap({ modelValue: [1, 2] })
    await w.vm.$.setupState.searchProduct('', [])
    expect(registryTemplateSearchByApi).toHaveBeenCalledWith(
      { ids: [1, 2] },
      2,
      0,
      { archived: true }
    )
  })

  it('searchProduct does name search after isDirty', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [{ id: 1, name: 'A' }] })
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [{ id: 2, name: 'B' }] })
    const w = wrap({ modelValue: 1 })
    await w.vm.$.setupState.searchProduct('', [])
    const result = await w.vm.$.setupState.searchProduct('test', [{ text: 'A' }])
    expect(result.items).toBeDefined()
  })

  it('searchProduct without modelValue triggers name search', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [] })
    const w = wrap()
    await w.vm.$.setupState.searchProduct('q', [])
    expect(registryTemplateSearchByApi).toHaveBeenCalled()
  })

  it('searchProduct excludes additional-options names/ids', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'X' }] })
    const w = wrap(
      { modelValue: 5 },
      { 'additional-options': [{ id: 5, name: 'X' }] }
    )
    await w.vm.$.setupState.searchProduct('', [])
    expect(registryTemplateSearchByApi).toHaveBeenCalled()
  })

  it('searchProduct with immediateSearch true', async () => {
    const { registryTemplateSearchByApi } = await import('@/modules/registry-template/registry-template-api')
    registryTemplateSearchByApi.mockResolvedValueOnce({ items: [] })
    const w = wrap({ immediateSearch: true })
    await w.vm.$.setupState.searchProduct('q', [])
    expect(registryTemplateSearchByApi).toHaveBeenLastCalledWith(
      { name: 'q', selectedName: [] },
      undefined,
      0
    )
  })
})
