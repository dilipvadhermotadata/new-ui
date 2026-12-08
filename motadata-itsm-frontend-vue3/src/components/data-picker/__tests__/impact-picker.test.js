import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/impact', () => ({
  useImpactComputed: () => ({
    impactOptions: {
      value: [
        { key: 'low', text: 'Low', default: false },
        { key: 'medium', text: 'Medium', default: true },
        { key: 'high', text: 'High', default: false },
      ],
    },
  }),
  useImpactMethods: () => ({ initImpacts: () => {} }),
}))

import ImpactPicker from '@components/data-picker/_base-impact-picker.vue'

describe('ImpactPicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(ImpactPicker, {
      props: { modelValue: undefined, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from impactOptions', () => {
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
    const emitted = w.emitted('update:model-value')
    expect(emitted).toBeDefined()
    expect(emitted[0][0]).toBe('medium')
  })

  it('does not set default when modelValue provided', () => {
    const w = wrap({ mandatory: true, modelValue: 'low' })
    expect(w.emitted('set-default-value')).toBeUndefined()
  })
})
