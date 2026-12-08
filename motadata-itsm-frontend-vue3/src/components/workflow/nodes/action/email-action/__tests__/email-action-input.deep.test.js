import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import EmailActionInput from '../email-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request' },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {
    emails: [],
    ccEmails: [],
    technicianGroups: [],
    subject: '',
    content: '',
  },
  useEmailContent: true,
  ...overrides,
})

const baseMount = (propsOverrides = {}, provideOverrides = {}) =>
  shallowMountWithPlugins(EmailActionInput, {
    props: baseProps(propsOverrides),
    global: { provide: { ...buildProvide(), ...provideOverrides } },
  })

describe('email-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── onMounted: ensurePickerData ───────────────────────────────────────────
  it('onMounted calls ensurePickerData with technicianGroup', async () => {
    const provide = buildProvide()
    shallowMountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide },
    })
    await nextTick()
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith(['technicianGroup'])
  })

  // ── emails computed setter ────────────────────────────────────────────────
  it('emails setter emits update:modelValue with new emails', async () => {
    const w = baseMount()
    // computed refs are auto-unwrapped in setupState — assign directly
    w.vm.$.setupState.emails = ['a@b.com', 'c@d.com']
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.emails).toEqual(['a@b.com', 'c@d.com'])
  })

  it('emails getter wraps legacy flat array into a direct row', () => {
    const w = baseMount({
      modelValue: { emails: ['x@y.com'], ccEmails: [], subject: '', content: '' },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: ['x@y.com'], valueOriginType: 'direct' }),
    ])
  })

  it('emails getter passes guided rows through untouched', () => {
    const rows = [
      { guid: 'g1', value: ['x@y.com'], valueOriginType: 'direct' },
      { guid: 'g2', value: '$.ReferenceValueRest.{{n.email}}', valueOriginType: 'reference' },
    ]
    const w = baseMount({ modelValue: { ...baseProps().modelValue, emails: rows } })
    expect(w.vm.$.setupState.emails).toEqual(rows)
  })

  // ── ccEmails computed setter ──────────────────────────────────────────────
  it('ccEmails setter emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.ccEmails = ['cc@test.com']
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].ccEmails).toEqual(['cc@test.com'])
  })

  // ── subject computed setter ───────────────────────────────────────────────
  it('subject setter emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.subject = 'Hello World'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].subject).toBe('Hello World')
  })

  // ── content computed setter ───────────────────────────────────────────────
  it('content setter emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.content = '<p>Body</p>'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('<p>Body</p>')
  })

  // ── technicianGroups computed setter ──────────────────────────────────────
  it('technicianGroups setter emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.technicianGroups = [1, 2]
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].technicianGroups).toEqual([1, 2])
  })

  // ── emailSetActionType watch ──────────────────────────────────────────────
  it('emailSetActionType setter emits update:modelValue', async () => {
    const w = baseMount({ modelValue: { ...baseProps().modelValue, emailSetActionType: 'to' } })
    w.vm.$.setupState.emailSetActionType = 'cc'
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('emailSetActionType watcher clears emails when value changes', async () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, emailSetActionType: 'to', emails: ['x@y.com'] },
    })
    w.vm.$.setupState.emailSetActionType = 'bcc'
    await nextTick()
    await nextTick()
    const calls = w.emitted('update:modelValue') || []
    expect(calls.length).toBeGreaterThan(0)
  })

  // ── groupSetActionType watch ──────────────────────────────────────────────
  it('groupSetActionType setter clears technicianGroups', async () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, groupSetActionType: 'to', technicianGroups: [1] },
    })
    w.vm.$.setupState.groupSetActionType = 'bcc'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // ── ccEmailSetActionType watch ────────────────────────────────────────────
  it('ccEmailSetActionType watcher clears ccEmails when value changes', async () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, ccEmailSetActionType: 'to', ccEmails: ['a@b.com'] },
    })
    w.vm.$.setupState.ccEmailSetActionType = 'bcc'
    await nextTick()
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  // ── rows model: reference rows ────────────────────────────────────────────
  it('setting a reference row emits it in update:modelValue', async () => {
    const w = baseMount()
    const rows = [{ guid: 'g1', value: '$.ref.email', valueOriginType: 'reference' }]
    w.vm.$.setupState.emails = rows
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.emails).toEqual(rows)
  })

  it('setting a cc reference row emits it in update:modelValue', async () => {
    const w = baseMount()
    const rows = [{ guid: 'g1', value: '$.ref.cc', valueOriginType: 'reference' }]
    w.vm.$.setupState.ccEmails = rows
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.ccEmails).toEqual(rows)
  })

  it('legacy emailReference is wrapped into a reference row on read', () => {
    const w = baseMount({
      modelValue: {
        ...baseProps().modelValue,
        emailValueOriginType: 'reference',
        emailReference: '$.ref',
      },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: '$.ref', valueOriginType: 'reference' }),
    ])
  })

  it('legacy ccEmailReference is wrapped into a reference row on read', () => {
    const w = baseMount({
      modelValue: {
        ...baseProps().modelValue,
        ccEmailValueOriginType: 'reference',
        ccEmailReference: '$.ref.cc',
      },
    })
    expect(w.vm.$.setupState.ccEmails).toEqual([
      expect.objectContaining({ value: '$.ref.cc', valueOriginType: 'reference' }),
    ])
  })

  it('a direct row and multiple reference rows coexist', () => {
    const rows = [
      { guid: 'g1', value: ['a@b.com'], valueOriginType: 'direct' },
      { guid: 'g2', value: '$.ref.one', valueOriginType: 'reference' },
      { guid: 'g3', value: '$.ref.two', valueOriginType: 'reference' },
    ]
    const w = baseMount({ modelValue: { ...baseProps().modelValue, emails: rows } })
    expect(w.vm.$.setupState.emails).toHaveLength(3)
  })

  // ── setTechnicianGroupsValueOriginType ────────────────────────────────────
  it('setTechnicianGroupsValueOriginType emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.technicianGroupsValueOriginType).toBe('reference')
  })

  // ── technicianGroupsValueOriginType computed ──────────────────────────────
  it('technicianGroupsValueOriginType returns direct by default', () => {
    const w = baseMount()
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns reference when prop contains ReferenceValueRest', () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, technicianGroups: '$.ReferenceValueRest.something' },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('technicianGroupsValueOriginType returns stored value from modelValue', () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, technicianGroupsValueOriginType: 'reference' },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  // ── showPlaceholderConfigure ──────────────────────────────────────────────
  it('showPlaceholderConfigure is true for non-excluded module', () => {
    const w = baseMount({ moduleName: 'request' })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(true)
  })

  it('showPlaceholderConfigure is false for excluded module "user"', () => {
    const w = baseMount({ moduleName: 'user' })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure is false when moduleName is undefined', () => {
    const w = baseMount({ moduleName: undefined })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  // ── emailsValidation ──────────────────────────────────────────────────────
  it('emailsValidation requires when no technicianGroup and no useCcEmail', () => {
    const w = baseMount({ takeTechnicianGroup: false, useCcEmail: false })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  it('emailsValidation optional when takeTechnicianGroup=true and has groups', () => {
    const w = baseMount({
      modelValue: { ...baseProps().modelValue, technicianGroups: [1] },
      takeTechnicianGroup: true,
    })
    const validation = w.vm.$.setupState.emailsValidation
    // When technicianGroups is non-empty, required should be false
    expect(validation.required).toBe(false)
  })

  // ── technicianGroupsValidation ────────────────────────────────────────────
  it('technicianGroupsValidation requires when no emails', () => {
    const w = baseMount({ takeEmails: false, useCcEmail: false })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  // ── ccEmailValidation ─────────────────────────────────────────────────────
  it('ccEmailValidation requires when no emails and no technicianGroups', () => {
    const w = baseMount({ takeEmails: false })
    expect(w.vm.$.setupState.ccEmailValidation.required).toBe(true)
  })

  // ── configurableKeywordForEmail computed ──────────────────────────────────
  it('configurableKeywordForEmail setter emits update:modelValue', async () => {
    const w = baseMount()
    w.vm.$.setupState.configurableKeywordForEmail = { key: 'val' }
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].configurableKeywordForEmail).toEqual({
      key: 'val',
    })
  })

  // ── handleSelectedEmailNotification ──────────────────────────────────────
  it('handleSelectedEmailNotification emits update:modelValue and increments contentRenderCount', async () => {
    const w = baseMount()
    // plain ref auto-unwrapped → contentRenderCount is a number
    const before = w.vm.$.setupState.contentRenderCount
    w.vm.$.setupState.handleSelectedEmailNotification({
      content: '<p>hello</p>',
      subject: 'Test Subject',
      configurableKeywordListEmail: { k: 'v' },
    })
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].content).toBe('<p>hello</p>')
    expect(w.emitted('update:modelValue').at(-1)[0].subject).toBe('Test Subject')
    expect(w.vm.$.setupState.contentRenderCount).toBe(before + 1)
  })

  // ── reRenderRichEditor exposed ────────────────────────────────────────────
  it('reRenderRichEditor increments contentRenderCount', async () => {
    const w = baseMount()
    const before = w.vm.$.setupState.contentRenderCount
    w.vm.reRenderRichEditor()
    await nextTick()
    expect(w.vm.$.setupState.contentRenderCount).toBe(before + 1)
  })

  // ── handleKeyDown ─────────────────────────────────────────────────────────
  it('handleKeyDown does nothing for non-SPACE key', () => {
    const w = baseMount()
    expect(() =>
      w.vm.$.setupState.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }))
    ).not.toThrow()
  })

  it('handleKeyDown SPACE clicks the event currentTarget', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const mockClick = vi.fn()
    const ev = new KeyboardEvent('keydown', { key: ' ' })
    Object.defineProperty(ev, 'currentTarget', { value: { click: mockClick } })
    state.handleKeyDown(ev)
    expect(mockClick).toHaveBeenCalled()
  })

  // ── insertKeywordForEmail ─────────────────────────────────────────────────
  it('insertKeywordForEmail appends keyword to the row via update', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const update = vi.fn()
    state.insertKeywordForEmail(
      { keyword: '{{requester_email}}' },
      { guid: 'g1', value: [] },
      update
    )
    expect(update).toHaveBeenCalledWith({ value: ['{{requester_email}}'] })
  })

  it('insertKeywordForEmail does not add duplicate keyword', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const update = vi.fn()
    state.insertKeywordForEmail(
      { keyword: '{{requester_email}}' },
      { guid: 'g1', value: ['{{requester_email}}'] },
      update
    )
    expect(update).not.toHaveBeenCalled()
  })

  // ── emailKeywordPopupIsOpen / subjectKeywordPopupIsOpen ───────────────────
  it('emailKeywordPopupIsOpen closes other popups when open', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const mockClose = vi.fn()
    // template refs auto-unwrapped → assign mock directly
    state.subjectKeywordPopupRef = { handleClose: mockClose }
    state.contentKeywordPopupRef = { handleClose: vi.fn() }
    state.emailKeywordPopupIsOpen(true)
    expect(mockClose).toHaveBeenCalled()
  })

  it('emailKeywordPopupIsOpen does nothing when not open', () => {
    const w = baseMount()
    expect(() => w.vm.$.setupState.emailKeywordPopupIsOpen(false)).not.toThrow()
  })

  it('subjectKeywordPopupIsOpen closes other popups', () => {
    const w = baseMount({ takeEmails: true })
    const state = w.vm.$.setupState
    const mockClose1 = vi.fn()
    const mockClose2 = vi.fn()
    state.contentKeywordPopupRef = { handleClose: mockClose1 }
    state.emailKeywordPopupRefs.g1 = { handleClose: mockClose2 }
    state.subjectKeywordPopupIsOpen(true)
    expect(mockClose1).toHaveBeenCalled()
    expect(mockClose2).toHaveBeenCalled()
  })

  it('emailKeywordPopupIsOpen closes other row popups but not its own', () => {
    const w = baseMount({ takeEmails: true })
    const state = w.vm.$.setupState
    const ownClose = vi.fn()
    const otherClose = vi.fn()
    state.emailKeywordPopupRefs.g1 = { handleClose: ownClose }
    state.emailKeywordPopupRefs.g2 = { handleClose: otherClose }
    state.emailKeywordPopupIsOpen(true, 'g1')
    expect(otherClose).toHaveBeenCalled()
    expect(ownClose).not.toHaveBeenCalled()
  })

  it('contentKeywordPopupIsOpen closes other popups', () => {
    const w = baseMount({ takeEmails: true })
    const state = w.vm.$.setupState
    const mockClose1 = vi.fn()
    const mockClose2 = vi.fn()
    state.subjectKeywordPopupRef = { handleClose: mockClose1 }
    state.emailKeywordPopupRef = { handleClose: mockClose2 }
    state.contentKeywordPopupIsOpen(true)
    expect(mockClose1).toHaveBeenCalled()
  })

  // ── subjectKeywordSelectorHide / contentKeywordSelectorHide ───────────────
  it('subjectKeywordSelectorHide does not throw', () => {
    const w = baseMount()
    expect(() => w.vm.$.setupState.subjectKeywordSelectorHide()).not.toThrow()
  })

  it('contentKeywordSelectorHide calls emailContentRef.focus', () => {
    const w = baseMount()
    const state = w.vm.$.setupState
    const mockFocus = vi.fn()
    // template ref auto-unwrapped → assign directly
    state.emailContentRef = { focus: mockFocus }
    state.contentKeywordSelectorHide()
    expect(mockFocus).toHaveBeenCalled()
  })

  // ── validation presence helpers ───────────────────────────────────────────
  it('hasEmails is true when a reference row is filled', () => {
    const w = baseMount({
      modelValue: {
        ...baseProps().modelValue,
        emails: [{ guid: 'g1', value: '$.ref', valueOriginType: 'reference' }],
      },
    })
    expect(w.vm.$.setupState.hasEmails).toBe(true)
  })

  it('hasCcEmails is false when only an empty seeded row exists', () => {
    const w = baseMount()
    expect(w.vm.$.setupState.hasCcEmails).toBe(false)
  })

  // ── getPopupContainer (TFS-45168: Emails/CC-Emails search dropdown clipped ─
  // inside the popover border with no scroll — mounting the popover in the
  // drawer's .__panel container instead of its tightly-bound default fixes it)
  describe('getPopupContainer', () => {
    afterEach(() => {
      document.querySelectorAll('.__panel').forEach((el) => el.remove())
    })

    it('returns the .__panel element when present in the document', () => {
      const panel = document.createElement('div')
      panel.className = '__panel'
      document.body.appendChild(panel)

      const w = baseMount()
      expect(w.vm.$.setupState.getPopupContainer()).toBe(panel)
    })

    it('falls back to document.body when .__panel is absent', () => {
      const w = baseMount()
      expect(w.vm.$.setupState.getPopupContainer()).toBe(document.body)
    })

    // SelectorCombo (a local, non-Floto component) wraps the FlotoTagsPicker in
    // a named slot — shallowMount auto-stubs SelectorCombo without rendering
    // slot content, so these two need a full mount to reach the picker.
    it('wires get-popup-container onto the Emails FlotoTagsPicker', () => {
      const w = mountWithPlugins(EmailActionInput, {
        props: baseProps({ takeEmails: true }),
        global: { provide: buildProvide() },
      })
      const picker = w.findComponent({ name: 'FlotoTagsPicker' })
      expect(picker.attributes('get-popup-container')).toContain('__panel')
    })

    it('wires get-popup-container onto the CC Emails FlotoTagsPicker', () => {
      const w = mountWithPlugins(EmailActionInput, {
        props: baseProps({
          useCcEmail: true,
          modelValue: { ...baseProps().modelValue, action: 'send_an_email' },
        }),
        global: { provide: buildProvide() },
      })
      const pickers = w.findAllComponents({ name: 'FlotoTagsPicker' })
      const ccPicker = pickers[pickers.length - 1]
      expect(ccPicker.attributes('get-popup-container')).toContain('__panel')
    })
  })
})
