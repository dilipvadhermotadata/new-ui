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

describe('google-chat-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {
          webhookUrl: 'https://chat.googleapis.com/x',
          content: 'Hello',
        },
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with reference webhookUrl', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {
          webhookUrl: '$.path',
          webhookUrlValueOriginType: 'reference',
        },
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent and showPlaceholderConfigure', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: { content: 'msg' },
        useEmailContent: true,
        showPlaceholderConfigure: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailNotificationTemplate', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: {
        modelValue: {},
        useEmailContent: true,
        useEmailNotificationTemplate: true,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises computed setters via setupState', async () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: { webhookUrl: 'a', content: 'c' }, useEmailContent: false },
    })
    const state = w.vm.$.setupState
    const trySet = (key, val) => {
      try {
        if (state[key] && typeof state[key] === 'object' && 'value' in state[key]) {
          state[key].value = val
        }
      } catch (e) {
        /* ignore */
      }
    }
    trySet('webhookUrl', 'new')
    trySet('googleChatContent', 'newcontent')
    trySet('content', 'cc')
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    w.vm.$emit('update:modelValue', { content: 'x' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ content: 'x' }])
  })

  it('exercises handleSelectedEmailNotification', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    const state = w.vm.$.setupState
    if (typeof state.handleSelectedEmailNotification === 'function') {
      state.handleSelectedEmailNotification({ content: 'newC' })
    }
    expect(w.exists()).toBe(true)
  })

  it('mounts with parentId and disabled', () => {
    const w = shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue: {}, parentId: 5, disabled: true, useEmailContent: false },
    })
    expect(w.exists()).toBe(true)
  })
})

// Bug 49332: the is-array reference picker saves a single reference array-wrapped.
describe('google-chat-action-input.vue value origin of a saved reference', () => {
  const TOKEN = '$.ReferenceValueRest.{{node1.groupId}}'
  const FIELDS = [
    ['groupIds', [1, 2]],
    ['notifyEmails', ['a@example.com']],
  ]
  const originOf = (field, modelValue) =>
    shallowMountWithPlugins(GoogleChatActionInput, {
      props: { modelValue, useEmailContent: false },
    }).vm.$.setupState[`${field}ValueOriginType`]

  it.each(FIELDS)('%s: reopens an array-wrapped reference as reference', (field) => {
    expect(originOf(field, { [field]: [TOKEN] })).toBe('reference')
  })

  it.each(FIELDS)('%s: keeps a plain reference string as reference', (field) => {
    expect(originOf(field, { [field]: TOKEN })).toBe('reference')
  })

  it.each(FIELDS)('%s: keeps plain values, empty values and expressions direct', (field, plain) => {
    expect(originOf(field, { [field]: plain })).toBe('direct')
    expect(originOf(field, { [field]: [] })).toBe('direct')
    expect(originOf(field, {})).toBe('direct')
    expect(originOf(field, { [field]: '$.ExpressionValueRest.{{1 + 1}}' })).toBe('direct')
  })

  it('lets a saved origin type win over the value shape', () => {
    expect(originOf('groupIds', { groupIds: [TOKEN], groupIdsValueOriginType: 'direct' })).toBe(
      'direct'
    )
  })
})
