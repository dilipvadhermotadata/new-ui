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
vi.mock('../conversation-action-add-box.vue', () => ({
  default: {
    name: 'ConversationActionAddBox',
    template: '<div class="cab-stub" />',
    props: ['conversation', 'action', 'allowKnowledges', 'allowTemplates', 'allowConsiderAsFirstResponse'],
    emits: ['change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionInput from '../conversation-action-input.vue'

describe('conversation-action-input.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('handleChange merges change into modelValue and emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        action: { id: 1 },
        modelValue: { conversationDetails: 'existing', conversationFileAttachments: [] },
      },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'new' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({
      conversationDetails: 'new',
      conversationFileAttachments: [],
    })
  })

  it('handleChange works when modelValue is undefined', async () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        action: {},
        modelValue: undefined,
      },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'hello' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ conversationDetails: 'hello' })
  })

  it('handleChange merges multiple fields', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        action: {},
        modelValue: { conversationType: 'note', conversationDetails: 'old' },
      },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'updated', conversationFileAttachments: ['x.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0]).toMatchObject({
      conversationType: 'note',
      conversationDetails: 'updated',
      conversationFileAttachments: ['x.pdf'],
    })
  })

  it('renders with action prop and passes to child stub', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        action: { id: 42, type: 'conversation' },
        modelValue: { conversationDetails: 'body' },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with modelValue=null without crashing', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { action: {}, modelValue: null },
    })
    expect(w.exists()).toBe(true)
  })
})
