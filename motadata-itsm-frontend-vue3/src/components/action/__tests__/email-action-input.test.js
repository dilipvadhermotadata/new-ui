import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_MOVEMENT: 'asset_movement',
    AUTO_TICKET_CREATE: 'auto_ticket_create',
    ADMIN: 'admin',
  },
}))

vi.mock('@/components/data-picker/email-notification-picker.vue', () => ({
  default: {
    name: 'EmailNotificationPicker',
    props: ['moduleName', 'serviceCatalogId'],
    emits: ['selected'],
    template:
      '<div class="email-notification-picker"><slot name="trigger" :toggle="() => {}" /></div>',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: [
      'moduleName',
      'subModuleName',
      'availableKeywords',
      'placement',
      'onlyEmailPlaceholder',
    ],
    emits: ['selected', 'hide', 'is-open'],
    template: '<div class="keyword-selector"><slot /></div>',
    setup() {
      return { hide: vi.fn(), handleClose: vi.fn() }
    },
  },
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: {
    name: 'PlaceholderConfigureInput',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="placeholder-configure-input" />',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: [
      'modelValue',
      'minRows',
      'maxHeight',
      'affixToolbar',
      'placeholder',
      'disallowedExtensions',
      'usePublicApi',
    ],
    emits: ['update:modelValue'],
    template: '<div class="rich-editor" />',
    setup() {
      return { addContentAtCurrentPosition: vi.fn(), focus: vi.fn() }
    },
  },
}))

import EmailActionInput from '../email-action-input.vue'

