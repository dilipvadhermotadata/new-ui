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

import IPAddress from '@components/data-picker/ip-address.vue'

describe('IPAddress', () => {
  const wrap = (props = {}) => mount(IPAddress, { props })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('has correct default props', () => {
    const w = wrap()
    expect(w.props('disabled')).toBe(false)
    expect(w.props('canDelete')).toBe(false)
  })

  it('fieldLabel defaults to tc("ip_address")', () => {
    const w = wrap()
    expect(w.vm.$.setupState.fieldLabel).toBe('ip_address')
  })

  it('fieldLabel uses field prop when provided', () => {
    const w = wrap({ field: 'Custom IP' })
    expect(w.vm.$.setupState.fieldLabel).toBe('Custom IP')
  })

  it('ipValidationRules includes ip:true and required when canDelete is false', () => {
    const w = wrap({ canDelete: false })
    const rules = w.vm.$.setupState.ipValidationRules
    expect(rules.ip).toBe(true)
    expect(rules.required).toBe(true)
  })

  it('ipValidationRules has required false when canDelete is true', () => {
    const w = wrap({ canDelete: true })
    const rules = w.vm.$.setupState.ipValidationRules
    expect(rules.required).toBe(false)
    expect(rules.ip).toBe(true)
  })

  it('merges passed rules but keeps ip:true', () => {
    const w = wrap({ rules: { min: 7, ip: false } })
    const rules = w.vm.$.setupState.ipValidationRules
    expect(rules.ip).toBe(true)
    expect(rules.min).toBe(7)
  })
})
