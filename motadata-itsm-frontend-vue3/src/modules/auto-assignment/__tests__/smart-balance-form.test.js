import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SmartBalanceForm from '../components/smart-balance-form.vue'

const mountForm = (modelValue = {}) =>
  mount(SmartBalanceForm, {
    props: { modelValue },
    global: {
      stubs: {
        FlotoFormItem: { name: 'FlotoFormItem', template: '<div class="form-item-stub"><slot /></div>', props: ['label', 'id'] },
        FlotoTechnicianPicker: {
          name: 'FlotoTechnicianPicker',
          template: '<div class="picker-stub" />',
          props: {
            modelValue: { default: null },
            asInput: { type: Boolean, default: false },
            multiple: { type: Boolean, default: false },
          },
          emits: ['update:modelValue'],
        },
      },
    },
  })

describe('SmartBalanceForm', () => {
  it('renders without errors', () => {
    const wrapper = mountForm({ excludedTechnicians: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the FlotoTechnicianPicker', () => {
    const wrapper = mountForm({ excludedTechnicians: [] })
    expect(wrapper.find('.picker-stub').exists()).toBe(true)
  })

  it('passes excludedTechnicians from modelValue to the picker', () => {
    const wrapper = mountForm({ excludedTechnicians: [10, 11] })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toEqual([10, 11])
  })

  it('returns null/undefined for picker modelValue when modelValue.excludedTechnicians is missing', () => {
    const wrapper = mountForm({})
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toBeFalsy()
  })

  it('emits update:modelValue with merged excludedTechnicians when picker emits change', async () => {
    const wrapper = mountForm({ excludedTechnicians: [1], extraKey: 'kept' })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })

    picker.vm.$emit('update:modelValue', [99])
    await wrapper.vm.$nextTick()

    const events = wrapper.emitted('update:modelValue')
    expect(events).toBeTruthy()
    expect(events[0][0]).toEqual({ extraKey: 'kept', excludedTechnicians: [99] })
  })

  it('passes as-input and multiple to the picker', () => {
    const wrapper = mountForm({})
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('asInput')).toBe(true)
    expect(picker.props('multiple')).toBe(true)
  })
})
