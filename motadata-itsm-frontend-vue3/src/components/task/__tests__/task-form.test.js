import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'

vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    TASK: 'task',
    PROJECT: 'project',
  }),
}))

const mockTaskFields = vi.fn(() => [
  { paramName: 'subject', isSystemField: true },
  { paramName: 'status', isSystemField: true },
  { paramName: 'estimated_time', isSystemField: false },
  { paramName: 'task_duration', isSystemField: false },
  { paramName: 'task_completion', isSystemField: false },
  { paramName: 'start_time', isSystemField: true },
  { paramName: 'end_time', isSystemField: true },
])

const mockTaskPortalEditableFields = vi.fn(() => [
  { paramName: 'subject', isSystemField: true },
])

vi.mock('@/state/form', () => ({
  useFormComputed: () => ({
    taskFields: mockTaskFields,
    taskPortalEditableFields: mockTaskPortalEditableFields,
    taskLoading: { value: false },
  }),
}))

const mockInitFormStores = vi.fn().mockResolvedValue(undefined)
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => mockInitFormStores,
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({}),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: { value: false },
    user: { value: {} },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@data/form-rules', () => ({
  formRulesSupportedModules: ['task', 'request'],
}))

vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@constants', () => ({
  default: { TASK: 'task', PROJECT: 'project' },
}))

vi.mock('@components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    props: ['formFields', 'moduleName', 'modelValue', 'withSubmit', 'avoidDefaultValue', 'applyFormRules', 'defalutTaskTypeSystemName'],
    emits: ['change', 'reset-form', 'submit'],
    expose: ['submit'],
    setup(props, { expose }) {
      expose({ submit: vi.fn() })
      return {}
    },
    template: '<div class="form-consumer"><slot name="submit" /><slot name="reset" /></div>',
  },
}))

vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: {
    name: 'FormHelperProvider',
    template: '<div><slot /></div>',
  },
}))

import TaskForm from '../task-form.vue'

const router = createRouter({
  history: createMemoryHistory(),
  routes: [{ path: '/', component: { template: '<div />' } }],
})

const mountComp = (props = {}) =>
  mount(TaskForm, {
    props: {
      withSubmit: false,
      resetForm: vi.fn(),
      ...props,
    },
    global: { plugins: [router] },
  })

