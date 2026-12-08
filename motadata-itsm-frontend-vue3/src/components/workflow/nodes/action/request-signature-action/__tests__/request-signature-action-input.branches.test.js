import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@/modules/digital-signature/digital-signature-api.js', () => ({
  searchTemplatesApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, name: 'Template A' }] })),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => ({ qualifications: arr })),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RequestSignatureActionInput from '../request-signature-action-input.vue'
import { searchTemplatesApi } from '@/modules/digital-signature/digital-signature-api.js'

describe('request-signature-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue and calls fetchTemplates on mount', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await w.vm.$nextTick()
    expect(searchTemplatesApi).toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('initializes formData.templateConfigId from modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 42 } },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(42)
  })

  it('initializes formData.templateConfigId as null when not in modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBeNull()
  })

  it('fetchTemplates populates templateOptions on success', async () => {
    searchTemplatesApi.mockResolvedValue({
      items: [
        { id: 1, name: 'Sig Template 1' },
        { id: 2, label: 'Sig Template 2' },
      ],
    })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await w.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    const opts = w.vm.$.setupState.templateOptions
    expect(opts.length).toBeGreaterThan(0)
    expect(opts[0].id).toBe(1)
  })

  it('fetchTemplates handles empty items array', async () => {
    searchTemplatesApi.mockResolvedValue({ items: [] })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await w.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.templateOptions).toHaveLength(0)
  })

  it('fetchTemplates handles null items', async () => {
    searchTemplatesApi.mockResolvedValue({ items: null })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await w.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.templateOptions).toHaveLength(0)
  })

  it('handleTemplateChange updates formData and emits update:modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    w.vm.$.setupState.handleTemplateChange(99)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].templateConfigId).toBe(99)
  })

  it('watch formData deep triggers update:modelValue emit', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$.setupState.formData.templateConfigId = 55
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('watch props.modelValue syncs formData.templateConfigId when changed', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 10 } },
    })
    await w.setProps({ modelValue: { templateConfigId: 20 } })
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(20)
  })

  it('watch props.modelValue does not update when templateConfigId is undefined', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 10 } },
    })
    await w.setProps({ modelValue: {} })
    await w.vm.$nextTick()
    // formData.templateConfigId remains 10 (watcher only syncs when templateConfigId defined)
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(10)
  })

  it('mounts with moduleName prop and passes it to fetchTemplates', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await w.vm.$nextTick()
    expect(searchTemplatesApi).toHaveBeenCalledWith(
      expect.objectContaining({ module: 'request' }),
      100,
      0
    )
  })

  it('loading starts as true and goes false after fetchTemplates resolves', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    // loading is true initially
    expect(w.vm.$.setupState.loading).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.loading).toBe(false)
  })
})
