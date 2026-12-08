import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetTasksApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateTaskApi = vi.fn().mockResolvedValue({ id: 1 })
const mockUpdateTaskApi = vi.fn().mockResolvedValue({ id: 1 })
const mockDeleteTaskApi = vi.fn().mockResolvedValue({})

vi.mock('@data/task', () => ({
  defaultTask: { subject: '', description: '' },
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit' },
  userTypeMap: { all: 'all', technician: 'technician', logged_in_user: 'logged_in_user' },
  eventTypeMap: { load: 'load' },
}))

vi.mock('../api', () => ({
  createTaskApi: (...args) => mockCreateTaskApi(...args),
  updateTaskApi: (...args) => mockUpdateTaskApi(...args),
  getTasksApi: (...args) => mockGetTasksApi(...args),
  deleteTaskApi: (...args) => mockDeleteTaskApi(...args),
}))

vi.mock('@/components/numeric-slider/progress-viewver.vue', () => ({
  default: { name: 'ProgressViewer', template: '<div />' },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: (obj) => JSON.parse(JSON.stringify(obj)),
}))

import TaskCrud from '../task-crud.vue'

describe('TaskCrud', () => {
  beforeEach(() => {
    mockGetTasksApi.mockClear()
    mockCreateTaskApi.mockClear()
    mockUpdateTaskApi.mockClear()
    mockDeleteTaskApi.mockClear()
  })

  const mountComponent = (props = {}) =>
    shallowMount(TaskCrud, {
      props: {
        resourceId: 1,
        moduleName: 'request',
        filters: { sortBy: 'createdTime' },
        ...props,
      },
      global: {
        provide: {
          formRulesContext: {
            isFormRuleQualified: vi.fn(() => false),
          },
        },
      },
    })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('defaults disabled to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.disabled).toBe(false)
  })

  it('defaults hasStages to false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.hasStages).toBe(false)
  })

  it('defaults totalStages to 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.props.totalStages).toBe(0)
  })

  it('formatProgress returns completed/total string', () => {
    const wrapper = mountComponent()
    const result = wrapper.vm.$.setupState.formatProgress({ completed: 3, total: 5 })
    expect(result).toBe('3/5')
  })

  it('getTasks calls getTasksApi with correct params', async () => {
    mockGetTasksApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComponent({
      filters: { keyword: 'test', sortBy: 'createdTime' },
    })
    await wrapper.vm.$.setupState.getTasks(10, 0)
    expect(mockGetTasksApi).toHaveBeenCalledWith(
      expect.objectContaining({
        moduleName: 'request',
        filter: 'test',
        sortBy: 'createdTime',
      }),
      1,
      10,
      0
    )
  })

  it('getTasks forwards the status filter ids and operator to the api', async () => {
    mockGetTasksApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = mountComponent({
      filters: { sortBy: 'createdTime', statusIds: [2, 3], statusOperator: 'not_in' },
    })
    await wrapper.vm.$.setupState.getTasks(10, 0)
    expect(mockGetTasksApi.mock.calls[0][0]).toMatchObject({
      statusIds: [2, 3],
      statusOperator: 'not_in',
    })
  })

  it('addTask calls createTaskApi', async () => {
    mockCreateTaskApi.mockResolvedValue({ id: 1 })
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.addTask({ subject: 'New' })
    expect(mockCreateTaskApi).toHaveBeenCalledWith('request', 1, { subject: 'New' })
  })

  it('updateTask calls updateTaskApi', async () => {
    mockUpdateTaskApi.mockResolvedValue({ id: 1 })
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.updateTask({ id: 1, subject: 'Updated' })
    expect(mockUpdateTaskApi).toHaveBeenCalledWith('request', 1, { id: 1, subject: 'Updated' })
  })

  it('deleteTask calls deleteTaskApi and emits refresh-stages', async () => {
    mockDeleteTaskApi.mockResolvedValue({})
    const wrapper = mountComponent()
    await wrapper.vm.$.setupState.deleteTask({ id: 1 })
    expect(mockDeleteTaskApi).toHaveBeenCalledWith('request', 1, { id: 1 })
    expect(wrapper.emitted('refresh-stages')).toBeTruthy()
  })

  it('updateTask emits refresh-stages when statusId changed and hasStages', async () => {
    mockUpdateTaskApi.mockResolvedValue({ id: 1 })
    const wrapper = mountComponent({ hasStages: true })
    await wrapper.vm.$.setupState.updateTask({ id: 1, statusId: 2 })
    expect(wrapper.emitted('refresh-stages')).toBeTruthy()
  })

  it('initializes currentActiveStage from activeStage prop', () => {
    const wrapper = mountComponent({ activeStage: 3 })
    expect(wrapper.vm.$.setupState.currentActiveStage).toBe(3)
  })
})

describe('TaskCrud archived resource (TFS-49328)', () => {
  const mountCrud = (props = {}) =>
    shallowMount(TaskCrud, {
      props: {
        resourceId: 1,
        moduleName: 'asset_hardware',
        filters: { sortBy: 'createdTime' },
        ...props,
      },
      global: {
        provide: { formRulesContext: { isFormRuleQualified: vi.fn(() => false) } },
      },
    })

  beforeEach(() => mockGetTasksApi.mockClear())

  it('isResourceArchived defaults to false', () => {
    expect(mountCrud().vm.$.props.isResourceArchived).toBe(false)
  })

  it('getTasks forwards archived=true for archived resources', async () => {
    const wrapper = mountCrud({ isResourceArchived: true })
    await wrapper.vm.$.setupState.getTasks(10, 0)
    expect(mockGetTasksApi).toHaveBeenCalledWith(
      expect.objectContaining({ archived: true }),
      1,
      10,
      0
    )
  })

  it('getTasks forwards archived=false for active resources', async () => {
    const wrapper = mountCrud()
    await wrapper.vm.$.setupState.getTasks(10, 0)
    expect(mockGetTasksApi).toHaveBeenCalledWith(
      expect.objectContaining({ archived: false }),
      1,
      10,
      0
    )
  })
})
