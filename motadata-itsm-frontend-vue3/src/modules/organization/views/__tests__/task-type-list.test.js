import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetTaskTypes = vi.fn().mockResolvedValue([])
const mockUpdateTaskTypes = vi.fn().mockResolvedValue([])
const mockUpdateTaskType = vi.fn().mockResolvedValue({ id: 1 })
const mockRemoveTaskType = vi.fn().mockResolvedValue({})
const mockCreateTaskType = vi.fn().mockResolvedValue({ id: 10 })

vi.mock('@/state/task/api', () => ({
  getTaskTypes: (...a) => mockGetTaskTypes(...a),
}))
vi.mock('../../task-type-api', () => ({
  updateTaskTypes: (...a) => mockUpdateTaskTypes(...a),
  updateTaskType: (...a) => mockUpdateTaskType(...a),
  removeTaskType: (...a) => mockRemoveTaskType(...a),
  createTaskType: (...a) => mockCreateTaskType(...a),
}))
vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: { template: '<div><slot name="item" /></div>', name: 'SortableList' },
}))
vi.mock('@components/sortable/sortable-list-item.vue', () => ({
  default: { template: '<div><slot /></div>', name: 'SortableListItem' },
}))
vi.mock('../../components/task-type-item.vue', () => ({
  default: { template: '<div />', name: 'TaskTypeItem' },
}))
vi.mock('../../components/task-type-form.vue', () => ({
  default: { template: '<div />', name: 'TaskTypeForm' },
}))

import TaskTypeList from '../task-type-list.vue'

function mount() {
  return shallowMount(TaskTypeList)
}

describe('TaskTypeList view', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('fetchTaskTypes calls getTaskTypes and wraps in items', async () => {
    mockGetTaskTypes.mockResolvedValueOnce([{ id: 1 }])
    const wrapper = mount()
    const result = await wrapper.vm.fetchTaskTypes()
    expect(result).toEqual({ items: [{ id: 1 }] })
  })

  it('creatFn calls createTaskType', async () => {
    const wrapper = mount()
    await wrapper.vm.creatFn({ name: 'Bug Fix' })
    expect(mockCreateTaskType).toHaveBeenCalledWith({ name: 'Bug Fix' })
  })

  it('updateFn calls updateTaskType and returns result', async () => {
    mockUpdateTaskType.mockResolvedValueOnce({ id: 1, name: 'updated' })
    const wrapper = mount()
    const result = await wrapper.vm.updateFn({ id: 1, name: 'updated' })
    expect(mockUpdateTaskType).toHaveBeenCalled()
    expect(result).toEqual({ id: 1, name: 'updated' })
  })

  it('removeFn calls removeTaskType', async () => {
    const wrapper = mount()
    await wrapper.vm.removeFn({ id: 3 })
    expect(mockRemoveTaskType).toHaveBeenCalledWith({ id: 3 })
  })

  it('handleRemoveTaskType delegates to removeFn', async () => {
    const wrapper = mount()
    const removeFn = vi.fn().mockResolvedValue({})
    await wrapper.vm.handleRemoveTaskType({ id: 5 }, removeFn)
    expect(removeFn).toHaveBeenCalledWith({ id: 5 })
  })

  it('handleBulkUpdate calls updateTaskTypes with only updated items', async () => {
    const wrapper = mount()
    const replaceAllItems = vi.fn()
    const items = [{ id: 1 }, { id: 2 }]
    const event = {
      items: [{ id: 1 }, { id: 2 }],
      updatedItems: [{ id: 1 }],
      oldData: items,
    }
    await wrapper.vm.handleBulkUpdate(event, replaceAllItems, items)
    expect(mockUpdateTaskTypes).toHaveBeenCalledWith([{ id: 1, order: 1 }])
  })

  it('handleBulkUpdate reverts on error', async () => {
    mockUpdateTaskTypes.mockRejectedValueOnce(new Error('fail'))
    const wrapper = mount()
    const replaceAllItems = vi.fn()
    const items = [{ id: 1 }]
    const event = {
      items: [{ id: 1 }],
      updatedItems: [{ id: 1 }],
      oldData: items,
    }
    await wrapper.vm.handleBulkUpdate(event, replaceAllItems, items)
    await new Promise((r) => setTimeout(r, 0))
    expect(replaceAllItems).toHaveBeenLastCalledWith(items)
  })
})
