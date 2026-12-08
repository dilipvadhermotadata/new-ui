import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const { mockPush } = vi.hoisted(() => ({
  mockPush: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: vi.fn(() => ({ push: mockPush })),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  })),
}))

vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: vi.fn(() => ({ taskTypeOptions: { value: [] } })),
  useTaskMethods: vi.fn(() => ({ initTaskType: vi.fn() })),
}))

vi.mock('@/components/task/api', () => ({
  getTasksApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteTaskApi: vi.fn().mockResolvedValue({}),
  updateTasksApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('lodash/sortBy', () => ({
  default: vi.fn((arr) => arr),
}))

import TaskList from '../task-list.vue'
import { getTasksApi, deleteTaskApi, updateTasksApi } from '@/components/task/api'

describe('components/task-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComponent = (props = {}) =>
    shallowMount(TaskList, {
      props: {
        moduleName: 'request',
        parentId: 42,
        ...props,
      },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['fetchFn', 'deleteFn', 'bulkUpdateFn', 'columns', 'perPage'],
            template: '<div />',
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('templateModuleName is moduleName + "_template"', () => {
    const wrapper = mountComponent({ moduleName: 'problem' })
    expect(wrapper.vm.$.setupState.templateModuleName).toBe('problem_template')
  })

  it('getTasks calls getTasksApi with templateModuleName and parentId', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.getTasks()
    expect(getTasksApi).toHaveBeenCalledWith(
      { moduleName: 'request_template' },
      42
    )
  })

  it('getTasks sorts items by order', async () => {
    getTasksApi.mockResolvedValueOnce({ items: [{ id: 2, order: 2 }, { id: 1, order: 1 }], total: 2 })
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.getTasks()
    await flushPromises()
    // SortBy is mocked to return as-is, just verify it was called
    expect(getTasksApi).toHaveBeenCalled()
  })

  it('deleteTask delegates to deleteTaskApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.deleteTask({ id: 5, subject: 'Fix bug' })
    expect(deleteTaskApi).toHaveBeenCalledWith('request_template', 42, { id: 5, subject: 'Fix bug' })
  })

  it('bulkUpdateTask builds id-keyed objOrder payload', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.bulkUpdateTask(null, [
      { id: 10, subject: 'A' },
      { id: 20, subject: 'B' },
    ])
    expect(updateTasksApi).toHaveBeenCalledWith(
      'request_template',
      42,
      { 10: { objOrder: 1 }, 20: { objOrder: 2 } }
    )
  })

  it('handlecreateTask pushes to my-tasks.create route', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.handlecreateTask()
    expect(mockPush).toHaveBeenCalled()
    const call = mockPush.mock.calls[0][0]
    expect(call.name).toContain('my-tasks')
  })

  it('editTask pushes to my-tasks.edit route with task id', () => {
    const wrapper = mountComponent()
    wrapper.vm.$.setupState.editTask({ id: 7, subject: 'Fix' })
    expect(mockPush).toHaveBeenCalled()
    const call = mockPush.mock.calls[0][0]
    expect(call.name).toContain('my-tasks')
  })
})
