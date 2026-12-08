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

vi.mock('@/modules/it-infrastructure/helpers/user-import-configuration-field-map', () => ({
  ssoconfigFieldMap: () => ({
    azure_ad: {
      fields: [
        { key: 'host', name: 'Host', paramName: 'host', inputType: 'text' },
        { key: 'tenant', name: 'Tenant', paramName: 'tenantId', inputType: 'text' },
      ],
    },
    google_workspace: {
      fields: [
        { key: 'domain', name: 'Domain', paramName: 'tenantId', inputType: 'text' },
        { key: 'domainFilter', name: 'Domain Filter', paramName: 'domainFilterEnabled', inputType: 'switch' },
      ],
    },
  }),
}))

import { shallowMount } from '@vue/test-utils'
import UserImportConfigTab from '../user-import-config-tab.vue'

describe('UserImportConfigTab', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(UserImportConfigTab, {
      props: { formData: { ssoProvider: 'azure_ad' } },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('fields computed returns fields for azure_ad provider', () => {
    const wrapper = shallowMount(UserImportConfigTab, {
      props: { formData: { ssoProvider: 'azure_ad' } },
    })
    expect(wrapper.vm.fields).toHaveLength(2)
    expect(wrapper.vm.fields[0].key).toBe('host')
  })

  it('fields computed returns undefined for unknown provider', () => {
    const wrapper = shallowMount(UserImportConfigTab, {
      props: { formData: { ssoProvider: 'unknown_provider' } },
    })
    expect(wrapper.vm.fields).toBeUndefined()
  })

  it('fields computed returns fields for google_workspace provider', () => {
    const wrapper = shallowMount(UserImportConfigTab, {
      props: { formData: { ssoProvider: 'google_workspace' } },
    })
    expect(wrapper.vm.fields).toHaveLength(2)
  })
})
