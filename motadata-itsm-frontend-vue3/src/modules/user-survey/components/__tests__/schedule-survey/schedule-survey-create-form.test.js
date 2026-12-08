import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
  }),
}))

const tenantPrefrencesRef = ref({ minAudienceSize: { value: 10 } })
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: tenantPrefrencesRef }),
}))

const errorToast = vi.fn()
vi.mock('@motadata/ui', () => ({
  errorToast: (...args) => errorToast(...args),
}))

vi.mock('@/modules/auto-ticket-create/components/schedule-form.vue', () => ({
  default: {
    name: 'ScheduleForm',
    props: ['isScheduleSurvey', 'modelValue'],
    template: '<div class="stub-ScheduleForm" />',
  },
}))

vi.mock('@/modules/user-survey/components/user-survey-form.vue', () => ({
  default: {
    name: 'UserSurveyForm',
    props: ['formData', 'allowedFields'],
    template: '<div class="stub-UserSurveyForm" />',
  },
}))

import ScheduleSurveyCreateForm from '../../schedule-survey/schedule-survey-create-form.vue'

const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-FlotoForm" @submit.prevent="$emit(\'submit\')">' +
    '<slot /><slot name="submit" /></form>',
  methods: { submit: vi.fn() },
}

const baseProps = {
  moduleName: 'user_survey',
  processing: false,
  avoidDefaultValue: false,
  defaultValue: { id: 5, totalAudience: 50 },
}

const mountForm = (overrides = {}) =>
  mount(ScheduleSurveyCreateForm, {
    props: { ...baseProps, ...overrides },
    global: { stubs: { FlotoForm: FlotoFormStub } },
  })

describe('ScheduleSurveyCreateForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    errorToast.mockReset()
    tenantPrefrencesRef.value = { minAudienceSize: { value: 10 } }
  })

  it('renders ScheduleForm + UserSurveyForm', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'ScheduleForm' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'UserSurveyForm' }).exists()).toBe(true)
  })

  it('renders survey_details heading', () => {
    const wrapper = mountForm()
    expect(wrapper.text()).toContain('survey_details')
  })

  it('UserSurveyForm receives the configured allowedFields whitelist', () => {
    const wrapper = mountForm()
    const userForm = wrapper.findComponent({ name: 'UserSurveyForm' })
    expect(userForm.props('allowedFields')).toEqual([
      'displayName',
      'description',
      'serviceCatalogId',
      'owner',
      'departmentId',
      'locationId',
      'tags',
      'validityDays',
      'audienceCount',
    ])
  })

  it('formData starts from defaultValue + totalAudience=0', () => {
    const wrapper = mountForm()
    const userForm = wrapper.findComponent({ name: 'UserSurveyForm' })
    expect(userForm.props('formData').id).toBe(5)
    expect(userForm.props('formData').totalAudience).toBe(0)
  })

  it('handleSubmit blocks with errorToast when audience < minAudienceSize', async () => {
    tenantPrefrencesRef.value = { minAudienceSize: { value: 100 } }
    const wrapper = mountForm({ defaultValue: { id: 1, totalAudience: 5 } })
    await wrapper.find('form').trigger('submit')
    expect(errorToast).toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeFalsy()
  })

  it('handleSubmit emits submit with formData when audience meets the minimum', async () => {
    tenantPrefrencesRef.value = { minAudienceSize: { value: 5 } }
    const wrapper = mountForm({ defaultValue: { id: 1 } })
    // Force totalAudience above min via the rendered form
    wrapper.vm.formData.totalAudience = 100
    await wrapper.find('form').trigger('submit')
    expect(errorToast).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toHaveLength(1)
  })

  it('exposes submit() method via defineExpose', () => {
    const wrapper = mountForm()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('submit() calls formRef.value.submit()', () => {
    const wrapper = mountForm()
    const formComponent = wrapper.findComponent({ name: 'FlotoForm' })
    const submitSpy = vi.spyOn(formComponent.vm, 'submit')
    wrapper.vm.submit()
    expect(submitSpy).toHaveBeenCalled()
  })

  it('declares moduleName, processing, avoidDefaultValue as required', () => {
    expect(ScheduleSurveyCreateForm.props.moduleName.required).toBe(true)
    expect(ScheduleSurveyCreateForm.props.processing.required).toBe(true)
    expect(ScheduleSurveyCreateForm.props.avoidDefaultValue.required).toBe(true)
  })
})
