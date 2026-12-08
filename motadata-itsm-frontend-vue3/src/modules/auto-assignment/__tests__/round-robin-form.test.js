import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import RoundRobinForm from '../components/round-robin-form.vue'

const mountForm = (modelValue = {}) =>
  mount(RoundRobinForm, {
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

describe('RoundRobinForm', () => {
  it('renders without errors', () => {
    const wrapper = mountForm({ excludedTechnicians: [] })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the FlotoTechnicianPicker', () => {
    const wrapper = mountForm({ excludedTechnicians: [] })
    expect(wrapper.find('.picker-stub').exists()).toBe(true)
  })

  it('passes excludedTechnicians from modelValue to the picker', () => {
    const wrapper = mountForm({ excludedTechnicians: [1, 2, 3] })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toEqual([1, 2, 3])
  })

  it('returns null/undefined for picker modelValue when modelValue.excludedTechnicians is missing', () => {
    const wrapper = mountForm({})
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('modelValue')).toBeFalsy()
  })

  it('emits update:modelValue with merged excludedTechnicians when picker emits change', async () => {
    const wrapper = mountForm({ excludedTechnicians: [1], otherKey: 'preserved' })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })

    picker.vm.$emit('update:modelValue', [4, 5])
    await wrapper.vm.$nextTick()

    const events = wrapper.emitted('update:modelValue')
    expect(events).toBeTruthy()
    expect(events[0][0]).toEqual({ otherKey: 'preserved', excludedTechnicians: [4, 5] })
  })

  it('passes as-input and multiple to the picker', () => {
    const wrapper = mountForm({})
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    expect(picker.props('asInput')).toBe(true)
    expect(picker.props('multiple')).toBe(true)
  })
})
