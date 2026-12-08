import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { emitModel } from '@tests/helpers/emit-model'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const ctl = vi.hoisted(() => ({ fields: [] }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ taskFields: () => ctl.fields }),
}))

const { FormConsumerStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    FormConsumerStub: defineComponent({
      name: 'FormConsumer',
      props: ['modelValue', 'formFields', 'avoidDefaultValue', 'withSubmit'],
      emits: ['update:modelValue'],
      setup: () => () => h('div', { class: 'form-consumer' }),
    }),
  }
})
vi.mock('@/components/form-consumer.vue', () => ({ __esModule: true, default: FormConsumerStub }))

import CreateTaskActionInput from '../create-task-action-input.vue'

const FormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['id', 'rules'],
  emits: ['update:modelValue'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', slots.default?.()),
})

let wrappers = []
const mountIt = (modelValue = {}) => {
  const wrapper = mount(CreateTaskActionInput, {
    props: { modelValue },
    global: { stubs: { FlotoFormItem: FormItem } },
  })
  wrappers.push(wrapper)
  return wrapper
}
const last = (w) => w.emitted('update:modelValue').at(-1)[0]

beforeEach(() => {
  ctl.fields = []
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('CreateTaskActionInput field updates', () => {
  // [component, options for emitModel, value, payload key]
  const cases = [
    ['FlotoRichEditor', {}, '<p>x</p>', 'taskDescription'],
    ['FlotoTechnicianGroupPicker', {}, 4, 'groupId'],
    ['FlotoTaskTypePicker', {}, 2, 'taskTypeId'],
    ['FlotoStatusPicker', {}, 3, 'statusId'],
    ['FlotoPriorityPicker', {}, 5, 'priorityId'],
    ['FlotoEstimatedTimePicker', { index: 0 }, 90, 'estimatedTime'],
    [
      'FlotoEstimatedTimePicker',
      { index: 0, event: 'update:timeUnit' },
      'minutes',
      'estimatedTimeUnit',
    ],
    ['FlotoEstimatedTimePicker', { index: 1 }, 2, 'notifyBeforeHours'],
    [
      'FlotoEstimatedTimePicker',
      { index: 1, event: 'update:timeUnit' },
      'days',
      'notifyBeforeHoursTimeUnit',
    ],
    ['FlotoTechnicianPicker', {}, 8, 'technicianId'],
    ['MCheckbox', { event: 'update:checked' }, true, 'associateParentEntity'],
    ['FlotoFormItem', { index: 0 }, 'My task', 'subject'],
  ]

  it.each(cases)(
    '%s %j updates %s and keeps the rest of the model',
    async (name, opts, value, key) => {
      const wrapper = mountIt({ subject: 'S', statusId: 1 })
      await emitModel(wrapper, name, value, opts)
      expect(last(wrapper)).toMatchObject({ statusId: 1, [key]: value })
      if (key !== 'subject') expect(last(wrapper).subject).toBe('S')
    }
  )

  it('works when no model is supplied yet', async () => {
    const wrapper = mount(CreateTaskActionInput, { global: { stubs: { FlotoFormItem: FormItem } } })
    wrappers.push(wrapper)
    await emitModel(wrapper, 'FlotoPriorityPicker', 2)
    expect(last(wrapper)).toEqual({ priorityId: 2 })
  })

  it('defaults both time units to hours and honours stored ones', () => {
    const plain = mountIt({})
    const units = plain.findAllComponents({ name: 'FlotoEstimatedTimePicker' })
    expect(units.map((u) => u.attributes('time-unit'))).toEqual(['hours', 'hours'])
    const stored = mountIt({ estimatedTimeUnit: 'minutes', notifyBeforeHoursTimeUnit: 'days' })
    expect(
      stored
        .findAllComponents({ name: 'FlotoEstimatedTimePicker' })
        .map((u) => u.attributes('time-unit'))
    ).toEqual(['minutes', 'days'])
  })

  it('passes the chosen group to the assignee picker', () => {
    const wrapper = mountIt({ groupId: 9 })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).attributes('group-id')).toBe(
      '9'
    )
  })
})

describe('CreateTaskActionInput assignee rules', () => {
  const rules = (w) =>
    w
      .findAllComponents(FormItem)
      .find((c) => c.props('id') === 'assigned-to-picker')
      .props('rules')

  it('requires an assignee by default', () => {
    expect(rules(mountIt({}))).toEqual({ required: true, nonzero: true })
  })

  it('does not require one when the task inherits the parent entity', () => {
    expect(rules(mountIt({ associateParentEntity: true }))).toEqual({
      required: false,
      nonzero: false,
    })
  })

  it('notify-before validation follows the selected unit', () => {
    const rulesFor = (m) =>
      mountIt(m)
        .findAllComponents(FormItem)
        .find((c) => c.props('id') === 'notify-before-hours-picker')
        .props('rules')
    expect(rulesFor({ notifyBeforeHoursTimeUnit: 'hours' })).not.toEqual(
      rulesFor({ notifyBeforeHoursTimeUnit: 'days' })
    )
  })
})

describe('CreateTaskActionInput custom fields', () => {
  it('omits the custom-field form when the task has none', () => {
    expect(mountIt({}).findComponent(FormConsumerStub).exists()).toBe(false)
  })

  it('renders task custom fields and stores their values', async () => {
    ctl.fields = [{ id: 1, name: 'cf' }]
    const wrapper = mountIt({ subject: 'S' })
    const consumer = wrapper.findComponent(FormConsumerStub)
    expect(consumer.props('formFields')).toEqual(ctl.fields)
    expect(consumer.props('withSubmit')).toBe(false)
    await emitModel(wrapper, FormConsumerStub, { cf: 'v' })
    expect(last(wrapper)).toMatchObject({ subject: 'S', fieldValueDetails: { cf: 'v' } })
  })

  it('passes stored custom-field values back to the form', () => {
    ctl.fields = [{ id: 1 }]
    const wrapper = mountIt({ fieldValueDetails: { cf: 'v' } })
    expect(wrapper.findComponent(FormConsumerStub).props('modelValue')).toEqual({ cf: 'v' })
  })
})
