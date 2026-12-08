import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, vars) => (vars ? `${k}:${JSON.stringify(vars)}` : k),
  }),
}))

const routerPush = vi.fn()
const routerReplace = vi.fn()
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: routerReplace }),
  useRoute: () => ({ params: { id: 5 } }),
}))

const getModuleRoute = vi.fn((mod, name) => ({ name }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('@constants', () => ({ default: { USER_SURVEY: 'user_survey' } }))

const { updateScheduleSurveyApi, getScheduleSurveyApi } = vi.hoisted(() => ({
  updateScheduleSurveyApi: vi.fn(),
  getScheduleSurveyApi: vi.fn(),
}))

vi.mock('@/modules/user-survey/user-survey-api', () => ({
  updateScheduleSurveyApi: (...args) => updateScheduleSurveyApi(...args),
  getScheduleSurveyApi: (...args) => getScheduleSurveyApi(...args),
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

import Edit from '../../schedule-survey/edit.vue'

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

const FlotoContentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-FlotoContentLoader" :data-loading="loading"><slot /></div>',
}

const mountEdit = () =>
  mount(Edit, {
    global: {
      stubs: {
        FlotoFixedView: FlotoFixedViewStub,
        FlotoPageHeader: FlotoPageHeaderStub,
        FlotoContentLoader: FlotoContentLoaderStub,
      },
    },
  })

describe('UpdateScheduleSurvey (edit.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getScheduleSurveyApi.mockReset().mockResolvedValue({ id: 5, name: 's5' })
    updateScheduleSurveyApi.mockReset().mockResolvedValue({})
    routerPush.mockReset()
    routerReplace.mockReset()
  })

  it('renders edit page header', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.text()).toContain('value_schedule_survey')
    expect(wrapper.text()).toContain('edit')
  })

  it('fetches schedule survey by route id on mount', () => {
    mountEdit()
    expect(getScheduleSurveyApi).toHaveBeenCalledWith(5)
  })

  it('after fetch resolves, loading becomes false and form renders', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    expect(wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' }).props('defaultValue').id).toBe(5)
  })

  it('navigates to 404 on fetch rejection', async () => {
    getScheduleSurveyApi.mockReset().mockRejectedValueOnce(new Error('nope'))
    mountEdit()
    await flushPromises()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('submit triggers update and pushes to schedule-survey list', async () => {
    updateScheduleSurveyApi.mockResolvedValueOnce({})
    const wrapper = mountEdit()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' })
    await form.vm.$emit('submit', { id: 5, name: 'updated' })
    await flushPromises()
    expect(updateScheduleSurveyApi).toHaveBeenCalledWith({ id: 5, name: 'updated' }, 5)
    expect(routerPush).toHaveBeenCalled()
  })

  it('clicking the update button calls form.submit()', async () => {
    const wrapper = mountEdit()
    await flushPromises()
    const form = wrapper.findComponent({ name: 'ScheduleSurveyCreateForm' })
    const submitSpy = vi.spyOn(form.vm, 'submit')
    await wrapper.find('#create-update-btn').trigger('click')
    expect(submitSpy).toHaveBeenCalled()
  })
})
