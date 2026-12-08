import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: {
    name: 'OnceInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: {
    name: 'DailyInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: {
    name: 'WeeklyInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: {
    name: 'MonthlyInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))
vi.mock('@/components/schedule/interval-input.vue', () => ({
  default: {
    name: 'IntervalInput',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import PingSchedule from '../../../../components/discovery-component/schedule/ping-schedule.vue'

const mountIt = (props = {}) =>
  shallowMount(PingSchedule, {
    props: {
      defaultData: { pingSchedule: {}, pingEmails: [] },
      updateFn: vi.fn(() => Promise.resolve()),
      ...props,
    },
    global: { plugins: [createPinia()] },
  })

describe('PingSchedule', () => {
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

  it('alreadyCreated is truthy when pingSchedule.frequency is set', () => {
    const wrapper = mountIt({ defaultData: { pingSchedule: { frequency: 'daily' } } })
    expect(wrapper.vm.alreadyCreated).toBeTruthy()
  })

  it('alreadyCreated is falsy when no frequency', () => {
    expect(mountIt().vm.alreadyCreated).toBeFalsy()
  })

  it('scheduleFrequencyOptions exposes once/daily/weekly/monthly/interval', () => {
    const keys = mountIt().vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toEqual(['once', 'daily', 'weekly', 'monthly', 'interval'])
  })

  it('scheduleValue getter returns formData.pingSchedule', () => {
    const wrapper = mountIt({ defaultData: { pingSchedule: { frequency: 'weekly' } } })
    expect(wrapper.vm.scheduleValue).toEqual({ frequency: 'weekly' })
  })

  it('cancelEditing resets editing and clones defaultData', () => {
    const wrapper = mountIt({ defaultData: { pingSchedule: { frequency: 'weekly' } } })
    wrapper.vm.editing = true
    wrapper.vm.formData.pingSchedule = { frequency: 'monthly' }
    wrapper.vm.cancelEditing()
    expect(wrapper.vm.editing).toBe(false)
    expect(wrapper.vm.formData.pingSchedule).toEqual({ frequency: 'weekly' })
  })

  it('handleChange merges into formData', () => {
    const wrapper = mountIt()
    wrapper.vm.handleChange({ frequency: 'daily' })
    expect(wrapper.vm.formData).toMatchObject({ frequency: 'daily' })
  })

  it('handleSave emits "submit" with formData', () => {
    const wrapper = mountIt()
    wrapper.vm.formData = { foo: 1 }
    wrapper.vm.handleSave()
    expect(wrapper.emitted('submit')).toEqual([[{ foo: 1 }]])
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

  it('updateFn prop is required (no default)', () => {
    expect(PingSchedule.props.updateFn.required).toBe(true)
  })
})

describe('PingSchedule template', () => {
  const stubs = {
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      methods: {
        submit() {
          this.$emit('submit')
        },
      },
      render() {
        return h('form', this.$slots.default?.())
      },
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      render() {
        return h('div', this.$slots.default?.())
      },
    },
    FlotoNoData: {
      render() {
        return h('div', { class: 'nodata' }, this.$slots.message?.())
      },
    },
    MButton: {
      emits: ['click'],
      render() {
        return h('button', { onClick: () => this.$emit('click') }, this.$slots.default?.())
      },
    },
    FlotoDropdownPicker: {
      name: 'FlotoDropdownPicker',
      props: ['modelValue'],
      emits: ['update:modelValue'],
      template: '<div />',
    },
  }
  const mountFull = (defaultData = { pingSchedule: {}, pingEmails: [] }) =>
    mount(PingSchedule, {
      props: { defaultData, updateFn: vi.fn() },
      global: { plugins: [createPinia()], stubs },
    })

  it('shows empty state with create button when nothing scheduled', async () => {
    const w = mountFull()
    expect(w.find('.nodata').text()).toContain('not_scheduled')
    await w.find('button').trigger('click')
    expect(w.vm.editing).toBe(true)
    expect(w.emitted('current-editing').at(-1)).toEqual([true])
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
  })

  it('read-only mode shows frequency label, --- for missing emails, and pencil enables editing', async () => {
    const w = mountFull({ pingSchedule: { frequency: 'weekly' }, pingEmails: [] })
    expect(w.text()).toContain('weekly')
    expect(w.text()).toContain('---')
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'WeeklyInput' }).props('disabled')).toBe(true)
    const pencil = w
      .findAllComponents({ name: 'MIcon' })
      .find((i) => i.attributes('name') === 'pencil')
    pencil.vm.$emit('click')
    await w.vm.$nextTick()
    expect(w.vm.editing).toBe(true)
    expect(w.findComponent({ name: 'WeeklyInput' }).props('disabled')).toBe(false)
  })

  it('shows --- when no frequency but editing exists after create', async () => {
    const w = mountFull()
    await w.find('button').trigger('click')
    expect(w.findComponent({ name: 'FlotoDropdownPicker' }).props('modelValue')).toBeUndefined()
  })

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
    ['interval', 'IntervalInput'],
  ])('renders %s input only for that frequency', (freq, comp) => {
    const w = mountFull({ pingSchedule: { frequency: freq }, pingEmails: ['a@b.c'] })
    expect(w.findComponent({ name: comp }).exists()).toBe(true)
    expect(w.findAll('[class]').length).toBeGreaterThan(0)
    const others = [
      'OnceInput',
      'DailyInput',
      'WeeklyInput',
      'MonthlyInput',
      'IntervalInput',
    ].filter((c) => c !== comp)
    others.forEach((c) => expect(w.findComponent({ name: c }).exists()).toBe(false))
  })

  it('input v-model merges into formData via scheduleValue setter', async () => {
    const w = mountFull({ pingSchedule: { frequency: 'daily' }, pingEmails: [] })
    w.findComponent({ name: 'DailyInput' }).vm.$emit('update:modelValue', {
      frequency: 'daily',
      time: '10',
    })
    await w.vm.$nextTick()
    expect(w.vm.formData.frequency).toBe('daily')
    expect(w.vm.formData.time).toBe('10')
  })

  it('cancel icon restores data and leaves edit mode', async () => {
    const w = mountFull({ pingSchedule: { frequency: 'daily' }, pingEmails: [] })
    w.vm.editing = true
    await w.vm.$nextTick()
    w.vm.formData.pingSchedule = { frequency: 'once' }
    const close = w
      .findAllComponents({ name: 'MIcon' })
      .find((i) => i.attributes('name') === 'times')
    close.vm.$emit('click')
    await w.vm.$nextTick()
    expect(w.vm.editing).toBe(false)
    expect(w.vm.formData.pingSchedule).toEqual({ frequency: 'daily' })
  })

  it('form submit event saves, exposed submit triggers the form', async () => {
    const w = mountFull({ pingSchedule: { frequency: 'daily' }, pingEmails: [] })
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    expect(w.emitted('submit')).toHaveLength(1)
    w.vm.submit()
    expect(w.emitted('submit')).toHaveLength(2)
  })

  it('frequency form item, picker and email picker v-models write through', async () => {
    const w = mountFull({ pingSchedule: { frequency: 'once' }, pingEmails: [] })
    w.vm.editing = true
    await w.vm.$nextTick()
    w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 'daily')
    await w.vm.$nextTick()
    expect(w.vm.formData.pingSchedule.frequency).toBe('daily')
    w.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'weekly')
    await w.vm.$nextTick()
    expect(w.vm.formData.pingSchedule.frequency).toBe('weekly')
    w.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['x@y.z'])
    await w.vm.$nextTick()
    expect(w.vm.formData.pingEmails).toEqual(['x@y.z'])
  })

  it.each([
    ['once', 'OnceInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
    ['interval', 'IntervalInput'],
  ])('%s input v-model merges the emitted schedule', async (freq, comp) => {
    const w = mountFull({ pingSchedule: { frequency: freq }, pingEmails: [] })
    w.findComponent({ name: comp }).vm.$emit('update:modelValue', {
      pingSchedule: { frequency: freq, v: 1 },
    })
    await w.vm.$nextTick()
    expect(w.vm.formData.pingSchedule).toEqual({ frequency: freq, v: 1 })
  })
})