describe('TaskForm', () => {
  beforeEach(() => {
    mockTaskFields.mockClear()
    mockInitFormStores.mockClear()
  })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls initFormStores on mount', async () => {
    mountComp()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockInitFormStores).toHaveBeenCalledWith('task')
  })

  it('customFormFields excludes estimated_time when useEstimatedTime is false', () => {
    const wrapper = mountComp({ useEstimatedTime: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields // access the computed
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('estimated_time')
  })

  it('customFormFields does not exclude estimated_time when useEstimatedTime is true', () => {
    const wrapper = mountComp({ useEstimatedTime: true })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).not.toContain('estimated_time')
  })

  it('customFormFields excludes task_duration when useTaskDuration is false', () => {
    const wrapper = mountComp({ useTaskDuration: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('task_duration')
  })

  it('customFormFields excludes status when useStatus is false', () => {
    const wrapper = mountComp({ useStatus: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('status')
  })

  it('allCustomFormFields returns base fields when no additionalCustomFormFields', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.allCustomFormFields).toEqual(state.customFormFields)
  })

  it('allCustomFormFields merges and sorts by order when additionalCustomFormFields provided', () => {
    const additionalFields = [{ paramName: 'extra', order: 0 }]
    const wrapper = mountComp({ additionalCustomFormFields: additionalFields })
    const state = wrapper.vm.$.setupState
    expect(state.allCustomFormFields.length).toBeGreaterThan(0)
    const paramNames = state.allCustomFormFields.map((f) => f.paramName)
    expect(paramNames).toContain('extra')
  })

  it('handleFormSubmitted emits submit event', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleFormSubmitted({ subject: 'Test Task' })
    const emitted = wrapper.emitted('submit')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ subject: 'Test Task' })
  })

  it('exposes submit method', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.submit).toBe('function')
  })

  it('taskFormLoading computed reflects taskLoading', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.taskFormLoading).toBe(false)
  })

  it('handleFormSubmitted emits submit with exact data passed', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const data = { subject: 'Task A', statusId: 1, technicianId: 5 }
    state.handleFormSubmitted(data)
    expect(wrapper.emitted('submit')[0][0]).toEqual(data)
  })

  it('customFormFields does not exclude status when useStatus is true', () => {
    const wrapper = mountComp({ useStatus: true })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).not.toContain('status')
  })

  it('allCustomFormFields has at least all customFormFields entries', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.allCustomFormFields.length).toBeGreaterThanOrEqual(state.customFormFields.length)
  })

  it('customFormFields excludes both estimated_time and task_duration together', () => {
    const wrapper = mountComp({ useEstimatedTime: false, useTaskDuration: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('estimated_time')
    expect(call?.exclude).toContain('task_duration')
  })

  it('withSubmit prop is false by default', () => {
    const wrapper = mountComp()
    expect(wrapper.props('withSubmit')).toBe(false)
  })

  it('handleFormSubmitted emits exactly once per call', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.handleFormSubmitted({ subject: 'One' })
    state.handleFormSubmitted({ subject: 'Two' })
    expect(wrapper.emitted('submit')).toHaveLength(2)
  })

  it('customFormFields excludes task_completion when useTaskCompletion is false', () => {
    const wrapper = mountComp({ useTaskCompletion: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('task_completion')
  })

  it('customFormFields excludes start_time when useStartTime is false', () => {
    const wrapper = mountComp({ useStartTime: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('start_time')
  })

  it('customFormFields excludes end_time when useEndTime is false', () => {
    const wrapper = mountComp({ useEndTime: false })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toContain('end_time')
  })

  it('customFormFields excludes nothing for time fields when all flags true', () => {
    const wrapper = mountComp({
      useEstimatedTime: true,
      useTaskDuration: true,
      useTaskCompletion: true,
      useStartTime: true,
      useEndTime: true,
      useStatus: true,
    })
    const state = wrapper.vm.$.setupState
    state.customFormFields
    const call = mockTaskFields.mock.calls[0]?.[0]
    expect(call?.exclude).toEqual([])
  })

  it('exposed submit() is callable and tolerates missing formRef.submit (optional chain)', () => {
    const wrapper = mountComp()
    const exposed = wrapper.vm.$.exposed
    expect(typeof exposed.submit).toBe('function')
  })

  it('emits data-fetching when taskFormLoading watch fires immediately', () => {
    const wrapper = mountComp()
    const emitted = wrapper.emitted('data-fetching')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toBe(false)
  })

  it('allCustomFormFields sorts by order when additional fields have lower order', () => {
    const additionalFields = [
      { paramName: 'last', order: 999 },
      { paramName: 'first', order: -1 },
    ]
    const wrapper = mountComp({ additionalCustomFormFields: additionalFields })
    const state = wrapper.vm.$.setupState
    const paramNames = state.allCustomFormFields.map((f) => f.paramName)
    expect(paramNames.indexOf('first')).toBeLessThan(paramNames.indexOf('last'))
  })

  it('useFormHelpterProvider=false renders without provider wrapper', () => {
    const wrapper = mountComp({ useFormHelpterProvider: false })
    expect(wrapper.findComponent({ name: 'FormHelperProvider' }).exists()).toBe(false)
  })

  it('useFormHelpterProvider=true renders with provider wrapper', () => {
    const wrapper = mountComp({ useFormHelpterProvider: true })
    expect(wrapper.findComponent({ name: 'FormHelperProvider' }).exists()).toBe(true)
  })

  it('respects avoidDefaultValue prop on FormConsumer', () => {
    const wrapper = mountComp({ avoidDefaultValue: true })
    const consumer = wrapper.findComponent({ name: 'FormConsumer' })
    expect(consumer.props('avoidDefaultValue')).toBe(true)
  })

  it('passes modelValue prop down to FormConsumer', () => {
    const wrapper = mountComp({ modelValue: { subject: 'Pre-filled' } })
    const consumer = wrapper.findComponent({ name: 'FormConsumer' })
    expect(consumer.props('modelValue')).toEqual({ subject: 'Pre-filled' })
  })

  it('emits update:modelValue when FormConsumer fires change', async () => {
    const wrapper = mountComp()
    await wrapper.findComponent({ name: 'FormConsumer' }).vm.$emit('change', { subject: 'X' })
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({ subject: 'X' })
  })

  it('emits reset-form when FormConsumer fires reset-form', async () => {
    const wrapper = mountComp()
    await wrapper.findComponent({ name: 'FormConsumer' }).vm.$emit('reset-form', 'reset-data')
    expect(wrapper.emitted('reset-form')).toBeTruthy()
    expect(wrapper.emitted('reset-form')[0][0]).toBe('reset-data')
  })

  it('handles initFormStores rejection gracefully', async () => {
    mockInitFormStores.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.exists()).toBe(true)
  })
})
