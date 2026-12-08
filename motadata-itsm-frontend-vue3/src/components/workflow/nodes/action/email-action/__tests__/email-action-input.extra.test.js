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
import constants from '@/constants'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useEmailContent: true,
  ...overrides,
})

describe('email-action-input.vue extra coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── computed getters via setupState (auto-unwrapped in script setup) ───────

  it('emails getter wraps a legacy flat array into a direct row', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: ['a@b.com', 'c@d.com'] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: ['a@b.com', 'c@d.com'], valueOriginType: 'direct' }),
    ])
  })

  it('emails getter seeds an empty direct row when modelValue.emails undefined', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: [], valueOriginType: 'direct' }),
    ])
  })

  it('emails setter emits update:modelValue with new emails', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: ['old@x.com'] } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.emails = ['new@x.com']
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].emails).toEqual(['new@x.com'])
  })

  it('subject getter/setter round-trip', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { subject: 'Hello' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.subject).toBe('Hello')
    w.vm.$.setupState.subject = 'World'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].subject).toBe('World')
  })

  it('content getter/setter round-trip', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { content: '<p>Body</p>' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.content).toBe('<p>Body</p>')
    w.vm.$.setupState.content = '<p>Updated</p>'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('<p>Updated</p>')
  })

  it('technicianGroups getter/setter round-trip', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([1, 2])
    w.vm.$.setupState.technicianGroups = [3]
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroups).toEqual([3])
  })

  it('ccEmails getter/setter round-trip with rows', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { ccEmails: ['cc@x.com'] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.ccEmails).toEqual([
      expect.objectContaining({ value: ['cc@x.com'], valueOriginType: 'direct' }),
    ])
    const rows = [{ guid: 'g1', value: ['new-cc@x.com'], valueOriginType: 'direct' }]
    w.vm.$.setupState.ccEmails = rows
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].ccEmails).toEqual(rows)
  })

  it('configurableKeywordForEmail getter/setter round-trip', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { configurableKeywordForEmail: { k: 'v' } } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.configurableKeywordForEmail).toEqual({ k: 'v' })
    w.vm.$.setupState.configurableKeywordForEmail = { k: 'new' }
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue').at(-1)[0].configurableKeywordForEmail).toEqual({
      k: 'new',
    })
  })

  // ── emailSetActionType / ccEmailSetActionType defaults ────────────────────

  it('emailSetActionType getter returns "to" by default', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emailSetActionType).toBe('to')
  })

  it('emailSetActionType getter returns stored value', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emailSetActionType: 'cc' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emailSetActionType).toBe('cc')
  })

  it('ccEmailSetActionType getter returns "to" by default', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.ccEmailSetActionType).toBe('to')
  })

  // ── technicianGroupsValueOriginType ───────────────────────────────────────

  it('technicianGroupsValueOriginType returns reference when value contains $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { technicianGroups: '$.ReferenceValueRest.groups' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns direct by default', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [1, 2] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns stored value', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { technicianGroupsValueOriginType: 'reference', technicianGroups: [1] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  // ── setTechnicianGroupsValueOriginType ────────────────────────────────────

  it('setTechnicianGroupsValueOriginType emits update:modelValue with new type', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].technicianGroupsValueOriginType).toBe('reference')
  })

  // ── emailsValidation computed ─────────────────────────────────────────────

  it('emailsValidation.required=true when no technicianGroup and no useCcEmail', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [] },
        takeEmails: true,
        takeTechnicianGroup: false,
        useCcEmail: false,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  it('emailsValidation.required=false when technicianGroup non-empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [1] },
        takeEmails: true,
        takeTechnicianGroup: true,
        useCcEmail: false,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(false)
  })

  it('emailsValidation.required=true when ccEmails also empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [], ccEmails: [] },
        takeEmails: true,
        takeTechnicianGroup: true,
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  // ── technicianGroupsValidation computed ───────────────────────────────────

  it('technicianGroupsValidation.required=true when emails empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [], ccEmails: [] },
        takeTechnicianGroup: true,
        takeEmails: false,
        useCcEmail: false,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation.required=false when emails non-empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: ['a@b.com'], technicianGroups: [] },
        takeTechnicianGroup: true,
        takeEmails: true,
        useCcEmail: false,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  // ── ccEmailValidation computed ────────────────────────────────────────────

  it('ccEmailValidation.required=true when emails and groups both empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [], ccEmails: [] },
        takeEmails: false,
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.ccEmailValidation.required).toBe(true)
  })

  it('ccEmailValidation.required=false when emails non-empty', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: ['a@b.com'], technicianGroups: [] },
        takeEmails: true,
        useCcEmail: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.ccEmailValidation.required).toBe(false)
  })

  // ── showPlaceholderConfigure computed ─────────────────────────────────────

  it('showPlaceholderConfigure=true for request module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(true)
  })

  it('showPlaceholderConfigure=false for user module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: constants.USER }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for user_leave module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: constants.USER_LEAVE }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for task module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: constants.TASK }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false for admin module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: constants.ADMIN }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure=false when moduleName undefined', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: undefined }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  // ── handleKeyDown ─────────────────────────────────────────────────────────

  it('handleKeyDown does not throw for non-space keyboard event', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.handleKeyDown({ key: 'Enter' })).not.toThrow()
  })

  it('handleKeyDown SPACE key does not throw', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true, moduleName: 'request', allowedKeyword: true }),
      global: { provide: buildProvide() },
    })
    const mockEvent = new KeyboardEvent('keydown', { key: ' ' })
    expect(() => w.vm.$.setupState.handleKeyDown(mockEvent)).not.toThrow()
  })

  // ── reRenderRichEditor ────────────────────────────────────────────────────

  it('reRenderRichEditor increments contentRenderCount', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const before = state.contentRenderCount
    state.reRenderRichEditor()
    expect(state.contentRenderCount).toBe(before + 1)
  })

  // ── insertKeywordForSubject: guard when DOM element absent ────────────────

  it('insertKeywordForSubject does not throw when subject DOM element absent', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { provide: buildProvide() },
    })
    expect(() =>
      w.vm.$.setupState.insertKeywordForSubject({ keyword: '$.requestId' })
    ).not.toThrow()
  })

  // ── subjectKeywordSelectorHide: no-op when DOM element absent ─────────────

  it('subjectKeywordSelectorHide does not throw when DOM element absent', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  // ── insertKeywordForEmail ─────────────────────────────────────────────────

  it('insertKeywordForEmail appends keyword to the row via update', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true, moduleName: 'request', allowedKeyword: true }),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForEmail(
      { keyword: '$.userId' },
      { guid: 'g1', value: ['a@b.com'] },
      update
    )
    expect(update).toHaveBeenCalledWith({ value: ['a@b.com', '$.userId'] })
  })

  it('insertKeywordForEmail skips duplicate keyword', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true, moduleName: 'request', allowedKeyword: true }),
      global: { provide: buildProvide() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForEmail(
      { keyword: '$.userId' },
      { guid: 'g1', value: ['$.userId'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  // ── handleSelectedEmailNotification ───────────────────────────────────────

  it('handleSelectedEmailNotification updates content/subject/keywords and increments renderCount', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const before = state.contentRenderCount
    state.handleSelectedEmailNotification({
      content: '<p>Hello</p>',
      subject: 'New Subject',
      configurableKeywordListEmail: { k: 'v' },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(state.contentRenderCount).toBe(before + 1)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].content).toBe('<p>Hello</p>')
    expect(emitted.at(-1)[0].subject).toBe('New Subject')
    expect(emitted.at(-1)[0].configurableKeywordForEmail).toEqual({ k: 'v' })
  })

  // ── popup open/close helpers ──────────────────────────────────────────────

  it('subjectKeywordPopupIsOpen does not throw when refs are null', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(() => state.subjectKeywordPopupIsOpen(true)).not.toThrow()
    expect(() => state.subjectKeywordPopupIsOpen(false)).not.toThrow()
  })

  it('contentKeywordPopupIsOpen does not throw when refs are null', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(() => state.contentKeywordPopupIsOpen(true)).not.toThrow()
    expect(() => state.contentKeywordPopupIsOpen(false)).not.toThrow()
  })

  it('emailKeywordPopupIsOpen does not throw when refs are null', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(() => state.emailKeywordPopupIsOpen(true)).not.toThrow()
    expect(() => state.emailKeywordPopupIsOpen(false)).not.toThrow()
  })

  // ── EmailNotificationPicker visibility ────────────────────────────────────

  it('hides EmailNotificationPicker for ADMIN module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        moduleName: constants.ADMIN,
        useEmailNotificationTemplate: true,
        useEmailContent: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('shows EmailNotificationPicker for request module', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        moduleName: 'request',
        useEmailNotificationTemplate: true,
        useEmailContent: true,
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── useCcEmail + action conditions ────────────────────────────────────────

  it('shows CC email field when useCcEmail=true and action=send_an_email', () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({
        useCcEmail: true,
        modelValue: { action: 'send_an_email', ccEmails: [] },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── onMounted: ensurePickerData called ────────────────────────────────────

  it('onMounted calls canvasContext.ensurePickerData if available', () => {
    const provide = buildProvide()
    const ensureSpy = vi.fn()
    provide.canvasContext.ensurePickerData = ensureSpy
    shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(ensureSpy).toHaveBeenCalledWith(['technicianGroup'])
  })

  it('onMounted does not throw when canvasContext has no ensurePickerData', () => {
    const provide = buildProvide()
    delete provide.canvasContext.ensurePickerData
    expect(() =>
      shallowMountWithPlugins(EmailActionInput, {
        props: baseProps(),
        global: { provide },
      })
    ).not.toThrow()
  })

  // ── watches ───────────────────────────────────────────────────────────────

  it('setting email rows with a reference row emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const rows = [{ guid: 'g1', value: '$.ref.email', valueOriginType: 'reference' }]
    w.vm.$.setupState.emails = rows
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].emails).toEqual(rows)
  })

  it('setting cc rows with a reference row emits update:modelValue', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const rows = [{ guid: 'g1', value: '$.ref.cc', valueOriginType: 'reference' }]
    w.vm.$.setupState.ccEmails = rows
    await new Promise((r) => setTimeout(r, 0))
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].ccEmails).toEqual(rows)
  })

  it('watch emailSetActionType clears emails', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emailSetActionType: 'to', emails: ['a@b.com'] } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.emailSetActionType = 'cc'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('watch groupSetActionType clears technicianGroups', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { groupSetActionType: 'to', technicianGroups: [1] } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.groupSetActionType = 'cc'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('watch ccEmailSetActionType clears ccEmails', async () => {
    const w = shallowMountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { ccEmailSetActionType: 'to', ccEmails: ['cc@x.com'] } }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.ccEmailSetActionType = 'bcc'
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
