import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/priority', () => ({
  usePriorityComputed: () => ({
    priorityOptions: {
      value: [
        { key: 'low', text: 'Low', default: false },
        { key: 'medium', text: 'Medium', default: true },
        { key: 'high', text: 'High', default: false },
      ],
    },
  }),
  usePriorityMethods: () => ({ initPriorities: () => {} }),
}))

import PriorityPicker from '@components/data-picker/_base-priority-picker.vue'

describe('PriorityPicker', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const wrap = (props = {}) =>
    mount(PriorityPicker, {
      props: { modelValue: undefined, ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('computes options from priorityOptions', () => {
    const w = wrap()
    expect(w.vm.$.setupState.options).toHaveLength(3)
  })

  it('emits update:model-value on handleUpdate', () => {
    const w = wrap()
    w.vm.$.setupState.handleUpdate('high')
    expect(w.emitted('update:model-value')[0][0]).toBe('high')
  })

  it('sets default value when mandatory and no modelValue', () => {
    const w = wrap({ mandatory: true })
    const emitted = w.emitted('update:model-value')
    expect(emitted).toBeDefined()
    expect(emitted[0][0]).toBe('medium')
  })

  it('emits set-default-value when setting default', () => {
    const w = wrap({ mandatory: true })
    const emitted = w.emitted('set-default-value')
    expect(emitted).toBeDefined()
    expect(emitted[0][0]).toBe('medium')
  })

  it('does not set default when modelValue is provided', () => {
    const w = wrap({ mandatory: true, modelValue: 'high' })
    expect(w.emitted('set-default-value')).toBeUndefined()
  })

  it('does not set default when multiple is true', () => {
    const w = wrap({ mandatory: true, multiple: true })
    expect(w.emitted('set-default-value')).toBeUndefined()
  })

  it('does not set default when not mandatory', () => {
    const w = wrap({ mandatory: false })
    expect(w.emitted('set-default-value')).toBeUndefined()
  })
})
