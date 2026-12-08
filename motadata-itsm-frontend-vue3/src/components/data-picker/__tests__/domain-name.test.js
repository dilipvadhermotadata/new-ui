import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete'],
    template:
      '<div class="inline-edit-stub"><slot name="item-renderer" :item="modelValue" :edit="() => {}" /></div>',
    emits: ['update:modelValue', 'change'],
  },
}))

import DomainName from '@components/data-picker/domain-name.vue'

describe('DomainName', () => {
  const wrap = (props = {}) =>
    mount(DomainName, {
      props: { modelValue: 'example.com', ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays the modelValue', () => {
    const w = wrap({ modelValue: 'test.domain.com' })
    expect(w.text()).toContain('test.domain.com')
  })

  it('displays --- when modelValue is empty', () => {
    const w = wrap({ modelValue: '' })
    expect(w.text()).toContain('---')
  })

  it('hides pencil icon when disabled', () => {
    const w = wrap({ disabled: true })
    expect(w.find('.action').exists()).toBe(false)
  })

  it('shows pencil icon when not disabled', () => {
    const w = wrap({ disabled: false })
    expect(w.find('.action').exists()).toBe(true)
  })
})
