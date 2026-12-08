import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />' },
}))
vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />' },
}))
vi.mock('@/components/schedule/interval-input.vue', () => ({
  default: { name: 'IntervalInput', template: '<div />' },
}))

import PollingSchedule from '../../../../components/discovery-component/schedule/polling-schedule.vue'

const mountIt = (props = {}) =>
  shallowMount(PollingSchedule, {
    props: {
      defaultData: { pollingSchedule: {} },
      updateFn: vi.fn(() => Promise.resolve()),
      ...props,
    },
    global: { plugins: [createPinia()] },
  })

describe('PollingSchedule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('editing starts as false', () => {
    expect(mountIt().vm.editing).toBe(false)
  })

  it('emits current-editing=false on initial mount', () => {
    expect(mountIt().emitted('current-editing')).toEqual([[false]])
  })

  it('alreadyCreated is truthy when pollingSchedule.frequency is set', () => {
    const wrapper = mountIt({ defaultData: { pollingSchedule: { frequency: 'monthly' } } })
    expect(wrapper.vm.alreadyCreated).toBeTruthy()
  })

  it('alreadyCreated is falsy when no frequency', () => {
    expect(mountIt().vm.alreadyCreated).toBeFalsy()
  })

  it('scheduleFrequencyOptions exposes 5 frequencies', () => {
    const keys = mountIt().vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toEqual(['once', 'daily', 'weekly', 'monthly', 'interval'])
  })

  it('scheduleValue getter returns formData.pollingSchedule', () => {
    const wrapper = mountIt({ defaultData: { pollingSchedule: { frequency: 'interval' } } })
    expect(wrapper.vm.scheduleValue).toEqual({ frequency: 'interval' })
  })

  it('cancelEditing resets editing and clones defaultData', () => {
    const wrapper = mountIt({ defaultData: { pollingSchedule: { frequency: 'daily' } } })
    wrapper.vm.editing = true
    wrapper.vm.formData.pollingSchedule = { frequency: 'monthly' }
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.editing).toBe(false)
    expect(wrapper.vm.formData.pollingSchedule).toEqual({ frequency: 'daily' })
  })

  it('handleChange merges into formData', () => {
    const wrapper = mountIt()
    wrapper.vm.handleChange({ frequency: 'weekly' })
    expect(wrapper.vm.formData).toMatchObject({ frequency: 'weekly' })
  })

  it('handleSave emits "submit" with formData', () => {
    const wrapper = mountIt()
    wrapper.vm.formData = { x: 'y' }
    wrapper.vm.handleSave()
    expect(wrapper.emitted('submit')).toEqual([[{ x: 'y' }]])
  })

  it('submit calls formRef.submit', () => {
    const wrapper = mountIt()
    const submitFn = vi.fn()
    wrapper.vm.formRef = { submit: submitFn }
    wrapper.vm.submit()
    expect(submitFn).toHaveBeenCalled()
  })

  it('emits current-editing when editing becomes true', async () => {
    const wrapper = mountIt()
    wrapper.vm.editing = true
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('current-editing')).toEqual([[false], [true]])
  })

  it('updateFn prop is required', () => {
    expect(PollingSchedule.props.updateFn.required).toBe(true)
  })
})

describe('PollingSchedule - rendering and interactions', () => {
  const formSubmit = vi.fn()
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: { submit: formSubmit },
    setup:
      (_, { slots }) =>
      () => [slots.default?.(), slots.submit?.()],
  }
  const build = (defaultData) =>
    mount(PollingSchedule, {
      props: { defaultData, updateFn: vi.fn() },
      global: { plugins: [createPinia()], stubs: { FlotoForm: FormStub } },
    })

  it('shows the create button and enters editing on click', async () => {
    const wrapper = build({ pollingSchedule: {} })
    expect(wrapper.text()).toContain('create_polling_schedule')
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')
    expect(wrapper.vm.editing).toBe(true)
    expect(wrapper.emitted('current-editing').at(-1)).toEqual([true])
    expect(wrapper.text()).not.toContain('create_polling_schedule')
  })

  it('shows the frequency label, --- for empty emails and the edit icon', async () => {
    const wrapper = build({ pollingSchedule: { frequency: 'weekly' } })
    expect(wrapper.text()).toContain('weekly')
    expect(wrapper.text()).toContain('---')
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    expect(icons).toHaveLength(1)
    await icons[0].trigger('click')
    expect(wrapper.vm.editing).toBe(true)
  })

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
    ['interval', 'IntervalInput'],
  ])('renders %s input and merges its model update', async (frequency, name) => {
    const wrapper = build({ pollingSchedule: { frequency } })
    const input = wrapper.findComponent({ name })
    expect(input.exists()).toBe(true)
    input.vm.$emit('update:modelValue', { hour: 5 })
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.hour).toBe(5)
  })

  it('editing shows the dropdown; model updates are stored and the close icon cancels', async () => {
    const wrapper = build({ pollingSchedule: { frequency: 'daily' }, pollingEmails: ['a@b.c'] })
    wrapper.vm.editing = true
    await wrapper.vm.$nextTick()
    wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'once')
    wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['x@y.z'])
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.formData.pollingSchedule.frequency).toBe('once')
    expect(wrapper.vm.formData.pollingEmails).toEqual(['x@y.z'])
    await wrapper.findComponent({ name: 'MIcon' }).trigger('click')
    expect(wrapper.vm.editing).toBe(false)
    expect(wrapper.vm.formData.pollingEmails).toEqual(['a@b.c'])
    expect(wrapper.vm.formData.pollingSchedule.frequency).toBe('daily')
  })

  it('form submit emits the form data and exposed submit triggers the form', () => {
    const wrapper = build({ pollingSchedule: { frequency: 'daily' } })
    wrapper.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
    wrapper.findComponent(FormStub).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0].pollingSchedule.frequency).toBe('daily')
  })
})
