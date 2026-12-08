import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))

import EmailActionInput from '../action/email-action/email-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(EmailActionInput, {
    props: {
      modelValue: { to: '', subject: '', body: '' },
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request', parentId: null },
      },
      stubs: {
        FlotoFormItem: {
          template: '<div class="mock-form-item"><slot /></div>',
          props: ['label', 'vid', 'rules', 'modelValue'],
        },
        FlotoTagsPicker: { template: '<div />', props: ['modelValue'] },
        FlotoAnchorLink: { template: '<a><slot /></a>' },
        SelectorCombo: {
          template: '<div><slot name="direct" /><slot name="reference" /></div>',
          props: ['modelValue'],
        },
        EmailNotificationPicker: {
          template: '<div><slot name="trigger" /></div>',
          props: ['moduleName'],
        },
        KeywordSelector: { template: '<div />' },
        ReferenceFieldSelector: { template: '<div />' },
        FlotoRichEditor: { template: '<div />' },
      },
    },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

describe('EmailActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.email-action-input').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = EmailActionInput.name || EmailActionInput.__name
    expect(name).toBeTruthy()
  })

  // ─── email computed getter/setter ──────────────────────────────────────

  describe('emails rows model', () => {
    it('wraps a legacy flat email array into one direct row', () => {
      const wrapper = createWrapper({ modelValue: { emails: ['a@b.com'], subject: '', body: '' } })
      const s = getSetup(wrapper)
      expect(s.emails).toEqual([
        expect.objectContaining({ value: ['a@b.com'], valueOriginType: 'direct' }),
      ])
      expect(s.emails[0].guid).toBeTruthy()
    })

    it('seeds one empty direct row when the model is empty', () => {
      const wrapper = createWrapper({ modelValue: { subject: '', body: '' } })
      const s = getSetup(wrapper)
      expect(s.emails).toEqual([expect.objectContaining({ value: [], valueOriginType: 'direct' })])
    })

    it('passes already-guided rows through untouched', () => {
      const rows = [
        { guid: 'g1', value: ['x@y.com'], valueOriginType: 'direct' },
        { guid: 'g2', value: '$.ReferenceValueRest.{{n.email}}', valueOriginType: 'reference' },
      ]
      const wrapper = createWrapper({ modelValue: { emails: rows, subject: '' } })
      const s = getSetup(wrapper)
      expect(s.emails).toEqual(rows)
    })

    it('wraps a legacy emailReference into a reference row', () => {
      const wrapper = createWrapper({
        modelValue: { emails: ['a@b.com'], emailReference: '$.ref.email', subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.emails).toEqual([
        expect.objectContaining({ value: ['a@b.com'], valueOriginType: 'direct' }),
        expect.objectContaining({ value: '$.ref.email', valueOriginType: 'reference' }),
      ])
    })

    it('setting rows emits update:modelValue with the rows', () => {
      const wrapper = createWrapper({ modelValue: { emails: [], subject: '', body: '' } })
      const s = getSetup(wrapper)
      const rows = [{ guid: 'g1', value: ['test@test.com'], valueOriginType: 'direct' }]
      s.emails = rows
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.emails).toEqual(rows)
    })
  })

  // ─── subject computed ──────────────────────────────────────────────────

  describe('subject computed', () => {
    it('gets subject from modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: 'Test Subject', body: '' } })
      const s = getSetup(wrapper)
      expect(s.subject).toBe('Test Subject')
    })

    it('setting subject emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: '', body: '' } })
      const s = getSetup(wrapper)
      s.subject = 'New Subject'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].subject).toBe('New Subject')
    })
  })

  // ─── content computed ──────────────────────────────────────────────────

  describe('content computed', () => {
    it('gets content from modelValue', () => {
      const wrapper = createWrapper({
        modelValue: { content: '<p>Hello</p>', subject: '', body: '' },
      })
      const s = getSetup(wrapper)
      expect(s.content).toBe('<p>Hello</p>')
    })

    it('setting content emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { content: '', subject: '', body: '' } })
      const s = getSetup(wrapper)
      s.content = '<p>Updated</p>'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].content).toBe('<p>Updated</p>')
    })
  })

  // ─── ccEmails computed ─────────────────────────────────────────────────

  describe('ccEmails rows model', () => {
    it('wraps a legacy flat cc array into one direct row', () => {
      const wrapper = createWrapper({
        modelValue: { ccEmails: ['cc@test.com'], subject: '', body: '' },
      })
      const s = getSetup(wrapper)
      expect(s.ccEmails).toEqual([
        expect.objectContaining({ value: ['cc@test.com'], valueOriginType: 'direct' }),
      ])
    })

    it('seeds one empty direct row when the model is empty', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.ccEmails).toEqual([
        expect.objectContaining({ value: [], valueOriginType: 'direct' }),
      ])
    })

    it('wraps a legacy ccEmailReference into a reference row', () => {
      const wrapper = createWrapper({
        modelValue: { ccEmailReference: '$.ref.cc', subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.ccEmails).toEqual([
        expect.objectContaining({ value: '$.ref.cc', valueOriginType: 'reference' }),
      ])
    })
  })

  // ─── technicianGroups computed ──────────────────────────────────────────

  describe('technicianGroups computed', () => {
    it('gets technicianGroups from modelValue', () => {
      const wrapper = createWrapper({ modelValue: { technicianGroups: [1, 2], subject: '' } })
      const s = getSetup(wrapper)
      expect(s.technicianGroups).toEqual([1, 2])
    })

    it('setting technicianGroups emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { technicianGroups: [], subject: '' } })
      const s = getSetup(wrapper)
      s.technicianGroups = [5]
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].technicianGroups).toEqual([5])
    })
  })

  // ─── rows can mix direct and multiple reference entries ────────────────

  describe('mixed rows', () => {
    it('keeps one direct row plus multiple reference rows', () => {
      const rows = [
        { guid: 'g1', value: ['a@b.com'], valueOriginType: 'direct' },
        { guid: 'g2', value: '$.ReferenceValueRest.{{n.email1}}', valueOriginType: 'reference' },
        { guid: 'g3', value: '$.ReferenceValueRest.{{n.email2}}', valueOriginType: 'reference' },
      ]
      const wrapper = createWrapper({ modelValue: { emails: rows, subject: '' } })
      const s = getSetup(wrapper)
      expect(s.emails).toHaveLength(3)
      expect(s.emails.filter((r) => r.valueOriginType === 'reference')).toHaveLength(2)
    })

    it('accepts an array-wrapped reference value in a row (is-array pick)', () => {
      const rows = [
        { guid: 'g1', value: ['$.ReferenceValueRest.{{n.email}}'], valueOriginType: 'reference' },
      ]
      const wrapper = createWrapper({ modelValue: { ccEmails: rows, subject: '' } })
      const s = getSetup(wrapper)
      expect(s.ccEmails).toEqual(rows)
    })
  })

  // ─── emailsValidation computed ─────────────────────────────────────────

  describe('emailsValidation computed', () => {
    it('requires emails when no other fields available', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '' },
        takeEmails: true,
        takeTechnicianGroup: false,
        useCcEmail: false,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.emailsValidation.required).toBe(true)
    })
  })

  // ─── technicianGroupsValidation computed ───────────────────────────────

  describe('technicianGroupsValidation computed', () => {
    it('requires technician groups when no emails', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '' },
        takeEmails: false,
        takeTechnicianGroup: true,
        useCcEmail: false,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValidation.required).toBe(true)
    })
  })

  // ─── emailSetActionType / groupSetActionType ───────────────────────────

  describe('emailSetActionType computed', () => {
    it('defaults to "to"', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.emailSetActionType).toBe('to')
    })

    it('reads from modelValue', () => {
      const wrapper = createWrapper({ modelValue: { emailSetActionType: 'cc', subject: '' } })
      const s = getSetup(wrapper)
      expect(s.emailSetActionType).toBe('cc')
    })
  })

  // ─── handleSelectedEmailNotification ───────────────────────────────────

  describe('handleSelectedEmailNotification', () => {
    it('sets content and subject from template', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '', content: '' },
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      s.handleSelectedEmailNotification({
        content: '<p>Template</p>',
        subject: 'Template Subject',
        configurableKeywordListEmail: [],
      })
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.content).toBe('<p>Template</p>')
      expect(emitted.subject).toBe('Template Subject')
    })
  })

  // ─── reRenderRichEditor ────────────────────────────────────────────────

  describe('reRenderRichEditor', () => {
    it('increments render count', () => {
      const wrapper = createWrapper()
      const s = getSetup(wrapper)
      const before = s.contentRenderCount
      s.reRenderRichEditor()
      expect(s.contentRenderCount).toBe(before + 1)
    })
  })

  // ─── technicianGroupsValueOriginType ───────────────────────────────────

  describe('technicianGroupsValueOriginType', () => {
    it('detects reference type from string', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: '$.ReferenceValueRest.something', subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('reference')
    })

    it('defaults to direct', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('direct')
    })
  })

  // ─── setTechnicianGroupsValueOriginType ────────────────────────────────

  describe('setTechnicianGroupsValueOriginType', () => {
    it('emits update with new origin type', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.setTechnicianGroupsValueOriginType('reference')
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.technicianGroupsValueOriginType).toBe('reference')
    })
  })

  // ─── ccEmailValidation computed ───────────────────────────────────────

  describe('ccEmailValidation computed', () => {
    it('requires cc when no emails and no technician groups', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '' },
        takeEmails: false,
        takeTechnicianGroup: false,
        useCcEmail: true,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.ccEmailValidation.required).toBe(true)
    })

    it('does not require cc when emails are present', () => {
      const wrapper = createWrapper({
        modelValue: { emails: ['a@b.com'], subject: '' },
        takeEmails: true,
        takeTechnicianGroup: false,
        useCcEmail: true,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.ccEmailValidation.required).toBe(false)
    })
  })

  // ─── rows setters ─────────────────────────────────────────────────────

  describe('rows setters', () => {
    it('setting email rows with a reference row emits them', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      const rows = [{ guid: 'g1', value: '$.ref.newEmail', valueOriginType: 'reference' }]
      s.emails = rows
      expect(wrapper.emitted('update:modelValue').pop()[0].emails).toEqual(rows)
    })

    it('setting cc rows emits them', () => {
      const wrapper = createWrapper({ modelValue: { ccEmails: [], subject: '' } })
      const s = getSetup(wrapper)
      const rows = [{ guid: 'g1', value: ['new@cc.com'], valueOriginType: 'direct' }]
      s.ccEmails = rows
      expect(wrapper.emitted('update:modelValue').pop()[0].ccEmails).toEqual(rows)
    })

    it('setting undefined resets to empty array', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.emails = undefined
      expect(wrapper.emitted('update:modelValue').pop()[0].emails).toEqual([])
    })
  })

  // ─── groupSetActionType computed ──────────────────────────────────────

  describe('groupSetActionType computed', () => {
    it('gets groupSetActionType from modelValue', () => {
      const wrapper = createWrapper({
        modelValue: { groupSetActionType: 'cc', subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.groupSetActionType).toBe('cc')
    })

    it('setting groupSetActionType emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.groupSetActionType = 'bcc'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').pop()[0].groupSetActionType).toBe('bcc')
    })
  })

  // ─── ccEmailSetActionType computed ────────────────────────────────────

  describe('ccEmailSetActionType computed', () => {
    it('defaults to to', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.ccEmailSetActionType).toBe('to')
    })

    it('reads from modelValue', () => {
      const wrapper = createWrapper({
        modelValue: { ccEmailSetActionType: 'bcc', subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.ccEmailSetActionType).toBe('bcc')
    })
  })

  // ─── row-aware presence helpers ───────────────────────────────────────

  describe('hasEmails / hasCcEmails', () => {
    it('empty seeded rows count as no value', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.hasEmails).toBe(false)
      expect(s.hasCcEmails).toBe(false)
    })

    it('a filled direct row counts as a value', () => {
      const wrapper = createWrapper({
        modelValue: {
          emails: [{ guid: 'g1', value: ['a@b.com'], valueOriginType: 'direct' }],
          subject: '',
        },
      })
      expect(getSetup(wrapper).hasEmails).toBe(true)
    })

    it('a filled reference row counts as a value', () => {
      const wrapper = createWrapper({
        modelValue: {
          ccEmails: [{ guid: 'g1', value: '$.ref.cc', valueOriginType: 'reference' }],
          subject: '',
        },
      })
      expect(getSetup(wrapper).hasCcEmails).toBe(true)
    })

    it('a blank-string reference row does not count', () => {
      const wrapper = createWrapper({
        modelValue: {
          emails: [{ guid: 'g1', value: '   ', valueOriginType: 'reference' }],
          subject: '',
        },
      })
      expect(getSetup(wrapper).hasEmails).toBe(false)
    })
  })

  // ─── configurableKeywordForEmail computed ─────────────────────────────

  describe('configurableKeywordForEmail computed', () => {
    it('gets keyword from modelValue', () => {
      const wrapper = createWrapper({
        modelValue: { configurableKeywordForEmail: [{ id: 1, text: 'KW1' }], subject: '' },
      })
      const s = getSetup(wrapper)
      expect(s.configurableKeywordForEmail).toEqual([{ id: 1, text: 'KW1' }])
    })

    it('defaults to undefined when not set', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      expect(s.configurableKeywordForEmail).toBeUndefined()
    })
  })

  // ─── props ────────────────────────────────────────────────────────────

  describe('props', () => {
    it('accepts useCcEmail prop', () => {
      const wrapper = createWrapper({ useCcEmail: true, modelValue: { subject: '' } })
      expect(wrapper.props('useCcEmail')).toBe(true)
    })

    it('accepts allowedKeyword prop', () => {
      const wrapper = createWrapper({ allowedKeyword: true, modelValue: { subject: '' } })
      expect(wrapper.props('allowedKeyword')).toBe(true)
    })

    it('accepts useEmailNotificationTemplate prop', () => {
      const wrapper = createWrapper({
        useEmailNotificationTemplate: true,
        modelValue: { subject: '' },
      })
      expect(wrapper.props('useEmailNotificationTemplate')).toBe(true)
    })
  })

  // ─── remaining email field computeds ─────────────────────────────────

  describe('ccEmails computed setter', () => {
    it('setting ccEmails emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { ccEmails: [], subject: '' } })
      const s = getSetup(wrapper)
      s.ccEmails = ['new@cc.com']
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').pop()[0].ccEmails).toEqual(['new@cc.com'])
    })
  })

  describe('emailSetActionType computed setter', () => {
    it('setting emailSetActionType emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.emailSetActionType = 'bcc'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').pop()[0].emailSetActionType).toBe('bcc')
    })
  })

  describe('ccEmailSetActionType computed setter', () => {
    it('setting ccEmailSetActionType emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.ccEmailSetActionType = 'bcc'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').pop()[0].ccEmailSetActionType).toBe('bcc')
    })
  })

  describe('configurableKeywordForEmail computed setter', () => {
    it('setting configurableKeywordForEmail emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      s.configurableKeywordForEmail = [{ id: 2, text: 'KW2' }]
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue').pop()[0].configurableKeywordForEmail).toEqual([
        { id: 2, text: 'KW2' },
      ])
    })
  })

  // ─── template handling ────────────────────────────────────────────────

  describe('handleSelectedEmailNotification advanced', () => {
    it('sets configurableKeywordForEmail from template', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '', content: '' },
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      s.handleSelectedEmailNotification({
        content: '<p>Body</p>',
        subject: 'Subj',
        configurableKeywordListEmail: [{ id: 10, text: 'placeholder' }],
      })
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.configurableKeywordForEmail).toEqual([{ id: 10, text: 'placeholder' }])
    })

    it('increments contentRenderCount after applying template', () => {
      const wrapper = createWrapper({
        modelValue: { subject: '', content: '' },
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      const before = s.contentRenderCount
      s.handleSelectedEmailNotification({
        content: '<p>Body</p>',
        subject: 'Subj',
        configurableKeywordListEmail: [],
      })
      expect(s.contentRenderCount).toBe(before + 1)
    })
  })

  // ─── keyword insertion into a direct row ──────────────────────────────

  describe('insertKeywordForEmail', () => {
    it('appends the keyword to the row value via update', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      const update = vi.fn()
      s.insertKeywordForEmail({ keyword: '$.kw' }, { guid: 'g1', value: ['a@b.com'] }, update)
      expect(update).toHaveBeenCalledWith({ value: ['a@b.com', '$.kw'] })
    })

    it('does not append a duplicate keyword', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      const update = vi.fn()
      s.insertKeywordForEmail({ keyword: '$.kw' }, { guid: 'g1', value: ['$.kw'] }, update)
      expect(update).not.toHaveBeenCalled()
    })

    it('treats a non-array row value as empty', () => {
      const wrapper = createWrapper({ modelValue: { subject: '' } })
      const s = getSetup(wrapper)
      const update = vi.fn()
      s.insertKeywordForEmail({ keyword: '$.kw' }, { guid: 'g1', value: undefined }, update)
      expect(update).toHaveBeenCalledWith({ value: ['$.kw'] })
    })
  })

  // ─── validation interdependency ───────────────────────────────────────

  describe('emailsValidation with ccEmail reference present', () => {
    it('does not require emails when ccEmailReference is filled in reference mode', () => {
      const wrapper = createWrapper({
        modelValue: {
          ccEmailReference: '$.ref.cc',
          ccEmailValueOriginType: 'reference',
          subject: '',
        },
        takeEmails: true,
        takeTechnicianGroup: false,
        useCcEmail: true,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      s.ccEmailValueOriginType = 'reference'
      expect(s.emailsValidation.required).toBe(false)
    })
  })

  describe('technicianGroupsValidation with email reference present', () => {
    it('does not require technicianGroups when emailReference is filled in reference mode', () => {
      const wrapper = createWrapper({
        modelValue: {
          emailReference: '$.ref.email',
          emailValueOriginType: 'reference',
          subject: '',
        },
        takeEmails: true,
        takeTechnicianGroup: true,
        useCcEmail: false,
        useEmailContent: true,
      })
      const s = getSetup(wrapper)
      s.emailValueOriginType = 'reference'
      expect(s.technicianGroupsValidation.required).toBe(false)
    })
  })
})
