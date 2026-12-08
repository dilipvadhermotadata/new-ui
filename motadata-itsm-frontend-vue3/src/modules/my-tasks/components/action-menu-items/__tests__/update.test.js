import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockBulkUpdateTasksApi = vi.fn().mockResolvedValue({ failed: [] })

vi.mock('../../../my-tasks-api', () => ({
  bulkUpdateTasksApi: (...args) => mockBulkUpdateTasksApi(...args),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => (n !== undefined ? `${k}:${n}` : k) }),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

import Update from '../update.vue'

const mountComp = (props = {}) =>
  shallowMount(Update, {
    props: {
      moduleName: 'task',
      selectedIds: [1, 2],
      ...props,
    },
  })

describe('Update (BulkUpdateTasks) action menu item', () => {
  beforeEach(() => {
    mockBulkUpdateTasksApi.mockClear()
    mockBulkUpdateTasksApi.mockResolvedValue({ failed: [] })
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is BulkUpdateTasks', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('BulkUpdateTasks')
  })

  it('showForm starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.showForm).toBe(false)
  })

  it('processing starts as false', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('formData starts as empty object', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.formData).toEqual({})
  })

  it('triggerAction emits trigger and opens form after 400ms', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(wrapper.vm.$.setupState.showForm).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.showForm).toBe(true)
    vi.useRealTimers()
  })

  it('toggleField adds field to formData', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(5, 'statusId')
    expect(wrapper.vm.$.setupState.formData.statusId).toBe(5)
  })

  it('toggleField removes field from formData when value is falsy', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(5, 'statusId')
    wrapper.vm.$.setupState.toggleField(null, 'statusId')
    expect(wrapper.vm.$.setupState.formData).not.toHaveProperty('statusId')
  })

  it('toggleField keeps boolean false in formData', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(false, 'someFlag')
    expect(wrapper.vm.$.setupState.formData.someFlag).toBe(false)
  })

  it('toggleField keeps 0 in formData', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(0, 'count')
    expect(wrapper.vm.$.setupState.formData.count).toBe(0)
  })

  it('handleFormSubmit calls bulkUpdateTasksApi with selectedIds and formData', async () => {
    const wrapper = mountComp({ selectedIds: [3, 4] })
    wrapper.vm.$.setupState.toggleField(10, 'priorityId')
    wrapper.vm.$.setupState.handleFormSubmit()
    expect(mockBulkUpdateTasksApi).toHaveBeenCalledWith(
      [3, 4],
      expect.objectContaining({ priorityId: 10 })
    )
  })

  it('emits done after successful submit', async () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes form after successful submit', async () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.showForm = true
    wrapper.vm.$.setupState.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.vm.$.setupState.showForm).toBe(false)
  })

  it('emits bulk-update-error when response has failed', async () => {
    mockBulkUpdateTasksApi.mockResolvedValueOnce({ failed: [{ id: 1, message: 'denied' }] })
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([{ id: 1, message: 'denied' }])
  })

  it('emits bulk-update-error with an empty array when failed is empty, to clear any stale error banner', async () => {
    mockBulkUpdateTasksApi.mockResolvedValueOnce({ failed: [] })
    const wrapper = mountComp()
    wrapper.vm.$.setupState.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 10))
    expect(wrapper.emitted('bulk-update-error')).toEqual([[[]]])
  })

  it('exposes open() method to open form programmatically', () => {
    const wrapper = mountComp()
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.showForm).toBe(true)
  })

  it('does not resubmit values from a previous bulk edit after reopening via open()', async () => {
    const wrapper = mountComp({ selectedIds: [1, 2] })
    wrapper.vm.open()
    wrapper.vm.$.setupState.toggleField(7, 'groupId')
    wrapper.vm.$.setupState.toggleField(3, 'priorityId')
    wrapper.vm.$.setupState.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 10))

    await wrapper.setProps({ selectedIds: [8, 9] })
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.formData).toEqual({})
    expect(wrapper.vm.$.setupState.processing).toBe(false)

    wrapper.vm.$.setupState.toggleField(4, 'statusId')
    wrapper.vm.$.setupState.handleFormSubmit()
    expect(mockBulkUpdateTasksApi).toHaveBeenLastCalledWith([8, 9], { statusId: 4 })
  })

  it('clears values left after a cancelled edit when reopened', () => {
    const wrapper = mountComp()
    wrapper.vm.open()
    wrapper.vm.$.setupState.toggleField(7, 'groupId')
    wrapper.vm.$.setupState.showForm = false
    wrapper.vm.open()
    expect(wrapper.vm.$.setupState.formData).toEqual({})
  })

  it('triggerAction also opens with a clean form', () => {
    vi.useFakeTimers()
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(3, 'priorityId')
    wrapper.vm.$.setupState.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.$.setupState.formData).toEqual({})
    vi.useRealTimers()
  })

  it('adds notifyBeforeHoursTimeUnit default when notifyBeforeHours set without unit', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(2, 'notifyBeforeHours')
    wrapper.vm.$.setupState.handleFormSubmit()
    expect(mockBulkUpdateTasksApi).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ notifyBeforeHours: 2, notifyBeforeHoursTimeUnit: 'hours' })
    )
  })

  it('does not override notifyBeforeHoursTimeUnit when already set', () => {
    const wrapper = mountComp()
    wrapper.vm.$.setupState.toggleField(2, 'notifyBeforeHours')
    wrapper.vm.$.setupState.toggleField('days', 'notifyBeforeHoursTimeUnit')
    wrapper.vm.$.setupState.handleFormSubmit()
    expect(mockBulkUpdateTasksApi).toHaveBeenCalledWith(
      expect.any(Array),
      expect.objectContaining({ notifyBeforeHoursTimeUnit: 'days' })
    )
  })
})
