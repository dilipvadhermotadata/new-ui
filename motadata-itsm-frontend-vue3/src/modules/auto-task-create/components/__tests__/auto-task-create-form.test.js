import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const initTaskModule = vi.fn().mockResolvedValue(undefined)

const formComputedRefs = {
  taskLoading: ref(false),
  taskFields: vi.fn(() => [
    {
      inputType: 'subject',
      required: true,
      fields: [{ name: 'subject', required: true }],
    },
    {
      inputType: 'description',
      required: false,
      fields: [{ name: 'description', required: true }],
    },
  ]),
}

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => formComputedRefs,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, route) => ({ name: route ? `admin.${mod}.${route}` : `admin.${mod}` }),
  }),
}))

vi.mock('@/utils/id', () => ({
  generateId: () => 'guid-1',
}))

vi.mock('@/components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn((unit) => ({ rule: `for-${unit}` })),
}))

vi.mock('@/modules/my-tasks/composables/useInitTaskModule', () => ({
  useInitTaskModule: () => initTaskModule,
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'moduleName', 'formFields', 'avoidDefaultValue', 'withSubmit'],
    emits: ['update:modelValue'],
    template: '<div class="stub-FormConsumer" />',
  },
}))

vi.mock('../schedule-form.vue', () => ({
  default: {
    name: 'ScheduleForm',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-ScheduleForm"><slot name="additional-form-item" /></div>',
  },
}))

import Form from '../auto-task-create-form.vue'

const mountForm = (props = {}) =>
  shallowMount(Form, {
    props: {
      moduleName: 'task',
      processing: false,
      avoidDefaultValue: false,
      defaultValue: {},
      ...props,
    },
  })

