import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    template: '<div><slot /></div>',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete', 'rules'],
  },
}))

import MacAddress from '@components/data-picker/mac-address.vue'

describe('MacAddress', () => {
  const wrap = (props = {}) => mount(MacAddress, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('disabled')).toBe(false)
    expect(w.props('canDelete')).toBe(false)
  })

  it('fieldLabel defaults to tc("mac_address")', () => {
    expect(wrap().vm.$.setupState.fieldLabel).toBe('mac_address')
  })

  it('fieldLabel uses field prop when provided', () => {
    const w = wrap({ field: 'Custom MAC' })
    expect(w.vm.$.setupState.fieldLabel).toBe('Custom MAC')
  })

  it('macValidationRules includes mac_address:true and required when canDelete is false', () => {
    const w = wrap({ canDelete: false })
    const rules = w.vm.$.setupState.macValidationRules
    expect(rules.mac_address).toBe(true)
    expect(rules.required).toBe(true)
  })

  it('macValidationRules has required false when canDelete is true', () => {
    const w = wrap({ canDelete: true })
    const rules = w.vm.$.setupState.macValidationRules
    expect(rules.required).toBe(false)
    expect(rules.mac_address).toBe(true)
  })
})
