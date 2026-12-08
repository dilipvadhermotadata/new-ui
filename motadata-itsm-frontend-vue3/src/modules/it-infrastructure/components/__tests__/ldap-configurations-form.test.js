import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
  })),
}))

vi.mock('../../api/ldap-configurations-api', () => ({
  getLdapSupportedMappingFieldsApi: vi.fn().mockResolvedValue([
    { key: 'firstName', defaultValue: 'givenName' },
    { key: 'lastName', defaultValue: 'sn' },
    { key: 'email', defaultValue: 'mail' },
  ]),
}))

vi.mock('../configuration.vue', () => ({
  default: {
    name: 'Configuration',
    template: '<div />',
    props: ['formData'],
  },
}))

vi.mock('../mapping.vue', () => ({
  default: {
    name: 'Mapping',
    template: '<div />',
    props: ['formData', 'resetForm', 'supportedAttributes'],
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { getLdapSupportedMappingFieldsApi } from '../../api/ldap-configurations-api'
import LdapConfigurationsForm from '../ldap-configurations-form.vue'

describe('LdapConfigurationsForm', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(LdapConfigurationsForm, {
      props: {
        formData: { id: 1, name: 'Test LDAP' },
        resetForm: vi.fn(),
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getLdapSupportedMappingFieldsApi on mount', () => {
    shallowMount(LdapConfigurationsForm, {
      props: {
        formData: { id: 1, name: 'Test LDAP' },
        resetForm: vi.fn(),
      },
    })
    expect(getLdapSupportedMappingFieldsApi).toHaveBeenCalled()
  })

  it('calls resetForm with default attributes when formData has no id', async () => {
    const resetForm = vi.fn()
    shallowMount(LdapConfigurationsForm, {
      props: {
        formData: { name: 'New LDAP' },
        resetForm,
      },
    })
    await vi.waitFor(() => {
      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          firstNameField: 'givenName',
          lastNameField: 'sn',
          emailField: 'mail',
        })
      )
    })
  })

  it('does not call resetForm when formData has an id', async () => {
    const resetForm = vi.fn()
    shallowMount(LdapConfigurationsForm, {
      props: {
        formData: { id: 5, name: 'Existing LDAP' },
        resetForm,
      },
    })
    await vi.waitFor(() => {
      expect(getLdapSupportedMappingFieldsApi).toHaveBeenCalled()
    })
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('sets supportedAttributes after getSupportedMapping resolves', async () => {
    const wrapper = shallowMount(LdapConfigurationsForm, {
      props: {
        formData: { id: 1 },
        resetForm: vi.fn(),
      },
    })
    await vi.waitFor(() => {
      expect(wrapper.vm.supportedAttributes).toHaveLength(3)
    })
  })
})
