import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
  useRoute: () => ({
    params: {},
    query: {},
    meta: {},
    fullPath: '/my-tasks/create',
  }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: ref(false),
  }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, action) => ({ name: `${mod}${action ? '.' + action : ''}` })),
  }),
}))

const mockCreateTaskApi = vi.fn().mockResolvedValue({ id: 1 })
vi.mock('@components/task/api', () => ({
  createTaskApi: (...args) => mockCreateTaskApi(...args),
}))

vi.mock('@components/task/task-form.vue', () => ({
  default: {
    name: 'TaskForm',
    template: '<div class="task-form-stub" />',
    methods: { submit: vi.fn() },
  },
}))

vi.mock('@constants', () => ({
  default: {
    TASK: 'task',
    SERVICE_CATALOG: 'service_catalog',
    PROJECT: 'project',
    REQUEST_TEMPLATE: 'request_template',
    PROBLEM_TEMPLATE: 'problem_template',
    CHANGE_TEMPLATE: 'change_template',
    RELEASE_TEMPLATE: 'release_template',
  },
}))

import CreateView from '../create.vue'

const mountComp = () =>
  shallowMount(CreateView, {
    global: {
      stubs: {
        TaskForm: { name: 'TaskForm', template: '<div />', expose: ['submit'] },
      },
    },
  })

describe('CreateView (TaskCreate)', () => {
  beforeEach(() => {
    mockRouterPush.mockClear()
    mockRouterReplace.mockClear()
    mockCreateTaskApi.mockClear()
    mockCreateTaskApi.mockResolvedValue({ id: 1 })
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TaskCreate', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TaskCreate')
  })

  it('creatingTask starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.creatingTask).toBe(false)
  })

  it('formConsumerKey starts at 1', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.formConsumerKey).toBe(1)
  })

  it('defaultData starts as empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.defaultData).toEqual({})
  })

  it('backLinkUrl defaults to my-tasks route when no backLink', () => {
    const wrapper = mountComp()
    const url = wrapper.vm.$.setupState.backLinkUrl
    expect(url).toBeDefined()
  })

  it('useEndTime is true when no module in query (no endTimeModules)', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useEndTime).toBe(true)
  })

  it('useStartTime is true when no module in query', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useStartTime).toBe(true)
  })

  it('useStatus is true when no module in query', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useStatus).toBe(true)
  })

  it('useTaskDuration is false when module is not PROJECT', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useTaskDuration).toBe(false)
  })

  it('useTaskCompletion is false when module is not PROJECT', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useTaskCompletion).toBe(false)
  })

  it('useEstimatedTime is false when module not a template', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.useEstimatedTime).toBe(false)
  })

  it('applyFormRules defaults to true', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.applyFormRules).toBe(true)
  })

  it('handleResetForm increments formConsumerKey', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleResetForm()
    expect(wrapper.vm.$.setupState.formConsumerKey).toBe(2)
  })

  it('handleFormSubmitted calls createTaskApi', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$.setupState.handleFormSubmitted({ subject: 'New Task' })
    expect(mockCreateTaskApi).toHaveBeenCalledWith(
      undefined,
      undefined,
      expect.objectContaining({ subject: 'New Task' })
    )
  })

  it('handleFormSubmitted navigates on success', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$.setupState.handleFormSubmitted({ subject: 'New' })
    await new Promise((r) => setTimeout(r, 10))
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('submitForm calls formRef.submit if formRef exists', () => {
    const wrapper = mountComp()
    const submitFn = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit: submitFn }
    wrapper.vm.$.setupState.submitForm()
    expect(submitFn).toHaveBeenCalled()
  })

  it('submitForm does not throw when formRef is null', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.formRef = null
    expect(() => wrapper.vm.$.setupState.submitForm()).not.toThrow()
  })
})
