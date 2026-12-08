import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({
  default: { USER_SURVEY: 'user_survey', SCHEDULE_SURVEY: 'schedule_survey' },
}))

const updateApi = vi.fn()
const updateScheduleSurveyApi = vi.fn()
vi.mock('../../../user-survey-api', () => ({
  updateApi: (...args) => updateApi(...args),
  updateScheduleSurveyApi: (...args) => updateScheduleSurveyApi(...args),
}))

vi.mock('../../action-menu-items/update-email-template-form.vue', () => ({
  default: {
    name: 'UpdateEmailTemplateForm',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="stub-UpdateEmailTemplateForm" />',
  },
}))

// Defensive: in case the form stub above doesn't catch (path-resolution edge cases),
// stub the keyword API so its store fetch doesn't blow up on undefined response.
vi.mock('@/state/keyword/api', () => ({
  getKeywordsApi: vi.fn().mockResolvedValue({}),
}))

import UpdateEmailTemplateDrawer from '../../action-menu-items/update-email-template-drawer.vue'

const FlotoDrawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['width', 'open'],
  emits: ['cancel', 'submit'],
  template:
    '<div class="stub-FlotoDrawerForm" v-if="open">' +
    '<slot name="header" /><slot />' +
    '<slot name="actions" :submit="() => $emit(\'submit\')" :hide="() => $emit(\'cancel\')" />' +
    '</div>',
}

const baseProps = {
  userSurvey: { id: 9, emailContent: 'hello', emailSubject: 'subj' },
  moduleName: 'user_survey',
  open: true,
}

const mountDrawer = (props = {}) =>
  mount(UpdateEmailTemplateDrawer, {
    props: { ...baseProps, ...props },
    global: { stubs: { FlotoDrawerForm: FlotoDrawerFormStub } },
  })

describe('UpdateEmailTemplateDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateApi.mockReset()
    updateScheduleSurveyApi.mockReset()
  })

  it('renders header survey_form_notification_template + form when open', () => {
    const wrapper = mountDrawer()
    expect(wrapper.text()).toContain('survey_form_notification_template')
    expect(wrapper.findComponent({ name: 'UpdateEmailTemplateForm' }).exists()).toBe(true)
  })

  it('hides when open=false', () => {
    const wrapper = mountDrawer({ open: false })
    expect(wrapper.find('.stub-FlotoDrawerForm').exists()).toBe(false)
  })

  it('cancel emits close', async () => {
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('submit with USER_SURVEY moduleName calls updateApi with email subject + content', async () => {
    updateApi.mockResolvedValueOnce({ id: 9 })
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith({ emailContent: 'hello', emailSubject: 'subj' }, 9)
    expect(updateScheduleSurveyApi).not.toHaveBeenCalled()
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('submit with non-USER_SURVEY moduleName calls updateScheduleSurveyApi', async () => {
    updateScheduleSurveyApi.mockResolvedValueOnce({ id: 9 })
    const wrapper = mountDrawer({ moduleName: 'schedule_survey' })
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateScheduleSurveyApi).toHaveBeenCalledWith(
      { emailContent: 'hello', emailSubject: 'subj' },
      9
    )
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('submit failure does not emit close (close only on success)', async () => {
    // Source has no .catch(), so a rejection becomes an unhandled rejection at the runtime level.
    // Suppress just for this test to keep the assertion focused on close-not-emitted behavior.
    const onUnhandled = () => {}
    process.on('unhandledRejection', onUnhandled)
    updateApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateApi).toHaveBeenCalled()
    expect(wrapper.emitted('close')).toBeFalsy()
    process.off('unhandledRejection', onUnhandled)
  })

  it('declares userSurvey + moduleName required, open default false', () => {
    expect(UpdateEmailTemplateDrawer.props.userSurvey.required).toBe(true)
    expect(UpdateEmailTemplateDrawer.props.moduleName.required).toBe(true)
    expect(UpdateEmailTemplateDrawer.props.open.default).toBe(false)
  })
})

// The nested form is globally stubbed and emits nothing, so the drawer's v-model
// write-back was never exercised.
describe('UpdateEmailTemplateDrawer — template write-back', () => {
  const innerFormStub = {
    name: 'UpdateEmailTemplateForm',
    props: {
      modelValue: { type: Object, default: undefined },
      moduleName: { type: String, default: undefined },
    },
    emits: ['update:modelValue'],
    template: '<div class="inner-form" />',
  }

  const mountWithForm = (props = {}) =>
    mount(UpdateEmailTemplateDrawer, {
      props: { ...baseProps, ...props },
      global: {
        stubs: { FlotoDrawerForm: FlotoDrawerFormStub, UpdateEmailTemplateForm: innerFormStub },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('scopes the nested form to the survey module', () => {
    const wrapper = mountWithForm()
    expect(wrapper.findComponent({ name: 'UpdateEmailTemplateForm' }).props('moduleName')).toBe(
      'user_survey'
    )
  })

  it('writes edits from the nested form back onto the drawer form data', async () => {
    const wrapper = mountWithForm()
    const next = { emailSubject: 'new subject', emailContent: 'new content' }
    await wrapper
      .findComponent({ name: 'UpdateEmailTemplateForm' })
      .vm.$emit('update:modelValue', next)
    expect(wrapper.vm.$.setupState.formData).toEqual(next)
    expect(wrapper.findComponent({ name: 'UpdateEmailTemplateForm' }).props('modelValue')).toEqual(
      next
    )
  })
})