describe('EmailActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: { emails: [], technicianGroups: [], subject: '', content: '' },
    useEmailContent: true,
  }

  it('renders without errors', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads emails from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { emails: ['a@b.com'] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.emails).toEqual(['a@b.com'])
  })

  it('emits update:modelValue with emails when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.emails = ['x@y.com']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ emails: ['x@y.com'] })
  })

  it('reads subject from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { subject: 'Test Subject' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.subject).toBe('Test Subject')
  })

  it('emits update:modelValue with subject when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.subject = 'New subject'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ subject: 'New subject' })
  })

  it('reads content from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { content: 'Email body' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.content).toBe('Email body')
  })

  it('emits update:modelValue with content when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.content = 'New body'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ content: 'New body' })
  })

  it('reads technicianGroups from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { technicianGroups: [5] } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianGroups).toEqual([5])
  })

  it('emits update:modelValue with technicianGroups when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.technicianGroups = [3]
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ technicianGroups: [3] })
  })

  it('emailSetActionType defaults to "to" when not set', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.emailSetActionType).toBe('to')
  })

  it('emailsValidation requires when no technicianGroup and no ccEmail and takeEmails', () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        takeEmails: true,
        takeTechnicianGroup: false,
        useCcEmail: false,
        modelValue: { technicianGroups: [], ccEmails: [] },
      },
    })
    const state = wrapper.vm.$.setupState
    expect(state.emailsValidation.required).toBe(true)
  })

  it('does not render emails picker when takeEmails is false', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, takeEmails: false },
    })
    expect(wrapper.find('#mock-guid-emails').exists()).toBe(false)
  })

  it('does not render technician group picker when takeTechnicianGroup is false', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, takeTechnicianGroup: false },
    })
    expect(wrapper.find('#technician-group-picker').exists()).toBe(false)
  })

  it('renders technician group picker when takeTechnicianGroup is true', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, takeTechnicianGroup: true },
    })
    expect(wrapper.find('#technician-group-picker').exists()).toBe(true)
  })

  it('does not render content fields when useEmailContent is false', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, useEmailContent: false },
    })
    expect(wrapper.find('#content-input').exists()).toBe(false)
  })

  it('reRenderRichEditor (exposed) increments contentRenderCount', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const initial = wrapper.vm.$.setupState.contentRenderCount
    wrapper.vm.reRenderRichEditor()
    expect(wrapper.vm.$.setupState.contentRenderCount).toBe(initial + 1)
  })

  it('handleSelectedEmailNotification emits content, subject, and configurableKeywordForEmail', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.handleSelectedEmailNotification({
      content: 'Template body',
      subject: 'Template subject',
      configurableKeywordListEmail: ['kw1'],
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue')[0][0]
    expect(emitted.content).toBe('Template body')
    expect(emitted.subject).toBe('Template subject')
    expect(emitted.configurableKeywordForEmail).toEqual(['kw1'])
  })

  it('watch emailSetActionType clears emails when type changes', async () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        takeEmails: true,
        modelValue: { emailSetActionType: 'to', emails: ['a@b.com'] },
      },
    })
    // Use setProps to trigger the computed watch
    await wrapper.setProps({
      modelValue: { emailSetActionType: 'from', emails: ['a@b.com'] },
    })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.emails).toBeUndefined()
  })

  it('reads ccEmails from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { ccEmails: ['cc@b.com'] } },
    })
    expect(wrapper.vm.$.setupState.ccEmails).toEqual(['cc@b.com'])
  })

  it('emits update:modelValue with ccEmails when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    wrapper.vm.$.setupState.ccEmails = ['new@cc.com']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ ccEmails: ['new@cc.com'] })
  })

  it('reads ccEmailSetActionType from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { ccEmailSetActionType: 'from' } },
    })
    expect(wrapper.vm.$.setupState.ccEmailSetActionType).toBe('from')
  })

  it('watch ccEmailSetActionType clears ccEmails when type changes', async () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { ccEmailSetActionType: 'to', ccEmails: ['x@y.com'] } },
    })
    await wrapper.setProps({ modelValue: { ccEmailSetActionType: 'from', ccEmails: ['x@y.com'] } })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].ccEmails).toBeUndefined()
  })

  it('reads groupSetActionType from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { groupSetActionType: 'from' } },
    })
    expect(wrapper.vm.$.setupState.groupSetActionType).toBe('from')
  })

  it('watch groupSetActionType clears technicianGroups when type changes', async () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        modelValue: { groupSetActionType: 'to', technicianGroups: [1] },
      },
    })
    await wrapper.setProps({ modelValue: { groupSetActionType: 'from', technicianGroups: [1] } })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].technicianGroups).toBeUndefined()
  })

  it('reads configurableKeywordForEmail from modelValue', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { configurableKeywordForEmail: ['kw1'] } },
    })
    expect(wrapper.vm.$.setupState.configurableKeywordForEmail).toEqual(['kw1'])
  })

  it('emits update:modelValue with configurableKeywordForEmail when set', async () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    wrapper.vm.$.setupState.configurableKeywordForEmail = ['kw2']
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      configurableKeywordForEmail: ['kw2'],
    })
  })

  it('technicianGroupsValidation requires when emails and ccEmails are empty', () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        takeEmails: true,
        useCcEmail: true,
        modelValue: { emails: [], ccEmails: [] },
      },
    })
    expect(wrapper.vm.$.setupState.technicianGroupsValidation.required).toBe(true)
  })

  it('technicianGroupsValidation not required when emails has items', () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        takeEmails: true,
        useCcEmail: true,
        modelValue: { emails: ['a@b.com'], ccEmails: [] },
      },
    })
    expect(wrapper.vm.$.setupState.technicianGroupsValidation.required).toBe(false)
  })

  it('ccEmailValidation requires when technicianGroups and emails are empty', () => {
    const wrapper = mount(EmailActionInput, {
      props: {
        ...defaultProps,
        takeEmails: true,
        useCcEmail: true,
        modelValue: { technicianGroups: [], emails: [] },
      },
    })
    expect(wrapper.vm.$.setupState.ccEmailValidation.required).toBe(true)
  })

  it('insertKeywordForEmail emits emails array with keyword and hides popup', async () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { emails: [] } },
    })
    const state = wrapper.vm.$.setupState
    const hideSpy = vi.fn()
    state.emailKeywordPopup = { hide: hideSpy }
    state.insertKeywordForEmail({ keyword: '{{requester}}' })
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    const emitted = wrapper.emitted('update:modelValue').at(-1)[0]
    expect(emitted.emails).toContain('{{requester}}')
    expect(hideSpy).toHaveBeenCalled()
  })

  it('insertKeywordForEmail does not add duplicate keyword', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, modelValue: { emails: ['{{requester}}'] } },
    })
    const state = wrapper.vm.$.setupState
    const hideSpy = vi.fn()
    state.emailKeywordPopup = { hide: hideSpy }
    state.insertKeywordForEmail({ keyword: '{{requester}}' })
    expect(hideSpy).not.toHaveBeenCalled()
  })

  it('insertKeywordForContent calls addContentAtCurrentPosition on rich editor', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const addContentSpy = vi.fn()
    state.emailContent = { addContentAtCurrentPosition: addContentSpy }
    state.insertKeywordForContent({ keyword: '{{name}}' })
    expect(addContentSpy).toHaveBeenCalledWith('{{name}}')
  })

  it('contentKeywordSelectorHide calls focus on emailContent', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const focusSpy = vi.fn()
    state.emailContent = { focus: focusSpy }
    state.contentKeywordSelectorHide()
    expect(focusSpy).toHaveBeenCalled()
  })

  it('subjectKeywordPopupIsOpen closes other popups when opened', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, takeEmails: true },
    })
    const state = wrapper.vm.$.setupState
    const closeContent = vi.fn()
    const closeEmail = vi.fn()
    state.contentKeywordPopup = { handleClose: closeContent }
    state.emailKeywordPopup = { handleClose: closeEmail }
    state.subjectKeywordPopupIsOpen(true)
    expect(closeContent).toHaveBeenCalled()
    expect(closeEmail).toHaveBeenCalled()
  })

  it('contentKeywordPopupIsOpen closes other popups when opened', () => {
    const wrapper = mount(EmailActionInput, {
      props: { ...defaultProps, takeEmails: true },
    })
    const state = wrapper.vm.$.setupState
    const closeSubject = vi.fn()
    const closeEmail = vi.fn()
    state.subjectKeywordPopup = { handleClose: closeSubject }
    state.emailKeywordPopup = { handleClose: closeEmail }
    state.contentKeywordPopupIsOpen(true)
    expect(closeSubject).toHaveBeenCalled()
    expect(closeEmail).toHaveBeenCalled()
  })

  it('emailKeywordPopupIsOpen closes other popups when opened', () => {
    const wrapper = mount(EmailActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const closeSubject = vi.fn()
    const closeContent = vi.fn()
    state.subjectKeywordPopup = { handleClose: closeSubject }
    state.contentKeywordPopup = { handleClose: closeContent }
    state.emailKeywordPopupIsOpen(true)
    expect(closeSubject).toHaveBeenCalled()
    expect(closeContent).toHaveBeenCalled()
  })
})
