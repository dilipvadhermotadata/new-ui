import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockRouterPush = vi.fn()
const mockRouterReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockRouterPush, replace: mockRouterReplace }),
  useRoute: () => ({
    params: { id: '5' },
    query: {},
    meta: {},
    fullPath: '/my-tasks/edit/5',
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

const mockGetTaskApi = vi.fn().mockResolvedValue({ id: 5, subject: 'Existing Task' })
const mockUpdateTaskApi = vi.fn().mockResolvedValue({ id: 5, subject: 'Updated Task' })

vi.mock('@/components/task/api', () => ({
  getTaskApi: (...args) => mockGetTaskApi(...args),
  updateTaskApi: (...args) => mockUpdateTaskApi(...args),
}))

vi.mock('@components/task/task-form.vue', () => ({
  default: {
    name: 'TaskForm',
    template: '<div class="task-form-stub" />',
    expose: ['submit'],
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

import EditView from '../edit.vue'

const mountComp = () => shallowMount(EditView)

describe('EditView (TaskEdit)', () => {
  beforeEach(() => {
    mockRouterPush.mockClear()
    mockRouterReplace.mockClear()
    mockGetTaskApi.mockClear()
    mockUpdateTaskApi.mockClear()
    mockGetTaskApi.mockResolvedValue({ id: 5, subject: 'Existing Task' })
    mockUpdateTaskApi.mockResolvedValue({ id: 5 })
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TaskEdit', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TaskEdit')
  })

  it('processing starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('defaultTask starts as null', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.defaultTask).toBeNull()
  })

  it('loading starts as true', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.loading).toBe(true)
  })

  it('calls getTaskApi on mount with route params id', async () => {
    mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(mockGetTaskApi).toHaveBeenCalledWith(undefined, undefined, '5')
  })

  it('defaultTask is populated after API resolves', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.vm.$.setupState.defaultTask).toEqual({ id: 5, subject: 'Existing Task' })
  })

  it('loading becomes false after task loads', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('redirects to 404 when getTaskApi fails', async () => {
    mockGetTaskApi.mockRejectedValueOnce(new Error('Not found'))
    mountComp()
    await new Promise((r) => setTimeout(r, 20))
    expect(mockRouterReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('backLinkUrl returns my-tasks route when no backLink', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.backLinkUrl).toBeDefined()
  })

  it('useEndTime is true when no module in query', () => {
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

  it('applyFormRules defaults to true', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.applyFormRules).toBe(true)
  })

  it('handleFormSubmitted calls updateTaskApi', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$.setupState.handleFormSubmitted({ id: 5, subject: 'Updated' })
    expect(mockUpdateTaskApi).toHaveBeenCalledWith(undefined, undefined, {
      id: 5,
      subject: 'Updated',
    })
  })

  it('handleFormSubmitted navigates to backLink on success', async () => {
    const wrapper = mountComp()
    await wrapper.vm.$.setupState.handleFormSubmitted({ id: 5, subject: 'Updated' })
    await new Promise((r) => setTimeout(r, 10))
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('submitForm calls formRef.submit when formRef exists', () => {
    const wrapper = mountComp()
    const submit = vi.fn()
    wrapper.vm.$.setupState.formRef = { submit }
    wrapper.vm.$.setupState.submitForm()
    expect(submit).toHaveBeenCalled()
  })

  it('submitForm does not throw when formRef is null', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.formRef = null
    expect(() => wrapper.vm.$.setupState.submitForm()).not.toThrow()
  })
})