describe('components/auto-task-create-form.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    formComputedRefs.taskLoading.value = false
    formComputedRefs.taskFields.mockClear()
  })

  it('renders the FlotoForm wrapper when not loading', () => {
    const wrapper = mountForm()
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
  })

  it('does not render anything while taskLoading is true', () => {
    formComputedRefs.taskLoading.value = true
    const wrapper = mountForm()
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(false)
  })

  it('seeds formData with defaultValue + monthly schedule fallback + hours unit fallback', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    expect(ss.formData.flotoSchedule.monthlyScheduleType).toBe('date')
    expect(ss.formData.notifyBeforeHoursTimeUnitForSchedule).toBe('hours')
  })

  it('preserves provided notifyBeforeHoursTimeUnitForSchedule', () => {
    const wrapper = mountForm({
      defaultValue: { notifyBeforeHoursTimeUnitForSchedule: 'minutes' },
    })
    expect(wrapper.vm.$.setupState.formData.notifyBeforeHoursTimeUnitForSchedule).toBe('minutes')
  })

  it('initialises the task module on mount with the moduleName prop', async () => {
    mountForm({ moduleName: 'task' })
    await flushPromises()
    expect(initTaskModule).toHaveBeenCalledWith('task', false)
  })

  it('emits submit with current formData when handleSubmit fires', async () => {
    const wrapper = mountForm({ defaultValue: { name: 'Hello' } })
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'Hello' })
  })

  it('handleChange merges patch into formData', () => {
    const wrapper = mountForm({ defaultValue: { name: 'A', extra: 1 } })
    const ss = wrapper.vm.$.setupState
    ss.handleChange({ subject: 'New Subject' })
    expect(ss.formData.name).toBe('A')
    expect(ss.formData.extra).toBe(1)
    expect(ss.formData.subject).toBe('New Subject')
  })

  it('customFields strips estimated_time/attachment/etc and forces non-subject sections to required:false', () => {
    mountForm()
    expect(formComputedRefs.taskFields).toHaveBeenCalledWith({
      exclude: ['attachment', 'estimated_time', 'task_completion', 'task_duration'],
      excludeEmptySection: false,
    })
  })

  it('throws when the form store has no fields function for the moduleName', () => {
    const original = formComputedRefs.taskFields
    formComputedRefs.taskFields = undefined
    expect(() => mountForm({ moduleName: 'task' })).toThrow(/Fields Not found for module task/)
    formComputedRefs.taskFields = original
  })

  it('notifyBeforeHoursValidations rebuilds when time unit changes', async () => {
    const wrapper = mountForm({
      defaultValue: { notifyBeforeHoursTimeUnitForSchedule: 'minutes' },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.notifyBeforeHoursValidations).toEqual({ rule: 'for-minutes' })
    ss.formData.notifyBeforeHoursTimeUnitForSchedule = 'hours'
    await wrapper.vm.$nextTick()
    expect(ss.notifyBeforeHoursValidations).toEqual({ rule: 'for-hours' })
  })

  describe('full template', () => {
    const submitSpy = vi.fn()
    const stubs = {
      FlotoFixedView: { template: '<div><slot /></div>' },
      FlotoScrollView: { template: '<div><slot /></div>' },
      FlotoPageHeader: {
        name: 'FlotoPageHeader',
        props: ['title', 'backLink'],
        template: '<div class="hdr">{{ title }}<slot name="after-title" /></div>',
      },
      FlotoForm: {
        name: 'FlotoForm',
        emits: ['submit'],
        setup(_, { expose }) {
          expose({ submit: submitSpy })
        },
        template: '<form><slot /><slot name="submit" /></form>',
      },
      FlotoFormItem: {
        name: 'FlotoFormItem',
        props: ['modelValue', 'rules', 'validationLabel'],
        emits: ['update:modelValue'],
        template: '<div class="item"><slot /></div>',
      },
      FlotoEstimatedTimePicker: {
        name: 'FlotoEstimatedTimePicker',
        props: ['modelValue', 'timeUnit'],
        emits: ['update:modelValue', 'update:timeUnit'],
        template: '<div />',
      },
      FlotoLink: { name: 'FlotoLink', template: '<a><slot /></a>' },
      MButton: {
        name: 'MButton',
        props: ['loading'],
        emits: ['click'],
        template: '<button @click="$emit(\'click\')"><slot /></button>',
      },
    }
    const mountFull = async (props = {}) => {
      const wrapper = mount(Form, {
        props: {
          moduleName: 'task',
          processing: false,
          avoidDefaultValue: true,
          defaultValue: {},
          ...props,
        },
        global: { stubs },
      })
      await flushPromises()
      return wrapper
    }

    it('shows create wording for a new schedule and edit wording for an existing one', async () => {
      const create = await mountFull()
      expect(create.find('.hdr').text()).toContain('value_task_schedule')
      expect(create.find('#create-update-btn, button').text()).toBe('create')
      const edit = await mountFull({ defaultValue: { id: 4 } })
      expect(edit.find('button').text()).toBe('update')
    })

    it('header button submits the form through its ref', async () => {
      const wrapper = await mountFull()
      await wrapper.find('button').trigger('click')
      expect(submitSpy).toHaveBeenCalledTimes(1)
    })

    it('form submit emits the form data', async () => {
      const wrapper = await mountFull({ defaultValue: { name: 'Nightly' } })
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'Nightly' })
    })

    it('binds the name, schedule and notify-before inputs to form data', async () => {
      const wrapper = await mountFull()
      const ss = wrapper.vm.$.setupState
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      items[0].vm.$emit('update:modelValue', 'My schedule')
      wrapper
        .findComponent({ name: 'ScheduleForm' })
        .vm.$emit('update:modelValue', { monthlyScheduleType: 'day' })
      items[1].vm.$emit('update:modelValue', 3)
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      picker.vm.$emit('update:modelValue', 5)
      picker.vm.$emit('update:timeUnit', 'minutes')
      await wrapper.vm.$nextTick()
      expect(ss.formData.name).toBe('My schedule')
      expect(ss.formData.flotoSchedule).toEqual({ monthlyScheduleType: 'day' })
      expect(ss.formData.notifyBeforeForSchedule).toBe(5)
      expect(ss.formData.notifyBeforeHoursTimeUnitForSchedule).toBe('minutes')
      expect(items[1].props('rules')).toEqual({ rule: 'for-minutes' })
    })

    it('renders the form consumer with the filtered custom fields and merges its updates', async () => {
      const wrapper = await mountFull({ defaultValue: { name: 'Keep' } })
      const consumer = wrapper.findComponent({ name: 'FormConsumer' })
      expect(consumer.props('moduleName')).toBe('task')
      expect(consumer.props('avoidDefaultValue')).toBe(true)
      expect(consumer.props('withSubmit')).toBe(false)
      expect(consumer.props('formFields').map((f) => f.required)).toEqual([true, false])
      expect(consumer.props('formFields')[1].fields[0].required).toBe(false)
      consumer.vm.$emit('update:modelValue', { subject: 'S' })
      expect(wrapper.vm.$.setupState.formData).toMatchObject({ name: 'Keep', subject: 'S' })
    })

    it('omits the form consumer when there are no custom fields', async () => {
      const original = formComputedRefs.taskFields
      formComputedRefs.taskFields = vi.fn(() => [])
      const wrapper = await mountFull()
      expect(wrapper.findComponent({ name: 'FormConsumer' }).exists()).toBe(false)
      formComputedRefs.taskFields = original
    })
  })
})
