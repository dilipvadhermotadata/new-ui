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

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: {
      value: {
        baseUrl: { value: 'https://my.motadata.com' },
      },
    },
  }),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    userFields: vi.fn(() => [
      { id: 1, paramName: 'field1', title: 'Field One', inputType: 'text' },
      { id: 2, paramName: 'field2', title: 'Field Two', inputType: 'dropdown' },
    ]),
  }),
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@utils/password', () => ({
  getDecryptedPassword: vi.fn((p) => p),
}))

vi.mock('./scim-mapping-items.vue', () => ({
  default: { name: 'ScimMappingItems', template: '<div />' },
}))

import { shallowMount } from '@vue/test-utils'
import ScimProvisioningForm from '../scim-provisioning-form.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

const defaultFormData = {
  id: undefined,
  name: '',
  description: '',
  bearerToken: '',
  userAttributes: [],
  groupAttributes: [],
  user: { canManage: false, canCreate: false, canUpdate: false, canDelete: false },
  group: { canManage: false, canCreate: false, canUpdate: false, canDelete: false },
}

describe('ScimProvisioningForm', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ScimProvisioningForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
        supportedData: { userMappingOptions: [], groupMappingOptions: [] },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('scimEndpoint computed returns correct URL', () => {
    const wrapper = shallowMount(ScimProvisioningForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
        supportedData: { userMappingOptions: [], groupMappingOptions: [] },
      },
    })
    expect(wrapper.vm.scimEndpoint).toBe('https://my.motadata.com/api/scim/v2/')
  })

  it('customInputFields filters only text type fields', () => {
    const wrapper = shallowMount(ScimProvisioningForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
        supportedData: { userMappingOptions: [], groupMappingOptions: [] },
      },
    })
    const fields = wrapper.vm.customInputFields
    expect(fields.length).toBe(1)
    expect(fields[0].key).toBe('field1')
  })

  it('copyText calls copyToClipboard and sets copiedText to true', () => {
    const wrapper = shallowMount(ScimProvisioningForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
        supportedData: { userMappingOptions: [], groupMappingOptions: [] },
      },
    })
    wrapper.vm.copyText('endpoint-url')
    expect(copyToClipboard).toHaveBeenCalledWith('endpoint-url')
    expect(wrapper.vm.copiedText).toBe(true)
  })

  it('calls resetForm on new form with supportedData attributes', () => {
    const resetForm = vi.fn()
    shallowMount(ScimProvisioningForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm,
        supportedData: {
          userMappingOptions: [],
          groupMappingOptions: [],
          userAttributes: [{ key: 'x', value: 'y' }],
          groupAttributes: [],
        },
      },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        userAttributes: [{ key: 'x', value: 'y' }],
      })
    )
  })
})
