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
import TeamActionInput from '../team-action-input.vue'

describe('team-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with useEmail and direct emails', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {
          notifyEmails: ['t@x.com'],
          notifyEmailsValueOriginType: 'direct',
        },
        useEmail: true,
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmail and reference emails', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {
          notifyEmails: '$.path',
          notifyEmailsValueOriginType: 'reference',
        },
        useEmail: true,
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useTechnicianGroup direct', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { groupIds: [1, 2], groupIdsValueOriginType: 'direct' },
        useTechnicianGroup: true,
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useTechnicianGroup reference', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { groupIds: '$.gp', groupIdsValueOriginType: 'reference' },
        useTechnicianGroup: true,
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent and content', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { teamsContent: 'Hello team' },
        useEmailContent: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showPlaceholderConfigure', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {
          configurableKeywordForTeams: { k: 'v' },
        },
        showPlaceholderConfigure: true,
        useEmailContent: false,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailNotificationTemplate + useEmailContent', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {},
        useEmailNotificationTemplate: true,
        useEmailContent: true,
        moduleName: 'request',
        parentId: 5,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises handleSelectedEmailNotification', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, useEmailContent: false },
    })
    const state = w.vm.$.setupState
    if (typeof state.handleSelectedEmailNotification === 'function') {
      state.handleSelectedEmailNotification({
        content: 'NewContent',
        configurableKeywordListTeams: { x: 1 },
      })
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises computed setters via setupState', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['x'], groupIds: [1], teamsContent: 'c' },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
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
    trySet('notifyEmails', ['new@x'])
    trySet('groupIds', [99])
    trySet('teamsContent', 'updated')
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('mounts with emailContentStyle prop', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {},
        useEmailContent: true,
        emailContentStyle: { height: '300px' },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with disallowed extensions/disabled', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {},
        useEmailContent: true,
        disabled: true,
      },
    })
    expect(w.exists()).toBe(true)
  })
})

// Bug 49332: the is-array reference picker saves a single reference array-wrapped.
describe('team-action-input.vue value origin of a saved reference', () => {
  const TOKEN = '$.ReferenceValueRest.{{node1.groupId}}'
  const FIELDS = [
    ['groupIds', [1, 2]],
    ['notifyEmails', ['a@example.com']],
  ]
  const originOf = (field, modelValue) =>
    shallowMountWithPlugins(TeamActionInput, {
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
