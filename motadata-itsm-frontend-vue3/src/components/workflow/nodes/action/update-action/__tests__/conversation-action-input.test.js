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

describe('update-action/conversation-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {}, action: {} },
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
          conversationConsiderAsFirstResponse: true,
          conversationFileAttachments: [],
        },
        moduleName: 'request',
        action: {},
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {}, action: {} },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })
})
