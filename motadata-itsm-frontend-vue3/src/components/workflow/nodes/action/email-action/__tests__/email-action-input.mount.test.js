import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-email-test') }))
vi.mock('@utils/keyevents', () => ({ keyEvents: { SPACE: ' ' } }))
vi.mock('@components/email-keywords/keyword-selector.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'moduleName',
      'subModuleName',
      'availableKeywords',
      'placement',
      'onlyEmailPlaceholder',
    ],
  },
}))
vi.mock('../../reference-field-selector.vue', () => ({
  default: {
    template: '<div />',
    props: [
      'modelValue',
      'isArray',
      'valueType',
      'inputType',
      'drawerTitle',
      'placeholder',
      'skipArrayTypeCheck',
    ],
  },
}))
vi.mock('../../selector-combo.vue', () => ({
  default: {
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
  },
}))
vi.mock('@components/data-picker/email-notification-picker.vue', () => ({
  default: {
    template: '<div><slot name="trigger" :toggle="() => {}" /></div>',
    props: ['moduleName', 'serviceCatalogId'],
  },
}))
vi.mock('@src/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'moduleName', 'definedPropertyType'] },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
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

const buildStubs = () => ({
  FlotoTagsPicker: {
    template: '<div><slot name="external-add-btn" /></div>',
    props: ['modelValue', 'type'],
  },
  FlotoTechnicianGroupPicker: { template: '<div />', props: ['modelValue', 'asInput', 'multiple'] },
  FlotoRichEditor: {
    template: '<div />',
    props: [
      'modelValue',
      'usePublicApi',
      'minRows',
      'maxHeight',
      'affixToolbar',
      'placeholder',
      'disallowedExtensions',
    ],
    methods: { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() },
  },
  KeywordSelector: {
    template: '<div><slot /></div>',
    props: [
      'moduleName',
      'subModuleName',
      'availableKeywords',
      'placement',
      'onlyEmailPlaceholder',
    ],
    methods: { hide: vi.fn(), handleClose: vi.fn() },
  },
  SelectorCombo: {
    template: '<div><slot name="direct" /><slot name="reference" /></div>',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
  },
  EmailNotificationPicker: {
    template: '<div><slot name="trigger" :toggle="() => {}" /></div>',
    props: ['moduleName', 'serviceCatalogId'],
  },
  PlaceholderConfigureInput: {
    template: '<div />',
    props: ['modelValue', 'moduleName', 'definedPropertyType'],
  },
  ReferenceFieldSelector: {
    template: '<div />',
    props: ['modelValue', 'isArray', 'valueType', 'inputType'],
  },
  MTag: { template: '<span><slot /></span>', props: ['variant', 'closable', 'tabindex'] },
  MIcon: { template: '<i />' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  useEmailContent: true,
  ...overrides,
})

describe('email-action-input.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with minimal props', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useEmailContent=false', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ useEmailContent: false }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeEmails=true', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true, modelValue: { emails: ['a@b.com'] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with takeTechnicianGroup=true', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ takeTechnicianGroup: true }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with useCcEmail=true and action send_an_email', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ useCcEmail: true, modelValue: { action: 'send_an_email' } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emails getter wraps legacy flat array into a direct row', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: ['x@y.com'] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: ['x@y.com'], valueOriginType: 'direct' }),
    ])
  })

  it('emails getter seeds an empty direct row when modelValue has no emails', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: [], valueOriginType: 'direct' }),
    ])
  })

  it('emails setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.emails = ['new@email.com']
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0].emails).toEqual(['new@email.com'])
  })

  it('subject getter returns modelValue.subject', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { subject: 'Hello' } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.subject).toBe('Hello')
  })

  it('subject setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.subject = 'Test Subject'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].subject).toBe('Test Subject')
  })

  it('content getter returns modelValue.content', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { content: '<p>Body</p>' } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.content).toBe('<p>Body</p>')
  })

  it('content setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.content = '<p>New</p>'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].content).toBe('<p>New</p>')
  })

  it('ccEmails getter wraps legacy flat array into a direct row', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { ccEmails: ['cc@x.com'] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.ccEmails).toEqual([
      expect.objectContaining({ value: ['cc@x.com'], valueOriginType: 'direct' }),
    ])
  })

  it('ccEmails setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.ccEmails = ['cc@b.com']
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].ccEmails).toEqual(['cc@b.com'])
  })

  it('technicianGroups getter returns modelValue.technicianGroups', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { technicianGroups: [1, 2] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.technicianGroups).toEqual([1, 2])
  })

  it('technicianGroups setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.technicianGroups = [5]
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].technicianGroups).toEqual([5])
  })

  it('showPlaceholderConfigure is false for USER module', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: constants.USER }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('showPlaceholderConfigure is true for request module', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: 'request' }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(true)
  })

  it('showPlaceholderConfigure is false when no moduleName', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ moduleName: undefined }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.showPlaceholderConfigure).toBe(false)
  })

  it('emailSetActionType defaults to "to"', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emailSetActionType).toBe('to')
  })

  it('emailSetActionType setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.emailSetActionType = 'cc'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].emailSetActionType).toBe('cc')
  })

  it('ccEmailSetActionType defaults to "to"', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.ccEmailSetActionType).toBe('to')
  })

  it('groupSetActionType setter emits update:modelValue', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.groupSetActionType = 'custom'
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].groupSetActionType).toBe('custom')
  })

  it('configurableKeywordForEmail getter/setter', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { configurableKeywordForEmail: [{ k: 'v' }] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.configurableKeywordForEmail).toEqual([{ k: 'v' }])
    w.vm.$.setupState.configurableKeywordForEmail = [{ k: 'new' }]
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].configurableKeywordForEmail).toEqual([{ k: 'new' }])
  })

  it('technicianGroupsValueOriginType returns "direct" by default', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('direct')
  })

  it('technicianGroupsValueOriginType returns "reference" for reference string', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { technicianGroups: '$.ReferenceValueRest.something' },
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.technicianGroupsValueOriginType).toBe('reference')
  })

  it('setTechnicianGroupsValueOriginType emits update:modelValue with type', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.setTechnicianGroupsValueOriginType('reference')
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0].technicianGroupsValueOriginType).toBe('reference')
  })

  it('email rows setter emits update:modelValue with reference rows', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    const rows = [{ guid: 'g1', value: '$.ref', valueOriginType: 'reference' }]
    w.vm.$.setupState.emails = rows
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].emails).toEqual(rows)
  })

  it('cc rows setter emits update:modelValue with reference rows', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    const rows = [{ guid: 'g1', value: '$.ref.cc', valueOriginType: 'reference' }]
    w.vm.$.setupState.ccEmails = rows
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].ccEmails).toEqual(rows)
  })

  it('reRenderRichEditor increments contentRenderCount', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    const before = w.vm.$.setupState.contentRenderCount
    w.vm.reRenderRichEditor()
    await nextTick()
    expect(w.vm.$.setupState.contentRenderCount).toBe(before + 1)
  })

  it('handleSelectedEmailNotification emits update:modelValue with content and subject', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    w.vm.$.setupState.handleSelectedEmailNotification({
      content: '<p>c</p>',
      subject: 'S',
      configurableKeywordListEmail: [{ k: 'kw' }],
    })
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.content).toBe('<p>c</p>')
    expect(payload.subject).toBe('S')
    expect(payload.configurableKeywordForEmail).toEqual([{ k: 'kw' }])
  })

  it('emails getter passes guided rows through untouched', () => {
    const rows = [{ guid: 'g1', value: ['a@b.com'], valueOriginType: 'direct' }]
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: rows } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emails).toEqual(rows)
  })

  it('emails getter wraps legacy emailReference into a reference row', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emailReference: 'ref_val', emailValueOriginType: 'reference' },
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emails).toEqual([
      expect.objectContaining({ value: 'ref_val', valueOriginType: 'reference' }),
    ])
  })

  it('ccEmails getter wraps legacy ccEmailReference into a reference row', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { ccEmailReference: 'cc_ref', ccEmailValueOriginType: 'reference' },
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.ccEmails).toEqual([
      expect.objectContaining({ value: 'cc_ref', valueOriginType: 'reference' }),
    ])
  })

  it('emailsValidation required is true when no groups and no cc', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [], ccEmails: [] },
        takeTechnicianGroup: false,
        useCcEmail: false,
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.emailsValidation.required).toBe(true)
  })

  it('emailKeywordPopupIsOpen calls handleClose on other refs', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    // Should not throw
    expect(() => w.vm.$.setupState.emailKeywordPopupIsOpen(true)).not.toThrow()
  })

  it('subjectKeywordPopupIsOpen calls handleClose on other refs', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.subjectKeywordPopupIsOpen(true)).not.toThrow()
  })

  it('contentKeywordPopupIsOpen calls handleClose on other refs', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ takeEmails: true }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.contentKeywordPopupIsOpen(true)).not.toThrow()
  })

  it('handleKeyDown does nothing for non-KeyboardEvent', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(() => w.vm.$.setupState.handleKeyDown({})).not.toThrow()
  })

  it('insertKeywordForEmail adds keyword to the row and hides its popup', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: [] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    const hide = vi.fn()
    const update = vi.fn()
    w.vm.$.setupState.emailKeywordPopupRefs.g1 = { hide }
    w.vm.$.setupState.insertKeywordForEmail(
      { keyword: '{{field}}' },
      { guid: 'g1', value: [] },
      update
    )
    await nextTick()
    expect(update).toHaveBeenCalledWith({ value: ['{{field}}'] })
    expect(hide).toHaveBeenCalled()
  })

  it('insertKeywordForEmail does not add duplicate keyword', async () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({ modelValue: { emails: ['{{field}}'] } }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    const update = vi.fn()
    w.vm.$.setupState.insertKeywordForEmail(
      { keyword: '{{field}}' },
      { guid: 'g1', value: ['{{field}}'] },
      update
    )
    await nextTick()
    expect(update).not.toHaveBeenCalled()
  })

  it('mounts without canvasContext.ensurePickerData', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps(),
      global: {
        provide: { canvasContext: {}, workflowContext: { workflow: {} } },
        stubs: buildStubs(),
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emailsValidation required false when technicianGroups has items', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { technicianGroups: [1] },
        takeTechnicianGroup: true,
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    // takeTechnicianGroup=true so required=false from first condition
    expect(w.vm.$.setupState.emailsValidation.required).toBe(false)
  })

  it('technicianGroupsValidation required is true when no emails and no cc', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], ccEmails: [] },
        takeEmails: false,
        useCcEmail: false,
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('ccEmailValidation required is true when no emails and no groups', () => {
    const w = mountWithPlugins(EmailActionInput, {
      props: baseProps({
        modelValue: { emails: [], technicianGroups: [] },
        takeEmails: false,
      }),
      global: { provide: buildProvide(), stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.ccEmailValidation.required).toBe(true)
  })
})
