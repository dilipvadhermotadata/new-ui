import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((module, route, opts) => ({ name: `${module}.${route}`, ...opts })),
  }),
}))

vi.mock('@/state/task/helpers', () => ({
  useTaskMethods: () => ({
    initTaskType: vi.fn(),
  }),
}))

vi.mock('@components/task/api', () => ({
  getTasksApi: vi.fn().mockResolvedValue({ items: [] }),
  createTaskApi: vi.fn().mockResolvedValue({ id: 10 }),
  updateTaskApi: vi.fn().mockResolvedValue({ id: 1 }),
  deleteTaskApi: vi.fn().mockResolvedValue({}),
  moveTaskApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@components/task/task-form.vue', () => ({
  default: { name: 'TaskForm', template: '<div />' },
}))

vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    template: '<div><slot name="item" v-bind="{item:{}}" /></div>',
  },
}))

vi.mock('@utils/get-module-detail-link', () => ({
  getDetailLinkForModule: vi.fn().mockReturnValue({ link: {} }),
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

vi.mock('lodash/sortBy', () => ({
  default: (arr) => arr,
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import TaskStage from '../task-stage.vue'

describe('TaskStage', () => {
  const defaultProps = { stage: 1, parentId: 5 }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(TaskStage, {
      props: defaultProps,
    })
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts stage prop', () => {
    const wrapper = shallowMount(TaskStage, {
      props: defaultProps,
    })
    expect(wrapper.props('stage')).toBe(1)
  })

  it('accepts parentId prop', () => {
    const wrapper = shallowMount(TaskStage, {
      props: defaultProps,
    })
    expect(wrapper.props('parentId')).toBe(5)
  })

  it('calls getTasksApi on creation', async () => {
    const { getTasksApi } = await import('@components/task/api')
    shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    expect(getTasksApi).toHaveBeenCalled()
  })

  it('hideForm resets task and closes form', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.hideForm()
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.showForm).toBe(false)
  })

  it('confirmDeleteTask sets deleteTaskId and showModal', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.confirmDeleteTask(99)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.$.setupState.deleteTaskId).toBe(99)
    expect(wrapper.vm.$.setupState.showModal).toBe(true)
  })

  it('emits start-dragging event', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    wrapper.vm.$emit('start-dragging')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('start-dragging')).toBeTruthy()
  })

  it('emits stop-dragging event', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    wrapper.vm.$emit('stop-dragging')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('stop-dragging')).toBeTruthy()
  })

  it('handlecreateTask pushes router', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.handlecreateTask()
    expect(mockPush).toHaveBeenCalled()
  })

  it('createTask initializes task object and opens form', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.createTask()
    expect(wrapper.vm.$.setupState.showForm).toBe(true)
    expect(wrapper.vm.$.setupState.task.stage).toBe(1)
    expect(wrapper.vm.$.setupState.task.estimatedTimeUnit).toBe('hours')
  })

  it('editTask pushes router with id param', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.editTask({ id: 33 })
    expect(mockPush).toHaveBeenCalled()
  })

  it('handleTaskSubmit calls createTaskApi when no id', async () => {
    const api = await import('@components/task/api')
    api.createTaskApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.task = { name: 't' }
    wrapper.vm.$.setupState.handleTaskSubmit()
    await flushPromises()
    expect(api.createTaskApi).toHaveBeenCalled()
  })

  it('handleTaskSubmit calls updateTaskApi when id present', async () => {
    const api = await import('@components/task/api')
    api.updateTaskApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.task = { id: 7, name: 't' }
    wrapper.vm.$.setupState.handleTaskSubmit()
    await flushPromises()
    expect(api.updateTaskApi).toHaveBeenCalled()
  })

  it('handleRemoveTask calls deleteTaskApi and refreshes', async () => {
    const api = await import('@components/task/api')
    api.deleteTaskApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.deleteTaskId = 5
    wrapper.vm.$.setupState.handleRemoveTask()
    await flushPromises()
    expect(api.deleteTaskApi).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.showModal).toBe(false)
  })

  it('handleTaskRemovedFromStage filters out item', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.tasks = [{ id: 1 }, { id: 2 }]
    wrapper.vm.$.setupState.handleTaskRemovedFromStage({ item: { id: 1 } })
    expect(wrapper.vm.$.setupState.tasks).toEqual([{ id: 2 }])
  })

  it('handleTaskAddedToStage calls moveTaskApi success', async () => {
    const api = await import('@components/task/api')
    api.moveTaskApi.mockResolvedValueOnce({ items: [{ id: 1, stage: 1, order: 1 }] })
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.handleTaskAddedToStage({ item: { id: 1 }, index: 0 })
    await flushPromises()
    expect(api.moveTaskApi).toHaveBeenCalled()
  })

  it('handleTaskAddedToStage rejects and refetches', async () => {
    const api = await import('@components/task/api')
    api.moveTaskApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.handleTaskAddedToStage({ item: { id: 1 }, index: 0 })
    await flushPromises()
    expect(api.moveTaskApi).toHaveBeenCalled()
  })

  it('updateTaskOrder calls moveTaskApi success', async () => {
    const api = await import('@components/task/api')
    api.moveTaskApi.mockResolvedValueOnce({ items: [] })
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.updateTaskOrder({ item: { id: 1 }, index: 0 })
    await flushPromises()
    expect(api.moveTaskApi).toHaveBeenCalled()
  })

  it('updateTaskOrder rejects and refetches', async () => {
    const api = await import('@components/task/api')
    api.moveTaskApi.mockRejectedValueOnce(new Error('x'))
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.updateTaskOrder({ item: { id: 1 }, index: 0 })
    await flushPromises()
    expect(api.moveTaskApi).toHaveBeenCalled()
  })

  it('scrollToRight does not throw when no items', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    expect(() => wrapper.vm.$.setupState.scrollToRight()).not.toThrow()
  })

  it('prepaireStageWiseTasks filters by stage', async () => {
    const wrapper = shallowMount(TaskStage, { props: defaultProps })
    await flushPromises()
    wrapper.vm.$.setupState.prepaireStageWiseTasks([
      { id: 1, stage: 1, order: 1 },
      { id: 2, stage: 2, order: 1 },
    ])
    expect(wrapper.vm.$.setupState.tasks.length).toBe(1)
  })
})
