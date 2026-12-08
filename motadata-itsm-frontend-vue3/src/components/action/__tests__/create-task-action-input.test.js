import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    taskFields: vi.fn(() => []),
  })),
}))

vi.mock('@/components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn((unit) => ({
    min_value: 0,
    max_value: unit === 'days' ? 365 : 24,
  })),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'formFields', 'avoidDefaultValue', 'withSubmit'],
    emits: ['update:modelValue'],
    template: '<div class="form-consumer" />',
  },
}))

vi.mock('@/editor/rich-editor.vue', () => ({
  default: {
    name: 'FlotoRichEditor',
    props: ['modelValue', 'placeholder', 'affixToolbar', 'maxHeight'],
    emits: ['update:modelValue'],
    template: '<div class="rich-editor" />',
  },
}))

import CreateTaskActionInput from '../create-task-action-input.vue'

describe('CreateTaskActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = { modelValue: {} }

  it('renders without errors', () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads subject from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { subject: 'Fix bug' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.subject).toBe('Fix bug')
  })

  it('emits update:modelValue with subject when set', async () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.subject = 'New task'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ subject: 'New task' })
  })

  it('reads technicianId from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { technicianId: 7 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.technicianId).toBe(7)
  })

  it('emits update:modelValue with technicianId when set', async () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.technicianId = 8
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ technicianId: 8 })
  })

  it('reads statusId from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { statusId: 3 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusId).toBe(3)
  })

  it('reads priorityId from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { priorityId: 2 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.priorityId).toBe(2)
  })

  it('reads groupId from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { groupId: 11 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.groupId).toBe(11)
  })

  it('reads notifyBeforeHoursTimeUnit and defaults to hours', () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.notifyBeforeHoursTimeUnit).toBe('hours')
  })

  it('reads estimatedTimeUnit and defaults to hours', () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.estimatedTimeUnit).toBe('hours')
  })

  it('reads associateParentEntity from modelValue', () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { associateParentEntity: true } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.associateParentEntity).toBe(true)
  })

  it('emits update:modelValue with associateParentEntity when set', async () => {
    const wrapper = mount(CreateTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.associateParentEntity = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({
      associateParentEntity: true,
    })
  })

  it('does not lose other keys when setting subject', async () => {
    const wrapper = mount(CreateTaskActionInput, {
      props: { modelValue: { subject: '', statusId: 5 } },
    })
    const state = wrapper.vm.$.setupState
    state.subject = 'X'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')[0][0].statusId).toBe(5)
  })

  it('handles undefined modelValue gracefully', () => {
    const wrapper = mount(CreateTaskActionInput, { props: { modelValue: undefined } })
    const state = wrapper.vm.$.setupState
    expect(state.subject).toBeUndefined()
    expect(state.notifyBeforeHoursTimeUnit).toBe('hours')
  })
})
