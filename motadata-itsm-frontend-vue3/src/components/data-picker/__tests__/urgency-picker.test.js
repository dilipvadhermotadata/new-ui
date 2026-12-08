import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/urgency', () => ({
  useUrgencyComputed: () => ({
    urgencyOptions: {
      value: [
        { key: 'low', text: 'Low', default: true },
        { key: 'medium', text: 'Medium', default: false },
        { key: 'high', text: 'High', default: false },
      ],
    },
  }),
  useUrgencyMethods: () => ({ initUrgencies: () => {} }),
}))

import UrgencyPicker from '@components/data-picker/_base-urgency-picker.vue'

describe('UrgencyPicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(UrgencyPicker, {
      props: { modelValue: undefined, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from urgencyOptions', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options).toHaveLength(3)
  })

  it('emits update:model-value on handleUpdate', () => {
    const w = wrap()
    w.vm.$.setupState.handleUpdate('high')
    expect(w.emitted('update:model-value')[0][0]).toBe('high')
  })

  it('sets default when mandatory and no modelValue', () => {
    const w = wrap({ mandatory: true })
    expect(w.emitted('update:model-value')[0][0]).toBe('low')
  })

  it('does not set default when modelValue provided', () => {
    const w = wrap({ mandatory: true, modelValue: 'medium' })
    expect(w.emitted('set-default-value')).toBeUndefined()
  })
})
