import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({ default: (v) => `date:${v}` }))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
}))

import OnceInput from '../once-input.vue'

describe('OnceInput', () => {
  const modelValue = { startAt: 1000 }

  it('renders without errors', () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    expect(wrapper.exists()).toBe(true)
  })

  it('schedule computed getter returns modelValue', () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.schedule).toMatchObject(modelValue)
  })

  it('schedule computed setter emits update:modelValue', async () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    state.schedule = { startAt: 5000 }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toMatchObject({ startAt: 5000 })
  })

  it('validationRules includes required and future_date', () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.validationRules).toMatchObject({ required: true })
    expect(state.validationRules).toHaveProperty('future_date')
  })

  it('formatDatetime formats using datetime filter', () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(state.formatDatetime(12345)).toBe('date:12345')
  })

  it('initializes originalDateTime from modelValue.startAt on mount', async () => {
    const wrapper = mount(OnceInput, {
      props: { modelValue: { startAt: 50000 } },
    })
    await wrapper.vm.$nextTick()
    const state = wrapper.vm.$.setupState
    expect(state.originalDateTime).not.toBeNull()
    expect(state.isEditMode).toBe(true)
  })

  it('originalDateTime stays null when modelValue has no startAt', () => {
    const wrapper = mount(OnceInput, {
      props: { modelValue: {} },
    })
    const state = wrapper.vm.$.setupState
    expect(state.originalDateTime).toBeNull()
    expect(state.isEditMode).toBe(false)
  })

  it('handleDateChange emits update:modelValue', async () => {
    const wrapper = mount(OnceInput, {
      props: { modelValue: { startAt: 1000 } },
    })
    const state = wrapper.vm.$.setupState
    // Use a future date that is not today to avoid same-day logic
    const futureTimestamp = new Date(2030, 5, 15, 10, 30, 0).valueOf()
    state.handleDateChange(futureTimestamp)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('disabledTime returns a function', () => {
    const wrapper = mount(OnceInput, { props: { modelValue } })
    const state = wrapper.vm.$.setupState
    expect(typeof state.disabledTime).toBe('function')
  })
})
