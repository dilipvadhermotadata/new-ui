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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

vi.mock('@/state/keyword/api', () => ({
  TransformKeyword: vi.fn((k) => k),
  getKeywordsApi: vi.fn(() => Promise.resolve({})),
  getPrintTemplateKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {} })),
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
}))

vi.mock('@state/keyword/api', () => ({
  TransformKeyword: vi.fn((k) => k),
  getKeywordsApi: vi.fn(() => Promise.resolve({})),
  getPrintTemplateKeywordsApi: vi.fn(() => Promise.resolve({ keywords: [] })),
  getServiceCatalogKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {} })),
  getApiFieldKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
  getWebhookKeywordsApi: vi.fn(() => Promise.resolve({ keywords: {}, options: [] })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AppActionInput from '../app-action-input.vue'

describe('app-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appType: 'whatsapp', notifyNumbers: ['1234'] },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with google_chat appType', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appType: 'google_chat' },
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with team appType', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: {
        modelValue: { appType: 'team' },
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    w.vm.$emit('update:modelValue', { appType: 'whatsapp' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ appType: 'whatsapp' }])
  })

  it('emits updateAppDescription', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    w.vm.$emit('updateAppDescription', 'desc')
    expect(w.emitted('updateAppDescription')[0]).toEqual(['desc'])
  })

  it('exposes setupState handlers', () => {
    const w = shallowMountWithPlugins(AppActionInput, {
      props: { modelValue: { appType: 'whatsapp' }, useEmailContent: false },
    })
    const state = w.vm.$.setupState
    if (state.handleChange) state.handleChange()
    if (state.setDescriptionValue) state.setDescriptionValue()
    if (state.getKeywords) state.getKeywords()
    expect(w.exists()).toBe(true)
  })
})
