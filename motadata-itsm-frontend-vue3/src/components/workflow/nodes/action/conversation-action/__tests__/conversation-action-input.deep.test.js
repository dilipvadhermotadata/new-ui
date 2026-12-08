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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ConversationActionInput from '../conversation-action-input.vue'

describe('conversation-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- initial formData setup ---
  it('initializes formData with defaults when modelValue is empty', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.conversationType).toBeNull()
    expect(fd.participantIds).toEqual([])
    expect(fd.message).toBe('')
    expect(fd.notificationOptions).toEqual(['email'])
    expect(fd.scheduleTime).toBeNull()
    expect(fd.repeatOption).toBeNull()
  })

  it('initializes formData from modelValue', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'scheduled',
          message: 'Hello',
          scheduleTime: '2026-01-01',
        },
      },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.conversationType).toBe('scheduled')
    expect(fd.message).toBe('Hello')
    expect(fd.scheduleTime).toBe('2026-01-01')
  })

  // --- conversationTypeOptions ---
  it('conversationTypeOptions contains immediate and scheduled', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.conversationTypeOptions
    expect(opts.map((o) => o.value)).toContain('immediate')
    expect(opts.map((o) => o.value)).toContain('scheduled')
  })

  // --- notificationOptionsList ---
  it('notificationOptionsList contains email, inApp, sms', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.notificationOptionsList
    const values = opts.map((o) => o.value)
    expect(values).toContain('email')
    expect(values).toContain('inApp')
    expect(values).toContain('sms')
  })

  // --- repeatOptionsList ---
  it('repeatOptionsList contains daily, weekly, monthly', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    const opts = w.vm.$.setupState.repeatOptionsList
    const values = opts.map((o) => o.value)
    expect(values).toContain('daily')
    expect(values).toContain('weekly')
    expect(values).toContain('monthly')
  })

  // --- handleConversationTypeChange ---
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

  it('handleConversationTypeChange does NOT clear when conversationType === scheduled', () => {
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
    expect(state.formData.scheduleTime).toBe('2026-01-01')
    expect(state.formData.repeatOption).toBe('daily')
  })

  // --- formData watcher emits update:modelValue ---
  it('formData deep watch emits update:modelValue on change', async () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: { conversationType: 'immediate' } },
    })
    w.vm.$.setupState.formData.message = 'Hello watchers'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].message).toBe('Hello watchers')
  })

  it('formData watcher spreads all formData fields into emit', async () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {
          conversationType: 'scheduled',
          participantIds: [1, 2],
          scheduleTime: '2026-01-01',
        },
      },
    })
    w.vm.$.setupState.formData.message = 'Updated'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    const last = emitted[emitted.length - 1][0]
    expect(last.conversationType).toBe('scheduled')
    expect(last.participantIds).toEqual([1, 2])
  })

  // --- modelValue watcher syncs formData ---
  it('modelValue watcher syncs formData when props change', async () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: { conversationType: 'immediate', message: 'Old' } },
    })
    await w.setProps({ modelValue: { conversationType: 'scheduled', message: 'New' } })
    await nextTick()
    expect(w.vm.$.setupState.formData.message).toBe('New')
    expect(w.vm.$.setupState.formData.conversationType).toBe('scheduled')
  })

  it('formData initializes attachments as []', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.formData.attachments).toEqual([])
  })

  it('mounts with all optional props', () => {
    const w = shallowMountWithPlugins(ConversationActionInput, {
      props: {
        modelValue: {},
        showLabels: true,
        availableKeywords: ['$.keyword1'],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'top',
        fieldActionTypeMap: { a: 'b' },
        fieldDetailsMap: { c: 'd' },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
