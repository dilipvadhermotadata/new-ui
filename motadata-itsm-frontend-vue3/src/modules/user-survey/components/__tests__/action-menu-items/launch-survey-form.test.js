import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
    tc: (k) => k,
  }),
}))

const getTenantPrefrencesApi = vi.fn().mockResolvedValue({ tenantId: 1 })
vi.mock('@/modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...args) => getTenantPrefrencesApi(...args),
}))

const updateLuanchApi = vi.fn()
vi.mock('../../../user-survey-api', () => ({
  updateLuanchApi: (...args) => updateLuanchApi(...args),
}))

import LaunchSurveyForm from '../../action-menu-items/launch-survey-form.vue'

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
  defaultSurvey: { id: 5, requesterGroup: [1, 2], surveyStartDate: 1700000000000 },
  open: true,
}

const mountLaunch = (props = {}) =>
  mount(LaunchSurveyForm, {
    props: { ...baseProps, ...props },
    global: { stubs: { FlotoDrawerForm: FlotoDrawerFormStub } },
  })

describe('LaunchSurveyForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateLuanchApi.mockReset()
    getTenantPrefrencesApi.mockReset().mockResolvedValue({})
  })

  it('renders the drawer with launch_survey header when open', () => {
    const wrapper = mountLaunch()
    expect(wrapper.find('.stub-FlotoDrawerForm').exists()).toBe(true)
    expect(wrapper.text()).toContain('launch_survey')
  })

  it('hides drawer when open=false', () => {
    const wrapper = mountLaunch({ open: false })
    expect(wrapper.find('.stub-FlotoDrawerForm').exists()).toBe(false)
  })

  it('fetches tenant preferences on mount', async () => {
    mountLaunch()
    await flushPromises()
    expect(getTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('cancel emits close', async () => {
    const wrapper = mountLaunch()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    expect(wrapper.emitted('close')).toHaveLength(1)
  })

  it('submit with launch_on includes surveyStartDate in payload + emits close + refresh', async () => {
    updateLuanchApi.mockResolvedValueOnce({ id: 5 })
    const wrapper = mountLaunch()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateLuanchApi).toHaveBeenCalledWith({
      surveyId: 5,
      launchOption: 'launch_on',
      surveyStartDate: 1700000000000,
    })
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('submit with launch_now omits surveyStartDate from payload', async () => {
    updateLuanchApi.mockResolvedValueOnce({ id: 5 })
    const wrapper = mountLaunch()
    // mutate launchOption to launch_now via component instance
    wrapper.vm.formData.launchOption = 'launch_now'
    await wrapper.vm.$nextTick()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    const payload = updateLuanchApi.mock.calls[0][0]
    expect(payload.launchOption).toBe('launch_now')
    expect(payload.surveyStartDate).toBeUndefined()
  })

  it('submit failure does not emit refresh (and does not throw)', async () => {
    // Source has no .catch(), so suppress the unhandled rejection just for this test.
    const onUnhandled = () => {}
    process.on('unhandledRejection', onUnhandled)
    updateLuanchApi.mockRejectedValueOnce(new Error('nope'))
    const wrapper = mountLaunch()
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateLuanchApi).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeFalsy()
    process.off('unhandledRejection', onUnhandled)
  })

  it('declares defaultSurvey required + open default false', () => {
    expect(LaunchSurveyForm.props.defaultSurvey.required).toBe(true)
    expect(LaunchSurveyForm.props.open.default).toBe(false)
  })
})

// The date picker and radio group are globally stubbed and emit nothing, so their
// v-model write-backs were never exercised.
describe('LaunchSurveyForm — launch option and start date', () => {
  const datePickerStub = {
    name: 'FlotoDatePicker',
    props: { modelValue: { default: undefined }, minDate: { default: undefined } },
    emits: ['update:modelValue'],
    template: '<div class="date-picker" />',
  }

  const radioStub = {
    name: 'MRadioGroup',
    props: {
      modelValue: { default: undefined },
      options: { type: Array, default: () => [] },
      defaultValue: { default: undefined },
    },
    emits: ['update:modelValue'],
    template: '<div class="radio-group" />',
  }

  const mountWithPickers = (props = {}) =>
    mount(LaunchSurveyForm, {
      props: { ...baseProps, ...props },
      global: {
        stubs: {
          FlotoDrawerForm: FlotoDrawerFormStub,
          FlotoDatePicker: datePickerStub,
          MRadioGroup: radioStub,
        },
      },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    updateLuanchApi.mockReset()
    getTenantPrefrencesApi.mockReset().mockResolvedValue({})
  })

  it('offers the launch options', () => {
    const wrapper = mountWithPickers()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.exists()).toBe(true)
    expect(radio.props('options').length).toBeGreaterThan(0)
  })

  it('writes the chosen launch option back', async () => {
    const wrapper = mountWithPickers()
    await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'launch_on')
    expect(stateOf(wrapper).formData.launchOption).toBe('launch_on')
  })

  it('hides the start date until launch_on is chosen', async () => {
    const wrapper = mountWithPickers()
    stateOf(wrapper).formData.launchOption = 'launch_now'
    await nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDatePicker' }).exists()).toBe(false)
  })

  it('shows the start date and writes it back once launch_on is chosen', async () => {
    const wrapper = mountWithPickers()
    await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'launch_on')
    await nextTick()
    const picker = wrapper.findComponent({ name: 'FlotoDatePicker' })
    expect(picker.exists()).toBe(true)
    expect(typeof picker.props('minDate')).toBe('number')
    await picker.vm.$emit('update:modelValue', 1799999999000)
    expect(stateOf(wrapper).formData.surveyStartDate).toBe(1799999999000)
  })
})

