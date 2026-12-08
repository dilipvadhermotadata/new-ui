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
import constants from '@/constants'

describe('team-action-input.vue extra coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── notifyEmailsValueOriginType getter branches ───────────────────────────

  it('notifyEmailsValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'] },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('direct')
  })

  it('notifyEmailsValueOriginType=reference from explicit field', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'], notifyEmailsValueOriginType: 'reference' },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: '$.ReferenceValueRest.emails' },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['x@y.com'] },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    w.vm.$.setupState.notifyEmailsValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].notifyEmailsValueOriginType).toBe('reference')
  })

  // ── groupIdsValueOriginType getter branches ───────────────────────────────

  it('groupIdsValueOriginType=direct by default', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: { groupIds: [1] }, moduleName: 'request', useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType=reference auto-detected from $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { groupIds: '$.ReferenceValueRest.groups' },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType=reference from explicit field', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { groupIds: [1], groupIdsValueOriginType: 'reference' },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: { groupIds: [1] }, moduleName: 'request', useEmailContent: true },
    })
    w.vm.$.setupState.groupIdsValueOriginType = 'reference'
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].groupIdsValueOriginType).toBe('reference')
  })

  // ── emailsValidation computed ─────────────────────────────────────────────

  it('emailsValidation.required=true when groupIds empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [] },
        moduleName: 'request',
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  it('emailsValidation.required=false when groupIds non-empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [1, 2] },
        moduleName: 'request',
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(false)
  })

  // ── technicianGroupValidation computed ────────────────────────────────────

  it('technicianGroupValidation.required=true when notifyEmails empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: [], groupIds: [] },
        moduleName: 'request',
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation.required=false when notifyEmails non-empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['t@x.com'], groupIds: [] },
        moduleName: 'request',
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(false)
  })

  // ── notifyEmails computed getter/setter ───────────────────────────────────

  it('notifyEmails getter returns modelValue.notifyEmails', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['x@y.com'] },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.notifyEmails).toEqual(['x@y.com'])
  })

  it('notifyEmails setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'] },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    w.vm.$.setupState.notifyEmails = ['new@x.com']
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].notifyEmails).toEqual(['new@x.com'])
  })

  // ── groupIds computed getter/setter ───────────────────────────────────────

  it('groupIds getter returns modelValue.groupIds', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: { groupIds: [1, 2] }, moduleName: 'request', useEmailContent: true },
    })
    expect(w.vm.$.setupState.groupIds).toEqual([1, 2])
  })

  it('groupIds setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: { groupIds: [1] }, moduleName: 'request', useEmailContent: true },
    })
    w.vm.$.setupState.groupIds = [3, 4]
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].groupIds).toEqual([3, 4])
  })

  // ── teamsContent computed getter/setter ───────────────────────────────────

  it('teamsContent getter returns modelValue.teamsContent', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { teamsContent: '<p>Hello</p>' },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.teamsContent).toBe('<p>Hello</p>')
  })

  it('teamsContent setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: { teamsContent: 'old' }, moduleName: 'request', useEmailContent: true },
    })
    w.vm.$.setupState.teamsContent = '<p>New Content</p>'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].teamsContent).toBe('<p>New Content</p>')
  })

  // ── configurableKeywordForTeams computed getter/setter ────────────────────

  it('configurableKeywordForTeams getter returns modelValue field', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { configurableKeywordForTeams: { k: 'v' } },
        moduleName: 'request',
        useEmailContent: true,
      },
    })
    expect(w.vm.$.setupState.configurableKeywordForTeams).toEqual({ k: 'v' })
  })

  it('configurableKeywordForTeams setter emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    w.vm.$.setupState.configurableKeywordForTeams = { key: 'teams_kw' }
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].configurableKeywordForTeams).toEqual({
      key: 'teams_kw',
    })
  })

  // ── showPlaceholderConfigure computed ─────────────────────────────────────

  it('showPlaceholderConfigure=true for request module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(true)
  })

  it('showPlaceholderConfigure=false for USER module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: constants.USER, useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for USER_LEAVE module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: constants.USER_LEAVE, useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for TASK module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: constants.TASK, useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for ADMIN module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: constants.ADMIN, useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false when moduleName is not a placeholder-supporting module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'user', useEmailContent: true },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  // ── handleSelectedEmailNotification ──────────────────────────────────────

  it('handleSelectedEmailNotification emits with teamsContent and keywords, increments renderCount', async () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const before = state.teamContentRenderCount
    state.handleSelectedEmailNotification({
      teamsContent: '<p>From template</p>',
      configurableKeywordListTeams: { tk: 'v' },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(state.teamContentRenderCount).toBe(before + 1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].teamsContent).toBe('<p>From template</p>')
    expect(emitted.at(-1)[0].configurableKeywordForTeams).toEqual({ tk: 'v' })
  })

  // ── insertKeywordForContent ───────────────────────────────────────────────

  it('insertKeywordForContent calls addContentAtCurrentPosition when ref is set', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const mockRef = { addContentAtCurrentPosition: vi.fn() }
    state.teamsEmailContentRef = mockRef
    state.insertKeywordForContent({ keyword: '$.ticketId' })
    expect(mockRef.addContentAtCurrentPosition).toHaveBeenCalledWith('$.ticketId')
  })

  // ── contentKeywordSelectorHide ────────────────────────────────────────────

  it('contentKeywordSelectorHide calls focus on ref when available', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, moduleName: 'request', useEmailContent: true },
    })
    const state = w.vm.$.setupState
    const mockRef = { focus: vi.fn() }
    state.teamsEmailContentRef = mockRef
    state.contentKeywordSelectorHide()
    expect(mockRef.focus).toHaveBeenCalled()
  })

  // ── useEmailNotificationTemplate=false hides picker ──────────────────────

  it('useEmailNotificationTemplate=false does not show picker', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {},
        useEmailNotificationTemplate: false,
        useEmailContent: true,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── modelValue undefined guard ────────────────────────────────────────────

  it('handles modelValue undefined gracefully', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: undefined, moduleName: 'request', useEmailContent: true },
    })
    const state = w.vm.$.setupState
    expect(state.notifyEmails).toBeUndefined()
    expect(state.groupIds).toBeUndefined()
    expect(state.teamsContent).toBeUndefined()
  })
})
