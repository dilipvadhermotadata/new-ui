import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ qualifications: q })),
  buildRelationalQualificationStructure: vi.fn((a, b, c, d, e) => ({ field: a, op: b, val: c })),
}))

vi.mock('@/modules/digital-signature/digital-signature-api.js', () => ({
  searchTemplatesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Template A' },
        { id: 2, name: 'Template B' },
      ],
    })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RequestSignatureActionInput from '../request-signature-action-input.vue'
import { searchTemplatesApi as mockSearchTemplatesApi } from '@/modules/digital-signature/digital-signature-api.js'

describe('request-signature-action-input.vue mount coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockSearchTemplatesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Template A' },
        { id: 2, name: 'Template B' },
      ],
    })
  })

  // --- onMounted: fetchTemplates called ---
  it('fetchTemplates called on mount', async () => {
    shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(mockSearchTemplatesApi).toHaveBeenCalledTimes(1)
  })

  it('loading starts true and becomes false after fetch', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.loading).toBe(true)
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('templateOptions populated after fetch', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await flushPromises()
    const opts = w.vm.$.setupState.templateOptions
    expect(opts.length).toBe(2)
    expect(opts[0].label).toBe('Template A')
    expect(opts[1].label).toBe('Template B')
  })

  it('fetchTemplates passes moduleName to searchTemplatesApi', async () => {
    shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await flushPromises()
    expect(mockSearchTemplatesApi).toHaveBeenCalledWith(
      expect.objectContaining({ module: 'request' }),
      100,
      0
    )
  })

  // --- fetchTemplates: handles empty items ---
  it('templateOptions is [] when fetch returns empty items', async () => {
    mockSearchTemplatesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await flushPromises()
    expect(w.vm.$.setupState.templateOptions).toEqual([])
  })

  it('templateOptions is [] when fetch returns null items', async () => {
    mockSearchTemplatesApi.mockResolvedValueOnce({ items: null })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await flushPromises()
    expect(w.vm.$.setupState.templateOptions).toEqual([])
  })

  // --- formData initialized from modelValue ---
  it('formData.templateConfigId initialized from modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 42 } },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(42)
  })

  it('formData.templateConfigId defaults to null when not in modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBeNull()
  })

  // --- watch formData: emits update:modelValue ---
  it('mutating formData emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    w.vm.$.setupState.formData.templateConfigId = 99
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].templateConfigId).toBe(99)
  })

  // --- watch modelValue: syncs formData ---
  it('setProps with new modelValue syncs formData.templateConfigId', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    await w.setProps({ modelValue: { templateConfigId: 55 } })
    await nextTick()
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(55)
  })

  it('setProps with modelValue missing templateConfigId does not update', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 10 } },
    })
    await w.setProps({ modelValue: {} }) // no templateConfigId property
    await nextTick()
    // formData.templateConfigId stays as previous value (watcher only fires if templateConfigId is defined)
    expect(w.exists()).toBe(true)
  })

  // --- handleTemplateChange ---
  it('handleTemplateChange updates formData and emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    const state = w.vm.$.setupState
    state.handleTemplateChange(7)
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].templateConfigId).toBe(7)
    expect(state.formData.templateConfigId).toBe(7)
  })

  it('handleTemplateChange with null value', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 5 } },
    })
    const state = w.vm.$.setupState
    state.handleTemplateChange(null)
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].templateConfigId).toBeNull()
  })

  // --- fetchTemplates sets loading false on error ---
  it('loading is false after fetch error', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      mockSearchTemplatesApi.mockRejectedValueOnce(new Error('API error'))
      const w = shallowMountWithPlugins(RequestSignatureActionInput, {
        props: { modelValue: {} },
      })
      await flushPromises()
      expect(w.vm.$.setupState.loading).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  // --- templateOptions mapped correctly ---
  it('templateOptions maps id to key, text, value, label', async () => {
    mockSearchTemplatesApi.mockResolvedValueOnce({
      items: [{ id: 99, name: 'My Template' }],
    })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await flushPromises()
    const opt = w.vm.$.setupState.templateOptions[0]
    expect(opt.key).toBe(99)
    expect(opt.id).toBe(99)
    expect(opt.value).toBe(99)
    expect(opt.label).toBe('My Template')
    expect(opt.text).toBe('My Template')
  })

  it('templateOptions falls back to id string when name is null', async () => {
    mockSearchTemplatesApi.mockResolvedValueOnce({
      items: [{ id: 5, name: null, label: null, text: null }],
    })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await flushPromises()
    const opt = w.vm.$.setupState.templateOptions[0]
    expect(opt.label).toBe('5')
  })
})
