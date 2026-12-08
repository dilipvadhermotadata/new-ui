import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k, params) => (params?.resource ? `${k}:${params.resource}` : k),
  }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset', 'cmdb'] } }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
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
vi.mock('@/modules/asset-management/helpers/asset-ci-label.js', () => ({
  assetCiTitle: (a, c) => `${a}-${c}`,
}))

import DiscoverySchedule from '../discovery-schedule.vue'

describe('DiscoverySchedule', () => {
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
    mount(DiscoverySchedule, {
      props: { defaultData },
      global: { stubs: { FlotoForm: FormStub } },
    })
  const startEditing = async (wrapper) => {
    await wrapper.findComponent({ name: 'MIcon' }).trigger('click')
  }
  const submitForm = (wrapper) => {
    wrapper.findComponent(FormStub).vm.$emit('submit')
    return wrapper.emitted('submit').at(-1)[0]
  }

  it('mounts with empty defaults', () => {
    expect(build({}).exists()).toBe(true)
  })

  it('shows the empty state when no schedule exists', () => {
    const wrapper = build({})
    expect(wrapper.text()).toContain('create_discovery_schedule')
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
  })

  it('shows the schedule instead of the empty state when a frequency is set', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    expect(wrapper.text()).not.toContain('create_discovery_schedule')
    expect(wrapper.text()).toContain('daily')
  })

  it('offers five schedule frequencies while editing', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    await startEditing(wrapper)
    const options = wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$attrs.options
    expect(options.map((o) => o.key)).toEqual(['once', 'daily', 'weekly', 'monthly', 'interval'])
  })

  it('titles the add-to-cmdb question from the licensed asset and cmdb modules', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    const item = wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .find((c) => c.attributes('id') === 'add-assetto-cmdb-radio')
    expect(item.vm.$attrs.label).toBe('automatically_add_asset_in_cmdb:true-true')
  })

  it('offers yes and no for adding assets to cmdb', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).vm.$attrs.options).toEqual([
      { text: 'yes', value: true },
      { text: 'no', value: false },
    ])
  })

  // The fallback object is only handed to the frequency inputs, which are not rendered without a frequency.
  it('defaults adding assets to cmdb to yes when nothing is saved', () => {
    const wrapper = build({})
    expect(wrapper.vm.$.setupState.scheduleValue.addAssetToCmdb).toBe(true)
  })

  it('shows the existing schedule frequency', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    expect(wrapper.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
  })

  it('merges a frequency model update into the submitted data', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    wrapper
      .findComponent({ name: 'DailyInput' })
      .vm.$emit('update:modelValue', { frequency: 'once' })
    await wrapper.vm.$nextTick()
    expect(submitForm(wrapper).frequency).toBe('once')
  })

  it('merges extra fields from a model update into the submitted data', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    wrapper.findComponent({ name: 'DailyInput' }).vm.$emit('update:modelValue', { foo: 'bar' })
    await wrapper.vm.$nextTick()
    expect(submitForm(wrapper).foo).toBe('bar')
  })

  it('cancelling edits restores the saved values', async () => {
    const wrapper = build({
      discoverySchedule: { frequency: 'daily' },
      discoveryEmails: ['a@b.c'],
    })
    await startEditing(wrapper)
    wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['x@y.z'])
    await wrapper.vm.$nextTick()
    await wrapper.findComponent({ name: 'MIcon' }).trigger('click')
    expect(wrapper.emitted('current-editing').at(-1)).toEqual([false])
    expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$attrs.modelValue).toEqual([
      'a@b.c',
    ])
  })

  it('the form submit emits submit with the form data', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    expect(submitForm(wrapper)).toMatchObject({ discoverySchedule: { frequency: 'daily' } })
  })

  it('reports that editing is off on mount', () => {
    expect(build({}).emitted('current-editing')[0]).toEqual([false])
  })

  it('shows the empty state and the create button when nothing is scheduled', async () => {
    const wrapper = build({})
    expect(wrapper.text()).toContain('create_discovery_schedule')
    await wrapper.findComponent({ name: 'MButton' }).trigger('click')
    expect(wrapper.emitted('current-editing').at(-1)).toEqual([true])
    expect(wrapper.text()).not.toContain('create_discovery_schedule')
  })

  it('shows the readonly frequency label and the edit icon for an existing schedule', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'weekly' } })
    expect(wrapper.find('span').exists()).toBe(true)
    expect(wrapper.text()).toContain('weekly')
    expect(wrapper.findComponent({ name: 'WeeklyInput' }).attributes('disabled')).toBe('true')
    const icons = wrapper.findAllComponents({ name: 'MIcon' })
    expect(icons).toHaveLength(1)
    await icons[0].trigger('click')
    expect(wrapper.emitted('current-editing').at(-1)).toEqual([true])
    expect(wrapper.findComponent({ name: 'WeeklyInput' }).attributes('disabled')).toBe('false')
  })

  it('shows --- when the schedule has no frequency but an empty email list', () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    expect(wrapper.text()).toContain('---')
  })

  it.each([
    ['once', 'OnceInput'],
    ['daily', 'DailyInput'],
    ['weekly', 'WeeklyInput'],
    ['monthly', 'MonthlyInput'],
    ['interval', 'IntervalInput'],
  ])('renders %s input and merges its model update', async (frequency, name) => {
    const wrapper = build({ discoverySchedule: { frequency } })
    const input = wrapper.findComponent({ name })
    expect(input.exists()).toBe(true)
    input.vm.$emit('update:modelValue', { frequency, hour: 5 })
    await wrapper.vm.$nextTick()
    expect(submitForm(wrapper).hour).toBe(5)
  })

  it('editing mode shows the dropdown and the close icon cancels edits', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' }, discoveryEmails: ['a@b.c'] })
    await startEditing(wrapper)
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    wrapper
      .findComponent({ name: 'FlotoTagsPicker' })
      .vm.$emit('update:modelValue', ['changed@x.y'])
    await wrapper.vm.$nextTick()
    await wrapper.findComponent({ name: 'MIcon' }).trigger('click')
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$attrs.modelValue).toEqual([
      'a@b.c',
    ])
  })

  it('model updates for frequency, cmdb radio and emails are stored', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    await startEditing(wrapper)
    wrapper.findComponent({ name: 'FlotoDropdownPicker' }).vm.$emit('update:modelValue', 'once')
    wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', false)
    wrapper.findComponent({ name: 'FlotoTagsPicker' }).vm.$emit('update:modelValue', ['x@y.z'])
    await wrapper.vm.$nextTick()
    expect(submitForm(wrapper)).toMatchObject({
      discoverySchedule: { frequency: 'once' },
      addAssetToCmdb: false,
      discoveryEmails: ['x@y.z'],
    })
  })

  it('exposed submit triggers the form submit and form submit emits the form data', async () => {
    const wrapper = build({ discoverySchedule: { frequency: 'daily' } })
    wrapper.vm.submit()
    expect(formSubmit).toHaveBeenCalled()
    wrapper.findComponent(FormStub).vm.$emit('submit')
    expect(wrapper.emitted('submit')[0][0].discoverySchedule.frequency).toBe('daily')
  })
})
