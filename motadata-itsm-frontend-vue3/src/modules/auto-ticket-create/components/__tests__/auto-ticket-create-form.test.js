import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'

const initFormStores = vi.fn()

const formComputedRefs = {
  requestLoading: ref(false),
  requestFields: vi.fn(() => [
    {
      inputType: 'subject',
      required: true,
      paramName: 'subject',
      fields: [{ name: 'subject', required: true }],
    },
    {
      inputType: 'requester',
      required: true,
      paramName: 'requester',
      fields: [{ name: 'requester', required: true }],
    },
    {
      inputType: 'description',
      required: false,
      paramName: 'description',
      fields: [{ name: 'description', required: true }],
    },
  ]),
}

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => formComputedRefs,
}))

vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => initFormStores,
}))

vi.mock('@/components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn((unit) => ({ rule: `for-${unit}` })),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['modelValue', 'moduleName', 'formFields', 'avoidDefaultValue', 'withSubmit'],
    emits: ['update:modelValue', 'requesterIdSelected', 'change'],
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

import Form from '../auto-ticket-create-form.vue'

const mountForm = (props = {}) =>
  shallowMount(Form, {
    props: {
      moduleName: 'request',
      processing: false,
      avoidDefaultValue: false,
      defaultValue: {},
      ...props,
    },
  })

describe('components/auto-ticket-create-form.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    formComputedRefs.requestLoading.value = false
    formComputedRefs.requestFields.mockClear()
  })

  it('renders the FlotoForm wrapper when not loading', () => {
    const wrapper = mountForm()
    expect(wrapper.find('.stub-FlotoForm').exists()).toBe(true)
  })

  it('exposes currentLoading=true while requestLoading is true', () => {
    formComputedRefs.requestLoading.value = true
    const wrapper = mountForm()
    // FlotoContentLoader is stubbed with renderStubDefaultSlot=true, so the inner
    // FlotoForm always renders. Assert on the actual binding source instead.
    expect(wrapper.vm.$.exposed.currentLoading.value).toBe(true)
  })

  it('seeds formData with defaultValue + monthly schedule fallback + hours unit fallback', () => {
    const wrapper = mountForm()
    const ss = wrapper.vm.$.setupState
    expect(ss.formData.flotoSchedule.monthlyScheduleType).toBe('date')
    expect(ss.formData.notifyBeforeHoursTimeUnit).toBe('hours')
  })

  it('preserves provided notifyBeforeHoursTimeUnit', () => {
    const wrapper = mountForm({
      defaultValue: { notifyBeforeHoursTimeUnit: 'minutes' },
    })
    expect(wrapper.vm.$.setupState.formData.notifyBeforeHoursTimeUnit).toBe('minutes')
  })

  it('merges existing flotoSchedule from defaultValue with monthlyScheduleType fallback', () => {
    const wrapper = mountForm({
      defaultValue: { flotoSchedule: { frequency: 'weekly', recurringHour: 9 } },
    })
    const sched = wrapper.vm.$.setupState.formData.flotoSchedule
    expect(sched.monthlyScheduleType).toBe('date')
    expect(sched.frequency).toBe('weekly')
    expect(sched.recurringHour).toBe(9)
  })

  it('initializes the form stores on mount with the moduleName prop', () => {
    mountForm({ moduleName: 'request' })
    expect(initFormStores).toHaveBeenCalledWith('request')
  })

  it('emits submit with current formData when handleSubmit fires', () => {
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

  it('customFields excludes template/attachment/due_by/start_date/end_date/technicianid/ccemail/api', () => {
    mountForm()
    expect(formComputedRefs.requestFields).toHaveBeenCalledWith({
      exclude: [
        'template',
        'attachment',
        'due_by',
        'start_date',
        'end_date',
        'technicianid',
        'ccemail',
        'api',
      ],
      excludeEmptySection: false,
    })
  })

  it('customFields rewrites requester inputType and paramName to requesterid/requesterId', () => {
    const wrapper = mountForm()
    const fields = wrapper.vm.$.setupState.customFields
    const requesterField = fields.find((f) => f.paramName === 'requesterId')
    expect(requesterField).toBeDefined()
    expect(requesterField.inputType).toBe('requesterid')
  })

  it('customFields keeps required only on requester/subject sections', () => {
    const wrapper = mountForm()
    const fields = wrapper.vm.$.setupState.customFields
    const subj = fields.find((f) => f.inputType === 'subject')
    const desc = fields.find((f) => f.inputType === 'description')
    expect(subj.required).toBe(true)
    expect(desc.required).toBe(false)
  })

  it('customFields nested fields all have required=false', () => {
    const wrapper = mountForm()
    const fields = wrapper.vm.$.setupState.customFields
    fields.forEach((f) => {
      f.fields.forEach((sf) => {
        expect(sf.required).toBe(false)
      })
    })
  })

  it('throws when the form store has no fields function for the moduleName', () => {
    const original = formComputedRefs.requestFields
    formComputedRefs.requestFields = undefined
    expect(() => mountForm({ moduleName: 'request' })).toThrow(/Fields Not found for module request/)
    formComputedRefs.requestFields = original
  })

  it('notifyBeforeHoursValidations rebuilds when time unit changes', async () => {
    const wrapper = mountForm({
      defaultValue: { notifyBeforeHoursTimeUnit: 'minutes' },
    })
    const ss = wrapper.vm.$.setupState
    expect(ss.notifyBeforeHoursValidations).toEqual({ rule: 'for-minutes' })
    ss.formData.notifyBeforeHoursTimeUnit = 'hours'
    await wrapper.vm.$nextTick()
    expect(ss.notifyBeforeHoursValidations).toEqual({ rule: 'for-hours' })
  })

  it('handleRequesterIdSelected merges requester name + id after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountForm({ defaultValue: {} })
    const ss = wrapper.vm.$.setupState
    ss.handleRequesterIdSelected({ id: 99, name: 'Alice' })
    vi.advanceTimersByTime(250)
    await wrapper.vm.$nextTick()
    expect(ss.formData.requester).toBe('Alice')
    expect(ss.formData.requesterId).toBe(99)
    vi.useRealTimers()
  })

  it('exposes submit() that delegates to FlotoForm.submit', () => {
    const wrapper = mountForm()
    const fakeSubmit = vi.fn()
    // Replace formRef with a stub that has a .submit() method
    wrapper.vm.$.setupState.formRef = { submit: fakeSubmit }
    wrapper.vm.$.exposed.submit()
    expect(fakeSubmit).toHaveBeenCalled()
  })
})
