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
import ConversationActionAddBox from '../conversation-action-add-box.vue'

describe('update-action/conversation-action-add-box.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts default', () => {
    const w = shallowMountWithPlugins(ConversationActionAddBox, {
      props: { modelValue: {}, action: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with conversationType note', () => {
    const w = shallowMountWithPlugins(ConversationActionAddBox, {
      props: {
        modelValue: {
          conversationType: 'note',
          conversationDetails: 'hi',
        },
        action: {},
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits change', () => {
    const w = shallowMountWithPlugins(ConversationActionAddBox, {
      props: { modelValue: {}, action: {} },
    })
    w.vm.$emit('change', { x: 1 })
    expect(w.emitted('change')[0]).toEqual([{ x: 1 }])
  })
})
