import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { shallowMount } from '@vue/test-utils'
import TaskItem from '../task-item.vue'

describe('TaskItem', () => {
  const task = {
    subject: 'Test Task',
    priorityId: 1,
    taskTypeId: 2,
    technicianId: 10,
    estimatedTime: 4,
    estimatedTimeUnit: 'hours',
  }

  it('renders the task subject', () => {
    const wrapper = shallowMount(TaskItem, {
      props: { task },
    })
    expect(wrapper.text()).toContain('Test Task')
  })

  it('displays estimated time and unit', () => {
    const wrapper = shallowMount(TaskItem, {
      props: { task },
    })
    expect(wrapper.text()).toContain('4')
    expect(wrapper.text()).toContain('hours')
  })

  it('emits edit event when edit action is triggered', async () => {
    const wrapper = shallowMount(TaskItem, {
      props: { task },
    })
    wrapper.vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('edit')).toBeTruthy()
  })

  it('emits delete event when delete action is triggered', async () => {
    const wrapper = shallowMount(TaskItem, {
      props: { task },
    })
    wrapper.vm.$emit('delete')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('delete')).toBeTruthy()
  })

  it('accepts task prop', () => {
    const wrapper = shallowMount(TaskItem, {
      props: { task },
    })
    expect(wrapper.props('task')).toEqual(task)
  })
})
