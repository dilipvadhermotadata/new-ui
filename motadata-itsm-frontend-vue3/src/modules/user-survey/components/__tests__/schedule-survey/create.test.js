import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
  }),
}))

const routerPush = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

const getModuleRoute = vi.fn((mod, name, opts) => ({ name, params: opts?.params }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@constants', () => ({ default: { USER_SURVEY: 'user_survey' } }))

const createScheduleSurveyApi = vi.fn()
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  createScheduleSurveyApi: (...args) => createScheduleSurveyApi(...args),
}))

vi.mock('@/modules/user-survey/components/schedule-survey/schedule-survey-create-form.vue', () => ({
  default: {
    name: 'ScheduleSurveyCreateForm',
    props: ['moduleName', 'processing', 'avoidDefaultValue', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="stub-Form" />',
    methods: { submit: vi.fn() },
  },
}))

import Create from '../../schedule-survey/create.vue'

const FlotoFixedViewStub = {
  name: 'FlotoFixedView',
  template: '<div class="stub-FlotoFixedView"><slot /></div>',
}

const FlotoPageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['title'],
  template:
    '<div class="stub-FlotoPageHeader"><h1>{{ title }}</h1><slot name="after-title" /></div>',
}

const mountCreate = () =>
  mount(Create, {
    global: {
      stubs: {
        FlotoFixedView: FlotoFixedViewStub,
        FlotoPageHeader: FlotoPageHeaderStub,
      },
    },
  })

describe('CreateScheduleSurvey', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createScheduleSurveyApi.mockReset()
    routerPush.mockReset()
  })

  it('renders the page header with create-survey title', () => {
    const wrapper = mountCreate()
    expect(wrapper.text()).toContain('value_schedule_survey')
    expect(wrapper.text()).toContain('create')
  })

  it('renders the schedule-survey form with default value', () => {
    const wrapper = mountCreate()
    const form = wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue')).toEqual({
      flotoSchedule: {},
      excludeTechnicians: true,
    })
  })

  it('clicking create triggers form.submit() via formRef', async () => {
    const wrapper = mountCreate()
    const form = wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' })
    const submitSpy = vi.spyOn(form.vm, 'submit')
    await wrapper.find('#create-update-btn').trigger('click')
    expect(submitSpy).toHaveBeenCalled()
  })

  it('submit calls createScheduleSurveyApi and pushes to schedule-survey-form route', async () => {
    createScheduleSurveyApi.mockResolvedValueOnce({ id: 100 })
    const wrapper = mountCreate()
    const form = wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' })
    await form.vm.$emit('submit', { x: 1 })
    await flushPromises()
    expect(createScheduleSurveyApi).toHaveBeenCalledWith({ x: 1 })
    expect(routerPush).toHaveBeenCalled()
  })

  it('cancel link points to schedule-survey list', () => {
    const wrapper = mountCreate()
    expect(wrapper.find('#cancel-btn').exists()).toBe(true)
    expect(getModuleRoute).toHaveBeenCalledWith('user-survey', 'schedule-survey')
  })
})
