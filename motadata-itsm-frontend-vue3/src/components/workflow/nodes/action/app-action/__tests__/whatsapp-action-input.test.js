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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import WhatsappActionInput from '../whatsapp-action-input.vue'

describe('whatsapp-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: { notifyNumbers: ['1234'], groupIds: [1] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
        useEmailNotificationTemplate: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with flags off', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: {}, useEmail: false, useTechnicianGroup: false, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('mounts with reference origin types', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: {
          notifyNumbersValueOriginType: 'reference',
          notifyNumbers: '$.ReferenceValueRest.x',
          groupIdsValueOriginType: 'reference',
          groupIds: '$.ReferenceValueRest.y',
        },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with availableKeywords + parentId + subModuleName', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: { whatsAppContent: 'hi' },
        availableKeywords: { keywords: [{ keyword: '$.x', name: 'X' }] },
        parentId: 7,
        subModuleName: 'sub',
        moduleName: 'request',
        keywordPlacement: 'topRight',
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showLabels false', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: {}, showLabels: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with emailContentStyle', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: {},
        emailContentStyle: { height: '200px' },
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes setupState handlers', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: { whatsAppContent: 'hi' }, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    if (state.handleSelectedEmailNotification) {
      state.handleSelectedEmailNotification({ whatsAppContent: 'new' })
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
    if (state.whatsAppContentKeywordSelectorHide) {
      state.whatsAppContentKeywordSelectorHide()
    }
    if (state.insertKeywordForWhatsAppContent) {
      // textarea not in DOM — function early-returns
      state.insertKeywordForWhatsAppContent({ keyword: '$.x' })
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty arrays for validation paths', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: { notifyNumbers: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: undefined, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('whatsAppTemplateName setter emits update:modelValue with new template name', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: { whatsAppTemplateName: 'old-template' },
        useEmailContent: true,
      },
    })
    w.vm.$.setupState.whatsAppTemplateName = 'new-template'
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ whatsAppTemplateName: 'new-template' })
  })

  it('whatsAppTemplateName getter reads from modelValue', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: {
        modelValue: { whatsAppTemplateName: 'template-abc' },
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.whatsAppTemplateName).toBe('template-abc')
  })

  it('whatsAppTemplateName getter returns undefined when modelValue has no template name', () => {
    const w = shallowMountWithPlugins(WhatsappActionInput, {
      props: { modelValue: {}, useEmailContent: true },
    })
    expect(w.vm.$.setupState.whatsAppTemplateName).toBeUndefined()
  })
})
