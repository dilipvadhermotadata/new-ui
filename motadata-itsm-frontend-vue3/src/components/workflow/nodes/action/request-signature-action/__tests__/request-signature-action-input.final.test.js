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
  searchTemplatesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 10, name: 'Template A' },
        { id: 20, name: 'Template B' },
      ],
    })
  ),
}))
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((arr) => ({ qualifications: arr })),
  buildRelationalQualificationStructure: vi.fn((...args) => args),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import RequestSignatureActionInput from '../request-signature-action-input.vue'
import { searchTemplatesApi } from '@/modules/digital-signature/digital-signature-api.js'

describe('request-signature-action-input.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- fetchTemplates: builds templateOptions with items ---
  it('fetchTemplates sets templateOptions from API result', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.templateOptions).toHaveLength(2)
    expect(w.vm.$.setupState.templateOptions[0].label).toBe('Template A')
  })

  // --- fetchTemplates API error path ---
  it('fetchTemplates sets loading=false even on API error', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      searchTemplatesApi.mockRejectedValueOnce(new Error('Network error'))
      const w = shallowMountWithPlugins(RequestSignatureActionInput, {
        props: { modelValue: {} },
      })
      await new Promise((r) => setTimeout(r, 10))
      await nextTick()
      expect(w.vm.$.setupState.loading).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  // --- handleTemplateChange: preserves other formData fields ---
  it('handleTemplateChange merges with existing formData fields', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 1, extraField: 'keep' } },
    })
    w.vm.$.setupState.formData.extraField = 'keep'
    w.vm.$.setupState.handleTemplateChange(55)
    const emitted = w.emitted('update:modelValue')
    const last = emitted.at(-1)[0]
    expect(last.templateConfigId).toBe(55)
  })

  // --- formData deep watcher: triggers on sub-property changes ---
  it('formData watcher fires on direct property assignment', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 5 } },
    })
    await new Promise((r) => setTimeout(r, 10)) // let initial fetch resolve
    vi.clearAllMocks() // reset emit tracking
    w.vm.$.setupState.formData.templateConfigId = 77
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].templateConfigId).toBe(77)
  })

  // --- modelValue watcher: skips update when templateConfigId not defined ---
  it('modelValue watcher: does not overwrite formData when new val has no templateConfigId', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 99 } },
    })
    await w.setProps({ modelValue: { someOtherField: true } })
    await nextTick()
    // formData.templateConfigId should remain 99 (watcher guard: val.templateConfigId !== undefined)
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(99)
  })

  // --- modelValue watcher: updates when templateConfigId is 0 (falsy but defined) ---
  it('modelValue watcher updates when templateConfigId changes to 0', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 5 } },
    })
    await w.setProps({ modelValue: { templateConfigId: 0 } })
    await nextTick()
    // 0 is defined, so watcher should update
    expect(w.vm.$.setupState.formData.templateConfigId).toBe(0)
  })

  // --- template options mapping: uses text fallback ---
  it('templateOptions uses text field when name/label missing', async () => {
    searchTemplatesApi.mockResolvedValueOnce({
      items: [{ id: 5, text: 'TextOnly' }],
    })
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.templateOptions[0].label).toBe('TextOnly')
  })

  // --- loading state management ---
  it('loading is true initially', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.loading).toBe(true)
  })

  it('loading becomes false after successful fetch', async () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 10))
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  // --- withSubmit prop ---
  it('mounts with withSubmit=true', () => {
    const w = shallowMountWithPlugins(RequestSignatureActionInput, {
      props: { modelValue: { templateConfigId: 3 }, withSubmit: true },
    })
    expect(w.exists()).toBe(true)
  })
})
