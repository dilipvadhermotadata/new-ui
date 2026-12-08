import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}_${JSON.stringify(p)}` : k), tc: (k) => k }),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task', SERVICE_CATALOG: 'service_catalog' },
}))

const { taskFields } = vi.hoisted(() => ({ taskFields: vi.fn(() => []) }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({ taskFields })),
}))

vi.mock('@/components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({ min_value: 0, max_value: 24 })),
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

import AddTaskActionInput from '../add-task-action-input.vue'

describe('AddTaskActionInput', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const defaultProps = {
    modelValue: {},
    fieldActionTypeMap: {},
    fieldDetailsMap: {},
    moduleName: 'request',
  }

  it('renders without errors', () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('reads subject from modelValue', () => {
    const wrapper = mount(AddTaskActionInput, {
      props: { ...defaultProps, modelValue: { subject: 'Task title' } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.subject).toBe('Task title')
  })

  it('emits update:modelValue with subject when set', async () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.subject = 'New subject'
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ subject: 'New subject' })
  })

  it('reads statusId from modelValue', () => {
    const wrapper = mount(AddTaskActionInput, {
      props: { ...defaultProps, modelValue: { statusId: 2 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusId).toBe(2)
  })

  it('reads priorityId from modelValue', () => {
    const wrapper = mount(AddTaskActionInput, {
      props: { ...defaultProps, modelValue: { priorityId: 1 } },
    })
    const state = wrapper.vm.$.setupState
    expect(state.priorityId).toBe(1)
  })

  it('reads estimatedTimeUnit and defaults to hours', () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.estimatedTimeUnit).toBe('hours')
  })

  it('reads notifyBeforeHoursTimeUnit and defaults to hours', () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.notifyBeforeHoursTimeUnit).toBe('hours')
  })

  it('taskDependencyStageOptions generates 15 stages', () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.taskDependencyStageOptions).toHaveLength(15)
    expect(state.taskDependencyStageOptions[0].key).toBe(1)
    expect(state.taskDependencyStageOptions[14].key).toBe(15)
  })

  it('does not show task_stage when moduleName is not service_catalog', () => {
    const wrapper = mount(AddTaskActionInput, { props: defaultProps })
    expect(wrapper.find('.flex-no-grow .mock-guid-stage').exists()).toBe(false)
  })

  it('watch groupSetActionType clears groupId when type changes', async () => {
    const wrapper = mount(AddTaskActionInput, {
      props: {
        ...defaultProps,
        fieldActionTypeMap: { groupId: [{ key: 'to' }, { key: 'from' }] },
        modelValue: { groupSetActionType: 'to', groupId: 10 },
      },
    })
    // Update the prop to trigger the watch (computed reads from props)
    await wrapper.setProps({
      modelValue: { groupSetActionType: 'from', groupId: 10 },
    })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.groupId).toBeUndefined()
  })

  it('watch technicianSetActionType clears technicianId when type changes', async () => {
    const wrapper = mount(AddTaskActionInput, {
      props: {
        ...defaultProps,
        fieldActionTypeMap: { technicianId: [{ key: 'to' }, { key: 'from' }] },
        modelValue: { technicianSetActionType: 'to', technicianId: 5 },
      },
    })
    // Update the prop to trigger the watch (computed reads from props)
    await wrapper.setProps({
      modelValue: { technicianSetActionType: 'from', technicianId: 5 },
    })
    await wrapper.vm.$nextTick()
    const emitted = wrapper.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const lastEmit = emitted[emitted.length - 1][0]
    expect(lastEmit.technicianId).toBeUndefined()
  })

  describe('v-model wiring', () => {
    const actionTypes = {
      groupId: [{ key: 'to' }, { key: 'from' }],
      technicianId: [{ key: 'to' }, { key: 'from' }],
    }
    const lastPayload = (wrapper) => wrapper.emitted('update:modelValue').at(-1)[0]
    const build = (modelValue = {}, extra = {}) =>
      mount(AddTaskActionInput, {
        props: { ...defaultProps, fieldActionTypeMap: actionTypes, modelValue, ...extra },
      })

    // [component, index among same-named, model key, value]; 'to' mode renders the pickers
    it.each([
      ['FlotoFormItem', 0, 'subject', 'Fix it'],
      ['FlotoTechnicianGroupPicker', 0, 'groupId', 7],
      ['FlotoTaskTypePicker', 0, 'taskTypeId', 3],
      ['FlotoTechnicianPicker', 0, 'technicianId', 9],
      ['FlotoStatusPicker', 0, 'statusId', 4],
      ['FlotoPriorityPicker', 0, 'priorityId', 2],
      ['FlotoRichEditor', 0, 'taskDescription', '<p>d</p>'],
      ['FlotoAttachment', 0, 'fileAttachements', [{ id: 1 }]],
    ])('%s updates %s in the emitted model', async (component, index, key, value) => {
      const wrapper = build(
        { groupSetActionType: 'to', technicianSetActionType: 'to', keep: 'me' },
        {}
      )
      await emitModel(wrapper, component, value, { index })
      expect(lastPayload(wrapper)).toMatchObject({ [key]: value, keep: 'me' })
    })

    it('start and end date pickers update their own fields', async () => {
      const wrapper = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      await emitModel(wrapper, 'FlotoDatePicker', 111, { index: 0 })
      expect(lastPayload(wrapper)).toMatchObject({ startTime: 111 })
      await emitModel(wrapper, 'FlotoDatePicker', 222, { index: 1 })
      expect(lastPayload(wrapper)).toMatchObject({ endTime: 222 })
    })

    it('estimated time and notify-before pickers emit value and unit', async () => {
      const wrapper = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      await emitModel(wrapper, 'FlotoEstimatedTimePicker', 30, { index: 0 })
      expect(lastPayload(wrapper)).toMatchObject({ estimatedTime: 30 })
      await emitModel(wrapper, 'FlotoEstimatedTimePicker', 'minutes', {
        index: 0,
        event: 'update:timeUnit',
      })
      expect(lastPayload(wrapper)).toMatchObject({ estimatedTimeUnit: 'minutes' })
      await emitModel(wrapper, 'FlotoEstimatedTimePicker', 5, { index: 1 })
      expect(lastPayload(wrapper)).toMatchObject({ notifyBeforeHours: 5 })
      await emitModel(wrapper, 'FlotoEstimatedTimePicker', 'days', {
        index: 1,
        event: 'update:timeUnit',
      })
      expect(lastPayload(wrapper)).toMatchObject({ notifyBeforeHoursTimeUnit: 'days' })
    })

    it('form items bound to status, priority, estimated time and notify-before mirror their value', async () => {
      const wrapper = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const byId = (id) => items.find((i) => i.attributes('id') === id)
      byId('status-picker').vm.$emit('update:modelValue', 8)
      byId('priority-picker').vm.$emit('update:modelValue', 6)
      byId('estimated-time-picker').vm.$emit('update:modelValue', 15)
      byId('notify-before-picker').vm.$emit('update:modelValue', 2)
      await wrapper.vm.$nextTick()
      const keys = wrapper
        .emitted('update:modelValue')
        .map((e) =>
          Object.keys(e[0]).find((k) =>
            ['statusId', 'priorityId', 'estimatedTime', 'notifyBeforeHours'].includes(k)
          )
        )
      expect(keys).toEqual(['statusId', 'priorityId', 'estimatedTime', 'notifyBeforeHours'])
    })

    it('"from" mode swaps the entity pickers for option dropdowns', () => {
      const from = build({ groupSetActionType: 'from', technicianSetActionType: 'from' })
      expect(from.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(4)
      expect(from.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(false)
      expect(from.findComponent({ name: 'FlotoTechnicianPicker' }).exists()).toBe(false)
      const set = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      expect(set.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(2)
      expect(set.findComponent({ name: 'FlotoTechnicianGroupPicker' }).exists()).toBe(true)
    })

    it.each([
      ['groupSetActionType', 'from'],
      ['technicianSetActionType', 'from'],
    ])('changing %s emits the new type', async (typeKey, value) => {
      const wrapper = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      await emitModel(wrapper, 'FlotoDropdownPicker', value, {
        index: typeKey === 'groupSetActionType' ? 0 : 1,
      })
      expect(lastPayload(wrapper)).toMatchObject({ [typeKey]: value })
    })

    it('in "from" mode the dropdown picker value is written to groupId and technicianId', async () => {
      const wrapper = build({ groupSetActionType: 'from', technicianSetActionType: 'from' })
      await emitModel(wrapper, 'FlotoDropdownPicker', 5, { index: 1 })
      expect(lastPayload(wrapper)).toMatchObject({ groupId: 5 })
      await emitModel(wrapper, 'FlotoDropdownPicker', 6, { index: 3 })
      expect(lastPayload(wrapper)).toMatchObject({ technicianId: 6 })
    })

    it('service catalog adds a stage picker with 15 stages that writes taskDependencyStage', async () => {
      const wrapper = build(
        { groupSetActionType: 'to', technicianSetActionType: 'to' },
        { moduleName: 'service_catalog' }
      )
      const pickers = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })
      await emitModel(wrapper, 'FlotoDropdownPicker', 4, { index: pickers.length - 1 })
      expect(lastPayload(wrapper)).toMatchObject({ taskDependencyStage: 4 })
    })

    it('falls back to the first action type and works with no modelValue', async () => {
      const wrapper = build(undefined)
      await emitModel(wrapper, 'FlotoRichEditor', 'hi')
      expect(lastPayload(wrapper)).toEqual({ taskDescription: 'hi' })
      expect(wrapper.vm.$.setupState.groupSetActionType).toBe('to')
    })

    it.each([
      ['FlotoTaskTypePicker', 0, 'taskTypeId'],
      ['FlotoStatusPicker', 0, 'statusId'],
      ['FlotoPriorityPicker', 0, 'priorityId'],
      ['FlotoAttachment', 0, 'fileAttachements'],
      ['FlotoDatePicker', 0, 'startTime'],
      ['FlotoDatePicker', 1, 'endTime'],
      ['FlotoEstimatedTimePicker', 0, 'estimatedTime'],
      ['FlotoEstimatedTimePicker', 1, 'notifyBeforeHours'],
      ['FlotoTechnicianPicker', 0, 'technicianId'],
      ['FlotoTechnicianGroupPicker', 0, 'groupId'],
    ])('%s #%i writes %s even when no model exists yet', async (component, index, key) => {
      const wrapper = mount(AddTaskActionInput, {
        props: {
          moduleName: 'request',
          fieldActionTypeMap: { groupId: [{ key: 'to' }], technicianId: [{ key: 'to' }] },
        },
      })
      await emitModel(wrapper, component, 'v', { index })
      expect(lastPayload(wrapper)).toEqual({ [key]: 'v' })
    })

    it.each([
      ['estimatedTimeUnit', 'update:timeUnit', 0],
      ['notifyBeforeHoursTimeUnit', 'update:timeUnit', 1],
    ])('%s writes without a model', async (key, event, index) => {
      const wrapper = mount(AddTaskActionInput, { props: { moduleName: 'request' } })
      await emitModel(wrapper, 'FlotoEstimatedTimePicker', 'days', { index, event })
      expect(lastPayload(wrapper)).toEqual({ [key]: 'days' })
    })

    it('renders FormConsumer for custom task fields and writes fieldValueDetails', async () => {
      taskFields.mockReturnValueOnce([{ id: 1 }])
      const wrapper = build({ groupSetActionType: 'to', technicianSetActionType: 'to' })
      await emitModel(wrapper, 'FormConsumer', { a: 1 })
      expect(lastPayload(wrapper)).toMatchObject({ fieldValueDetails: { a: 1 } })
      expect(build().findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
    })
  })
})
