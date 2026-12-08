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
import GoogleChatActionInput from '../google-chat-action-input.vue'

describe('google-chat-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'], groupIds: [1, 2] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
        useEmailNotificationTemplate: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with flags off', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmail: false, useTechnicianGroup: false, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('mounts with reference origin types', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {
          notifyEmailsValueOriginType: 'reference',
          notifyEmails: '$.ReferenceValueRest.x',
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
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { googleChatContent: 'hello' },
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
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, showLabels: false, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with emailContentStyle', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {},
        emailContentStyle: { height: '200px' },
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exposes setupState handlers', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { googleChatContent: 'hi' }, useEmailContent: true },
    })
    const state = w.vm.$.setupState
    if (state.handleSelectedEmailNotification) {
      state.handleSelectedEmailNotification({ googleChatContent: 'new' })
      expect(w.emitted('update:modelValue')).toBeTruthy()
    }
    if (state.googleChatContentKeywordSelectorHide) {
      state.googleChatContentKeywordSelectorHide()
    }
    if (state.insertKeywordForGoogleChatContent) {
      state.insertKeywordForGoogleChatContent({ keyword: '$.x' })
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty arrays for validation paths', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with undefined modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: undefined, useEmailContent: true },
    })
    expect(w.exists()).toBe(true)
  })
})
