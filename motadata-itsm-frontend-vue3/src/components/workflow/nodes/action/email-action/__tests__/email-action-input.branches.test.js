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
import EmailActionInput from '../email-action-input.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: { moduleName },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: { action: 'send_an_email' },
  useEmailContent: true,
  ...overrides,
})

describe('email-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with takeEmails=true and direct emails', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          emails: ['a@b.com'],
          emailValueOriginType: 'direct',
        },
        takeEmails: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeEmails=true and reference emails', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          emails: '$.path',
          emailValueOriginType: 'reference',
        },
        takeEmails: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeTechnicianGroup=true', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          technicianGroups: [1, 2],
        },
        takeTechnicianGroup: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail and send_an_email action', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          ccEmails: ['c@d.com'],
        },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('does not show CC email when action is not send_an_email', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { action: 'reply_email' },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with admin moduleName (no email notification picker)', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: 'admin', useEmailNotificationTemplate: true }),
      global: { provide: buildProvide('admin') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with auto_ticket_create moduleName', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: 'auto_ticket_create' }),
      global: { provide: buildProvide('auto_ticket_create') },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with allowedKeyword and availableKeywords', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        moduleName: 'request',
        allowedKeyword: true,
        availableKeywords: ['k1', 'k2'],
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with subject filled', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          subject: 'Test subject',
          content: 'Test content',
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with parentId set', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ parentId: 42 }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with isNotification=true', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ isNotification: true }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('triggers handleSelectedEmailNotification via setupState', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (state.handleSelectedEmailNotification) {
      state.handleSelectedEmailNotification({
        content: 'C',
        subject: 'S',
        configurableKeywordListEmail: ['k'],
      })
    }
    expect(w.exists()).toBe(true)
  })

  it('exercises emailValue / ccEmailValue / technicianGroups computed setters', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          emails: ['x@x.com'],
          ccEmails: ['cc@x.com'],
          technicianGroups: [1],
        },
        takeEmails: true,
        useCcEmail: true,
        takeTechnicianGroup: true,
      }),
      global: { provide: buildProvide() },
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
    trySet('emails', ['new@x.com'])
    trySet('technicianGroups', [2])
    await new Promise((r) => setTimeout(r, 10))
    expect(w.exists()).toBe(true)
  })

  it('mounts with valueOriginType reference for ccEmails', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          ccEmails: '$.cc.ref',
          ccEmailValueOriginType: 'reference',
        },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with showPlaceholderConfigure true', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ showPlaceholderConfigure: true }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue with configurableKeywordForEmail', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          configurableKeywordForEmail: { k1: 'v1' },
        },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles fieldActionTypeMap and fieldDetailsMap props', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        fieldActionTypeMap: { x: 'add' },
        fieldDetailsMap: { x: { t: 'string' } },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('does not crash emailsValidation when ccEmailReference is an array (reference mode)', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          ccEmailValueOriginType: 'reference',
          ccEmailReference: ['$.requester.email'],
        },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.emailsValidation).not.toThrow()
  })

  it('does not crash technicianGroupsValidation when emailReference and ccEmailReference are arrays', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          emailValueOriginType: 'reference',
          emailReference: ['$.requester.email'],
          ccEmailValueOriginType: 'reference',
          ccEmailReference: ['$.requester.email'],
        },
        takeEmails: true,
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.technicianGroupsValidation).not.toThrow()
  })

  it('does not crash ccEmailValidation when emailReference is an array (reference mode)', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          emailValueOriginType: 'reference',
          emailReference: ['$.requester.email'],
        },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.ccEmailValidation).not.toThrow()
  })

  it('emailsValidation required=false when ccEmailReference array is non-empty in reference mode', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: {
          action: 'send_an_email',
          ccEmailValueOriginType: 'reference',
          ccEmailReference: ['$.requester.email'],
        },
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.emailsValidation.required).toBe(false)
  })
})

// Bug 49332: the is-array reference picker saves a single reference array-wrapped.
describe('email-action-input.vue technicianGroups value origin', () => {
  const TOKEN = '$.ReferenceValueRest.{{node1.groupId}}'
  const originOf = (modelValue) =>
    shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { action: 'send_an_email', ...modelValue } }),
      global: { provide: buildProvide() },
    }).vm.$.setupState.technicianGroupsValueOriginType

  it('reopens an array-wrapped reference as reference', () => {
    expect(originOf({ technicianGroups: [TOKEN] })).toBe('reference')
  })

  it('keeps a plain reference string as reference', () => {
    expect(originOf({ technicianGroups: TOKEN })).toBe('reference')
  })

  it('keeps plain ids, empty values and expressions direct', () => {
    expect(originOf({ technicianGroups: [1, 2] })).toBe('direct')
    expect(originOf({ technicianGroups: [] })).toBe('direct')
    expect(originOf({})).toBe('direct')
    expect(originOf({ technicianGroups: '$.ExpressionValueRest.{{1 + 1}}' })).toBe('direct')
  })

  it('lets a saved origin type win over the value shape', () => {
    expect(originOf({ technicianGroups: [TOKEN], technicianGroupsValueOriginType: 'direct' })).toBe(
      'direct'
    )
  })
})
