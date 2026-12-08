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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'team-guid') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TeamActionInput from '../team-action-input.vue'

const baseProps = (overrides = {}) => ({
  modelValue: {},
  moduleName: 'request',
  useEmailContent: true,
  ...overrides,
})

describe('team-action-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- notifyEmailsValueOriginType ---

  it('notifyEmailsValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { notifyEmailsValueOriginType: 'reference' } }),
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType detects reference string', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { notifyEmails: '$.ReferenceValueRest.email' } }),
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('reference')
  })

  it('notifyEmailsValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    expect(w.vm.$.setupState.notifyEmailsValueOriginType).toBe('direct')
  })

  it('notifyEmailsValueOriginType setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.notifyEmailsValueOriginType = 'reference'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      notifyEmailsValueOriginType: 'reference',
    })
  })

  // --- groupIdsValueOriginType ---

  it('groupIdsValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { groupIdsValueOriginType: 'reference' } }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { groupIds: '$.ReferenceValueRest.group' } }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('reference')
  })

  it('groupIdsValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    expect(w.vm.$.setupState.groupIdsValueOriginType).toBe('direct')
  })

  it('groupIdsValueOriginType setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.groupIdsValueOriginType = 'reference'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupIdsValueOriginType: 'reference' })
  })

  // --- emailsValidation ---

  it('emailsValidation required=true when groupIds empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { groupIds: [] } }),
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  it('emailsValidation required=false when groupIds has items', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { groupIds: [1] } }),
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(false)
  })

  // --- technicianGroupValidation ---

  it('technicianGroupValidation required=true when notifyEmails empty', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { notifyEmails: [] } }),
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(true)
  })

  it('technicianGroupValidation required=false when notifyEmails has items', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { notifyEmails: ['a@b.com'] } }),
    })
    expect(w.vm.$.setupState.technicianGroupValidation.required).toBe(false)
  })

  // --- notifyEmails computed ---

  it('notifyEmails getter reads modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { notifyEmails: ['x@y.com'] } }),
    })
    expect(w.vm.$.setupState.notifyEmails).toEqual(['x@y.com'])
  })

  it('notifyEmails setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.notifyEmails = ['z@z.com']
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ notifyEmails: ['z@z.com'] })
  })

  // --- groupIds computed ---

  it('groupIds getter reads modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { groupIds: [3] } }),
    })
    expect(w.vm.$.setupState.groupIds).toEqual([3])
  })

  it('groupIds setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.groupIds = [7]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupIds: [7] })
  })

  // --- teamsContent computed ---

  it('teamsContent getter reads modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { teamsContent: '<p>Hello</p>' } }),
    })
    expect(w.vm.$.setupState.teamsContent).toBe('<p>Hello</p>')
  })

  it('teamsContent setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.teamsContent = '<p>World</p>'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ teamsContent: '<p>World</p>' })
  })

  // --- configurableKeywordForTeams ---

  it('configurableKeywordForTeams getter reads modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: { configurableKeywordForTeams: [{ k: 'v' }] } }),
    })
    expect(w.vm.$.setupState.configurableKeywordForTeams).toEqual([{ k: 'v' }])
  })

  it('configurableKeywordForTeams setter emits update', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    w.vm.$.setupState.configurableKeywordForTeams = [{ key: 'kw' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      configurableKeywordForTeams: [{ key: 'kw' }],
    })
  })

  // --- showPlaceholderConfigure ---

  it('showPlaceholderConfigure=false for USER module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ moduleName: 'user' }),
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for TASK module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ moduleName: 'task' }),
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for ADMIN module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ moduleName: 'admin' }),
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false when moduleName is not a placeholder-supporting module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ moduleName: 'user' }),
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=true for request module', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ moduleName: 'request' }),
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(true)
  })

  // --- insertKeywordForContent ---

  it('insertKeywordForContent calls addContentAtCurrentPosition on ref', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps(),
    })
    const mockRef = { addContentAtCurrentPosition: vi.fn() }
    w.vm.$.setupState.teamsEmailContentRef = mockRef
    w.vm.$.setupState.insertKeywordForContent({ keyword: 'KW_TOKEN' })
    expect(mockRef.addContentAtCurrentPosition).toHaveBeenCalledWith('KW_TOKEN')
  })

  // --- contentKeywordSelectorHide ---

  it('contentKeywordSelectorHide calls focus on teamsEmailContentRef', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps(),
    })
    const mockRef = { focus: vi.fn() }
    w.vm.$.setupState.teamsEmailContentRef = mockRef
    w.vm.$.setupState.contentKeywordSelectorHide()
    expect(mockRef.focus).toHaveBeenCalled()
  })

  // --- handleSelectedEmailNotification ---

  it('handleSelectedEmailNotification emits update with teamsContent and configurableKeywordListTeams', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: {} }),
    })
    const beforeCount = w.vm.$.setupState.teamContentRenderCount
    w.vm.$.setupState.handleSelectedEmailNotification({
      teamsContent: '<p>From Template</p>',
      configurableKeywordListTeams: [{ key: 'k1' }],
    })
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      teamsContent: '<p>From Template</p>',
      configurableKeywordForTeams: [{ key: 'k1' }],
    })
    expect(w.vm.$.setupState.teamContentRenderCount).toBe(beforeCount + 1)
  })

  // --- null modelValue guards ---

  it('handles null modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: baseProps({ modelValue: null }),
    })
    expect(w.vm.$.setupState.notifyEmails).toBeUndefined()
    expect(w.vm.$.setupState.groupIds).toBeUndefined()
    expect(w.vm.$.setupState.teamsContent).toBeUndefined()
  })
})
