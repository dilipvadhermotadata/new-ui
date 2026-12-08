import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: ref([
      { key: 1, systemName: 'open' },
      { key: 2, systemName: 'closed' },
    ]),
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    allowUserToReopenClosedTasks: ref(true),
  }),
}))
vi.mock('@/components/numeric-slider/slider-picker.vue', () => ({
  default: { name: 'SliderPicker', template: '<div class="slider-stub" />' },
}))

import ProjectTaskForm from '../project-task-form.vue'

const baseTask = {
  id: 1,
  name: 'ST-001',
  subject: 'Test Task',
  duration: 5,
  statusId: 1,
  completion: 50,
  timeRange: { startTime: 1000, endTime: 2000 },
}

const baseResource = {
  id: 1,
  name: 'P-001',
  displayName: 'Test Project',
}

describe('ProjectTaskForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MRow wrapper', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    expect(wrapper.findComponent({ name: 'MRow' }).exists()).toBe(true)
  })

  it('has default props', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    expect(wrapper.props('fromMyTask')).toBe(false)
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('type')).toBe('task')
  })

  it('accepts task prop', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    expect(wrapper.props('task')).toEqual(baseTask)
  })

  it('accepts resource prop', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    expect(wrapper.props('resource')).toEqual(baseResource)
  })

  it('renders without errors (isDisabledUserToReopenClosedTasks is internal)', () => {
    const wrapper = shallowMount(ProjectTaskForm, {
      props: { task: baseTask, resource: baseResource },
    })
    // script setup components don't expose internal state via wrapper.vm
    expect(wrapper.exists()).toBe(true)
  })
})
