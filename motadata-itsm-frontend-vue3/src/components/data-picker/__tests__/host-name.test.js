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

import HostName from '@components/data-picker/host-name.vue'

describe('HostName', () => {
  const wrap = (props = {}) =>
    mount(HostName, {
      props: { modelValue: 'server-01', ...props },
    })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays the modelValue', () => {
    const w = wrap({ modelValue: 'web-host.local' })
    expect(w.text()).toContain('web-host.local')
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

  it('uses custom field prop when provided', () => {
    const w = wrap({ field: 'Custom Field' })
    expect(w.vm.$.setupState.field).toBe('Custom Field')
  })

  it('defaults field to translated host_name', () => {
    const w = wrap()
    expect(w.vm.$.setupState.field).toBe('host_name')
  })
})
