import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

import { shallowMount } from '@vue/test-utils'
import UserImportMappingTab from '../user-import-mapping-tab.vue'

const defaultProps = {
  formData: {
    attributes: { email: 'mail' },
  },
  supportedAttributes: [
    { key: 'email', value: 'Email' },
    { key: 'displayName', value: 'Display Name' },
  ],
  ssoFieldMappingOptions: [
    { key: 'mail', text: 'Mail' },
    { key: 'userPrincipalName', text: 'UPN' },
  ],
}

describe('UserImportMappingTab', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(UserImportMappingTab, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts supportedAttributes prop', () => {
    const wrapper = shallowMount(UserImportMappingTab, { props: defaultProps })
    expect(wrapper.props('supportedAttributes')).toHaveLength(2)
  })

  it('isValidField returns true when attribute value is in ssoFieldMappingOptions', () => {
    const wrapper = shallowMount(UserImportMappingTab, { props: defaultProps })
    const field = { key: 'email', value: 'Email' }
    expect(wrapper.vm.isValidField(field)).toBe(true)
  })

  it('isValidField returns false when attribute value is not in ssoFieldMappingOptions', () => {
    const wrapper = shallowMount(UserImportMappingTab, {
      props: {
        ...defaultProps,
        formData: { attributes: { email: 'deleted_field' } },
      },
    })
    const field = { key: 'email', value: 'Email' }
    expect(wrapper.vm.isValidField(field)).toBe(false)
  })

  it('isValidField returns true when attribute has no value', () => {
    const wrapper = shallowMount(UserImportMappingTab, {
      props: {
        ...defaultProps,
        formData: { attributes: {} },
      },
    })
    const field = { key: 'displayName', value: 'Display Name' }
    expect(wrapper.vm.isValidField(field)).toBe(true)
  })

  it('getPlaceholder returns field.value for valid field', () => {
    const wrapper = shallowMount(UserImportMappingTab, { props: defaultProps })
    const field = { key: 'email', value: 'Email' }
    expect(wrapper.vm.getPlaceholder(field)).toBe('Email')
  })
})
