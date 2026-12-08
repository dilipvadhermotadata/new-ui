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
    props: ['conversation', 'action', 'allowKnowledges', 'allowTemplates'],
    emits: ['change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TicketWorkActionInput from '../ticket-work-action-input.vue'

describe('ticket-work-action-input.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('handleChange merges change into modelValue and emits update:modelValue', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        action: { id: 1 },
        modelValue: { conversationDetails: 'existing', conversationFileAttachments: [] },
      },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'updated' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({
      conversationDetails: 'updated',
      conversationFileAttachments: [],
    })
  })

  it('handleChange works when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: { action: {}, modelValue: undefined },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'new' })
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ conversationDetails: 'new' })
  })

  it('handleChange merges multiple fields', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        action: { type: 'ticket_work' },
        modelValue: { conversationType: 'note', conversationDetails: 'old' },
      },
    })
    const state = w.vm.$.setupState
    state.handleChange({ conversationDetails: 'new', conversationFileAttachments: ['f.pdf'] })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[0][0]).toMatchObject({
      conversationType: 'note',
      conversationDetails: 'new',
      conversationFileAttachments: ['f.pdf'],
    })
  })

  it('mounts with full props', () => {
    const w = shallowMountWithPlugins(TicketWorkActionInput, {
      props: {
        action: { id: 99, type: 'ticket_work' },
        modelValue: {
          conversationDetails: 'body',
          conversationFileAttachments: [],
          conversationConsiderAsFirstResponse: false,
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
