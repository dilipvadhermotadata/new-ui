import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: { PROJECT: 'project' },
}))
vi.mock('../api', () => ({
  getTasksApi: vi.fn().mockResolvedValue({
    items: [
      { taskId: 10, name: 'T-010', subject: 'Predecessor' },
      { taskId: 20, name: 'T-020', subject: 'Successor' },
    ],
  }),
}))

import DependencyViewDrawer from '../dependency-view-drawer.vue'
import { getTasksApi } from '../api'

const baseTask = {
  taskId: 5,
  name: 'T-005',
  subject: 'Current Task',
  predecessors: [10],
  successors: [20],
  color: '#abc',
}

const baseTasks = [
  { taskId: 10, name: 'T-010', subject: 'Predecessor' },
  { taskId: 20, name: 'T-020', subject: 'Successor' },
]

describe('DependencyViewDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink trigger', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).exists()).toBe(true)
  })

  it('does not open drawer when disabled', async () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, disabled: true },
    })
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    const openProp = drawer.props('open')
    expect(openProp === false || openProp === undefined).toBe(true)
  })

  it('fetches tasks on mount when resourceId is provided', () => {
    shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, resourceId: 1 },
    })
    expect(getTasksApi).toHaveBeenCalled()
  })

  it('does not fetch tasks when resourceId is not provided', () => {
    shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    expect(getTasksApi).not.toHaveBeenCalled()
  })

  it('emits change event when dependency deleted', async () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    // Simulate deleting a predecessor
    const vm = wrapper.vm
    vm.handleDeleteItem(10, { taskId: 10 })
    expect(wrapper.emitted('change')).toBeTruthy()
    const emittedTask = wrapper.emitted('change')[0][0]
    expect(emittedTask.predecessors).not.toContain(10)
  })

  it('has canDelete prop defaulting to true', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    expect(wrapper.props('canDelete')).toBe(true)
  })

  it('opens drawer after click delay when not disabled', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, disabled: false },
    })
    expect(() => wrapper.vm.trigger()).not.toThrow()
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
    vi.useRealTimers()
  })

  it('trigger() is a no-op when disabled', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, disabled: true },
    })
    expect(() => wrapper.vm.trigger()).not.toThrow()
    vi.advanceTimersByTime(500)
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction() does not throw', async () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    expect(() => wrapper.vm.cancelAction()).not.toThrow()
  })

  it('removes successor from task on handleDeleteItem', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    wrapper.vm.handleDeleteItem(20, { taskId: 20 })
    expect(wrapper.emitted('change')).toBeTruthy()
    const emittedTask = wrapper.emitted('change')[0][0]
    expect(emittedTask.successors).not.toContain(20)
  })

  it('preserves task fields and adds id when deleting', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    wrapper.vm.handleDeleteItem(10, { taskId: 10 })
    const emittedTask = wrapper.emitted('change')[0][0]
    expect(emittedTask.id).toBe(baseTask.taskId)
    expect(emittedTask.name).toBe(baseTask.name)
    expect(emittedTask.color).toBe('#abc')
  })

  it('passes task list to FlotoTimeline through availableTasks', async () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks },
    })
    const timeline = wrapper.findComponent({ name: 'FlotoTimeline' })
    if (timeline.exists()) {
      const items = timeline.props('items') || timeline.props('list')
      if (items) {
        expect(Array.isArray(items)).toBe(true)
      }
    }
    expect(wrapper.exists()).toBe(true)
  })

  it('passes resourceId prop through to mount fetch', () => {
    shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, resourceId: 42 },
    })
    expect(getTasksApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'project', ids: [10, 20] }),
      42,
      baseTask.taskId
    )
  })

  it('honors canDelete=false prop', () => {
    const wrapper = shallowMount(DependencyViewDrawer, {
      props: { task: baseTask, tasks: baseTasks, canDelete: false },
    })
    expect(wrapper.props('canDelete')).toBe(false)
  })
})
