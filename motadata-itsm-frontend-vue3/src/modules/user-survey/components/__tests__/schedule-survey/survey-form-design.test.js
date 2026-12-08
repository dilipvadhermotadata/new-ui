import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
  }),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 9 } }),
}))

const getModuleRoute = vi.fn((mod, name) => ({ name }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@constants', () => ({
  default: { USER_SURVEY_SCHEDULE: 'user_survey_schedule' },
}))

const { updateScheduleSurveyApi, getScheduleSurveyApi } = vi.hoisted(() => ({
  updateScheduleSurveyApi: vi.fn(),
  getScheduleSurveyApi: vi.fn(),
}))

vi.mock('@/modules/user-survey/user-survey-api', () => ({
  updateScheduleSurveyApi: (...args) => updateScheduleSurveyApi(...args),
  getScheduleSurveyApi: (...args) => getScheduleSurveyApi(...args),
}))

vi.mock('@/modules/user-survey/components/user-survey-form-tab.vue', () => ({
  default: {
    name: 'UserSurveyFormTab',
    props: {
      moduleName: { type: String, default: undefined },
      resource: { type: Object, default: undefined },
      updateApi: { type: Function, default: undefined },
      isDataLoaded: { type: Boolean, default: false },
    },
    template: '<div class="stub-FormTab" />',
  },
}))

import SurveyFormDesign from '../../schedule-survey/survey-form-design.vue'

const FlotoFixedViewStub = {
  name: 'FlotoFixedView',
  template: '<div class="stub-FlotoFixedView"><slot /></div>',
}

const FlotoContentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
}

const FlotoPageHeaderStub = {
  name: 'FlotoPageHeader',
  props: ['title'],
  template:
    '<div class="stub-FlotoPageHeader"><h1>{{ title }}</h1><slot name="back-button" /></div>',
}

const mountDesign = () =>
  mount(SurveyFormDesign, {
    global: {
      stubs: {
        FlotoFixedView: FlotoFixedViewStub,
        FlotoContentLoader: FlotoContentLoaderStub,
        FlotoPageHeader: FlotoPageHeaderStub,
      },
    },
  })

describe('SurveyFormDesign', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getScheduleSurveyApi.mockReset().mockResolvedValue({ id: 9, name: 'sched-9', displayName: 'D' })
  })

  it('shows the loader before fetch resolves', () => {
    getScheduleSurveyApi.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = mountDesign()
    expect(wrapper.find('.stub-FlotoContentLoader').attributes('data-loading')).toBe('true')
  })

  it('fetches schedule survey via getScheduleSurveyApi(route.params.id)', () => {
    mountDesign()
    expect(getScheduleSurveyApi).toHaveBeenCalledWith(9)
  })

  it('after data loads, renders UserSurveyFormTab with module=USER_SURVEY_SCHEDULE', async () => {
    const wrapper = mountDesign()
    await flushPromises()
    const tab = wrapper.findComponent({ name: 'UserSurveyFormTab' })
    expect(tab.exists()).toBe(true)
    expect(tab.props('moduleName')).toBe('user_survey_schedule')
    expect(tab.props('resource').id).toBe(9)
    expect(tab.props('isDataLoaded')).toBe(true)
  })

  it('header title interpolates resource.name + displayName', async () => {
    const wrapper = mountDesign()
    await flushPromises()
    expect(wrapper.text()).toContain('name_displayName_survey_form')
    expect(wrapper.text()).toContain('sched-9')
    expect(wrapper.text()).toContain('"D"')
  })

  it('back button is wired to schedule-survey route', async () => {
    const wrapper = mountDesign()
    await flushPromises()
    expect(getModuleRoute).toHaveBeenCalledWith('user-survey', 'schedule-survey')
  })
})
