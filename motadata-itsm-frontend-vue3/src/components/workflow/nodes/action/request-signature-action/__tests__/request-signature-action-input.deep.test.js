import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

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
  searchTemplatesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => ({ qualifications: arr })),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RequestSignatureActionInput from '../request-signature-action-input.vue'
import { searchTemplatesApi } from '@/modules/digital-signature/digital-signature-api.js'

describe('request-signature-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData initialization ---
  it('initializes formData.templateConfigId from modelValue', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 42 } },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(42)
  })

  it('initializes formData.templateConfigId as null when not set', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.formData.templateConfigId).toBeNull()
  })

  // --- fetchTemplates on mount ---
  it('calls searchTemplatesApi on mount', async () => {
    shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await nextTick()
    expect(searchTemplatesApi).toHaveBeenCalled()
  })

  it('passes moduleName to searchTemplatesApi', async () => {
    shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await nextTick()
    expect(searchTemplatesApi).toHaveBeenCalledWith(
      expect.objectContaining({ module: 'request' }),
      100,
      0
    )
  })

  // --- re-fetch when moduleName changes (TFS-42185) ---
  it('re-fetches templates with the new module when moduleName prop changes', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await nextTick()
    expect(searchTemplatesApi).toHaveBeenCalledTimes(1)

    await w.setProps({ moduleName: 'change' })
    await nextTick()
    expect(searchTemplatesApi).toHaveBeenCalledTimes(2)
    expect(searchTemplatesApi).toHaveBeenLastCalledWith(
      expect.objectContaining({ module: 'change' }),
      100,
      0
    )
  })

  it('fetchTemplates populates templateOptions on success', async () => {
    searchTemplatesApi.mockResolvedValueOnce({
      items: [
        { id: 1, name: 'Template One' },
        { id: 2, label: 'Template Two' },
        { id: 3, text: 'Template Three' },
        { id: 4 }, // falls back to String(id)
      ],
    })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.templateOptions
    expect(opts).toHaveLength(4)
    expect(opts[0].label).toBe('Template One')
    expect(opts[1].label).toBe('Template Two')
    expect(opts[2].label).toBe('Template Three')
    expect(opts[3].label).toBe('4')
  })

  it('fetchTemplates handles null items gracefully', async () => {
    searchTemplatesApi.mockResolvedValueOnce({ items: null })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.templateOptions).toHaveLength(0)
  })

  it('fetchTemplates handles empty items', async () => {
    searchTemplatesApi.mockResolvedValueOnce({ items: [] })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.templateOptions).toHaveLength(0)
  })

  it('loading starts true and becomes false after fetch', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.loading).toBe(true)
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  // --- handleTemplateChange ---
  it('handleTemplateChange updates formData.templateConfigId', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    w.vm.$.setupState.handleTemplateChange(99)
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(99)
  })

  it('handleTemplateChange emits update:modelValue with new templateConfigId', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    w.vm.$.setupState.handleTemplateChange(77)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.templateConfigId).toBe(77)
  })

  it('handleTemplateChange with null templateConfigId', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$.setupState.handleTemplateChange(null)
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].templateConfigId).toBeNull()
  })

  // --- formData deep watcher ---
  it('formData watcher emits update:modelValue on change', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1 } },
    })
    w.vm.$.setupState.formData.templateConfigId = 55
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const last = emitted[emitted.length - 1][0]
    expect(last.templateConfigId).toBe(55)
  })

  // --- modelValue watcher ---
  it('modelValue watcher syncs templateConfigId when defined', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 10 } },
    })
    await w.setProps({ modelValue: { templateConfigId: 20 } })
    await nextTick()
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(20)
  })

  it('modelValue watcher does NOT sync when templateConfigId is undefined', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 10 } },
    })
    await w.setProps({ modelValue: {} })
    await nextTick()
    // watcher only updates when templateConfigId is explicitly defined
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(10)
  })

  it('mounts with all props', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: {
        modelValue: { templateConfigId: 5 },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })
})