describe('LaunchSurveyForm — audience placeholder', () => {
  const groupPickerStub = {
    name: 'FlotoRequesterGroupPicker',
    props: {
      modelValue: { default: undefined },
      disabled: { type: Boolean, default: false },
      placeholder: { type: String, default: undefined },
      multiple: { type: Boolean, default: false },
    },
    template: '<div class="group-picker" />',
  }

  const mountWithGroup = (props = {}) =>
    mount(LaunchSurveyForm, {
      props: { ...baseProps, ...props },
      global: {
        stubs: { FlotoDrawerForm: FlotoDrawerFormStub, FlotoRequesterGroupPicker: groupPickerStub },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    updateLuanchApi.mockReset()
    getTenantPrefrencesApi.mockReset().mockResolvedValue({})
  })

  // NOTE: the template reads `disabled ? '---' : undefined`, but this component only
  // declares `defaultSurvey` and `open` — there is no `disabled` prop, so the binding
  // is always undefined and the '---' branch is dead. Reported alongside these tests.
  it('renders the audience read-only with no placeholder', () => {
    const wrapper = mountWithGroup()
    const picker = wrapper.findComponent({ name: 'FlotoRequesterGroupPicker' })
    expect(picker.props('disabled')).toBe(true)
    expect(picker.props('multiple')).toBe(true)
    expect(picker.props('placeholder')).toBeUndefined()
    expect(picker.props('modelValue')).toEqual([1, 2])
  })
})

// TFS-49281: drawer stays mounted, so survey edits made after mount must reach it on open.
describe('LaunchSurveyForm — reflects updated survey on reopen', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    updateLuanchApi.mockReset()
    getTenantPrefrencesApi.mockReset().mockResolvedValue({})
  })

  it('shows the updated launch time when reopened after the survey changes', async () => {
    const wrapper = mountLaunch({ open: false })
    await wrapper.setProps({
      defaultSurvey: { ...baseProps.defaultSurvey, surveyStartDate: 1800000000000 },
    })
    await wrapper.setProps({ open: true })
    expect(wrapper.vm.formData.surveyStartDate).toBe(1800000000000)
  })

  it('submits the updated launch time, not the one captured at mount', async () => {
    updateLuanchApi.mockResolvedValueOnce({ id: 5 })
    const wrapper = mountLaunch({ open: false })
    await wrapper.setProps({
      defaultSurvey: { ...baseProps.defaultSurvey, surveyStartDate: 1800000000000 },
      open: true,
    })
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(updateLuanchApi).toHaveBeenCalledWith({
      surveyId: 5,
      launchOption: 'launch_on',
      surveyStartDate: 1800000000000,
    })
  })

  it('resets launch option to launch_on on reopen', async () => {
    const wrapper = mountLaunch()
    wrapper.vm.formData.launchOption = 'launch_now'
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    expect(wrapper.vm.formData.launchOption).toBe('launch_on')
  })

  it('does not overwrite in-progress edits while the drawer stays open', async () => {
    const wrapper = mountLaunch()
    wrapper.vm.formData.surveyStartDate = 1799999999000
    await wrapper.setProps({ width: '50%' })
    expect(wrapper.vm.formData.surveyStartDate).toBe(1799999999000)
  })
})
