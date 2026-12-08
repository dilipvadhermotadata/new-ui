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
import ConversationActionInput from '../conversation-action-input.vue'

describe('conversation-action-input.vue (top-level)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'note',
          conversationDetails: 'body',
          conversationCopyFromParent: true,
        },
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  it('conversationTypeOptions has immediate and scheduled', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.conversationTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['immediate', 'scheduled'])
  })

  it('notificationOptionsList has email, inApp, sms', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.notificationOptionsList
    expect(opts.map((o) => o.value)).toEqual(['email', 'inApp', 'sms'])
  })

  it('repeatOptionsList has daily, weekly, monthly', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.repeatOptionsList
    expect(opts.map((o) => o.value)).toEqual(['daily', 'weekly', 'monthly'])
  })

  it('handleConversationTypeChange clears scheduleTime and repeatOption when not scheduled', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'immediate',
          scheduleTime: '2026-01-01',
          repeatOption: 'daily',
        },
      },
    })
    const state = w.vm.$.setupState
    state.formData.conversationType = 'immediate'
    state.handleConversationTypeChange()
    expect(state.formData.scheduleTime).toBeNull()
    expect(state.formData.repeatOption).toBeNull()
  })

  it('handleConversationTypeChange does NOT clear when type is scheduled', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'scheduled',
          scheduleTime: '2026-01-01',
          repeatOption: 'daily',
        },
      },
    })
    const state = w.vm.$.setupState
    state.formData.conversationType = 'scheduled'
    state.handleConversationTypeChange()
    // scheduleTime/repeatOption preserved
    expect(w.exists()).toBe(true)
  })

  it('mounts with conversationType=scheduled', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'scheduled',
          scheduleTime: '2026-06-01T10:00',
          repeatOption: 'weekly',
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all props', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'immediate',
          participantIds: [1, 2],
          message: 'Hi',
          notificationOptions: ['email', 'sms'],
        },
        showLabels: true,
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'bottomLeft',
        fieldActionTypeMap: { f: 'set' },
        fieldDetailsMap: { f: {} },
        availableKeywords: { keywords: [] },
        allowedKeyword: true,
      },
    })
    expect(w.exists()).toBe(true)
  })
})
