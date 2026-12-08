import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { reactive, nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/modules/sla/helpers/utils.js', () => ({
  getValidationRulesForIntervalTime: vi.fn(() => ({})),
  getValidationRulesForLoggingRange: vi.fn(() => ({})),
}))

import GeolocationHistoryPreferenceForm from '../../../views/geolocation/geolocation-history-preference-form.vue'

describe('GeolocationHistoryPreferenceForm view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const formData = {
    assetTypeId: 1,
    loggingPref: ['time_based_logging'],
    intervalTime: 60,
    intervalTimeUnit: 'minutes',
    loggingRange: 10,
    loggingRangeUnit: 'km',
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(GeolocationHistoryPreferenceForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('loggingPreferenceTypeOptions has 2 items', () => {
    const wrapper = shallowMount(GeolocationHistoryPreferenceForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loggingPreferenceTypeOptions).toHaveLength(2)
  })

  it('loggingRangeUnitOptions has 2 items', () => {
    const wrapper = shallowMount(GeolocationHistoryPreferenceForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.loggingRangeUnitOptions).toHaveLength(2)
  })

  it('isUpdateable is false when updatebleOob is not false', () => {
    const wrapper = shallowMount(GeolocationHistoryPreferenceForm, {
      props: { formData: { ...formData, updatebleOob: true } },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.vm.isUpdateable).toBe(false)
  })
})

describe('GeolocationHistoryPreferenceForm view - v-model wiring', () => {
  const build = (formData) =>
    mount(GeolocationHistoryPreferenceForm, {
      props: { formData },
      global: { plugins: [createPinia()] },
    })

  it('hides interval and distance rows when no logging preference is selected', () => {
    const wrapper = build(reactive({}))
    expect(wrapper.find('#logging-interval').exists()).toBe(false)
    expect(wrapper.find('#logging-distance').exists()).toBe(false)
  })

  it('shows the interval row only for time based logging and writes its models', async () => {
    const formData = reactive({ loggingPref: ['time_based_logging'] })
    const wrapper = build(formData)
    expect(wrapper.find('#logging-distance').exists()).toBe(false)
    const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
    picker.vm.$emit('update:modelValue', 15)
    picker.vm.$emit('update:timeUnit', 'hours')
    await nextTick()
    expect(formData.intervalTime).toBe(15)
    expect(formData.intervalTimeUnit).toBe('hours')
  })

  it('shows the distance row only for distance based logging and writes its models', async () => {
    const formData = reactive({ loggingPref: ['distance_based_logging'] })
    const wrapper = build(formData)
    expect(wrapper.find('#logging-interval').exists()).toBe(false)
    const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
    picker.vm.$emit('update:modelValue', 3.5)
    picker.vm.$emit('update:timeUnit', 'km')
    await nextTick()
    expect(formData.loggingRange).toBe(3.5)
    expect(formData.loggingRangeUnit).toBe('km')
  })

  it('writes the asset type, logging preference and form item models', async () => {
    const formData = reactive({ loggingPref: ['time_based_logging', 'distance_based_logging'] })
    const wrapper = build(formData)
    wrapper.findComponent({ name: 'FlotoAssetTypePicker' }).vm.$emit('update:modelValue', 8)
    wrapper.findComponent({ name: 'MCheckboxGroup' }).vm.$emit('update:modelValue', ['x'])
    await nextTick()
    expect(formData.assetTypeId).toBe(8)
    expect(formData.loggingPref).toEqual(['x'])
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    items.forEach((i) => i.vm.$emit('update:modelValue', 'v'))
    await nextTick()
    expect(formData.assetTypeId).toBe('v')
  })

  it('disables the pickers when updatebleOob is false', () => {
    const wrapper = build(reactive({ loggingPref: ['time_based_logging'], updatebleOob: false }))
    expect(wrapper.vm.isUpdateable).toBe(true)
    expect(wrapper.findComponent({ name: 'MCheckboxGroup' }).attributes('disabled')).toBeDefined()
  })

  it('validation rules merge the unit specific rules', async () => {
    const { getValidationRulesForIntervalTime, getValidationRulesForLoggingRange } =
      await import('@/modules/sla/helpers/utils.js')
    getValidationRulesForIntervalTime.mockReturnValue({ min_value: 1 })
    getValidationRulesForLoggingRange.mockReturnValue({ max_value: 9 })
    const wrapper = build(reactive({ intervalTimeUnit: 'hours', loggingRangeUnit: 'km' }))
    expect(wrapper.vm.loggingIntervalConfigValidations).toEqual({
      required: true,
      nonzero: true,
      min_value: 1,
    })
    expect(wrapper.vm.loggingRangeConfigValidations).toEqual({ required: true, max_value: 9 })
    expect(getValidationRulesForIntervalTime).toHaveBeenCalledWith('hours')
    expect(getValidationRulesForLoggingRange).toHaveBeenCalledWith('km')
  })
})
