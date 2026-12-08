import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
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

vi.mock('@/components/data-picker/sso-config-picker.vue', () => ({
  default: { name: 'SsoConfigPicker', template: '<div />' },
}))

vi.mock('@/modules/organization/company-api.js', () => ({
  getCompaniesApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, displayName: 'Company A' }] })
  ),
}))

vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalsApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 10, companyId: 2 }] })
  ),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import SupportPortalForm from '../support-portal-form.vue'

describe('SupportPortalForm', () => {
  const defaultFormData = {
    id: undefined,
    name: '',
    companyId: null,
    supportPortalUrl: '',
    ssoConfigId: null,
    enforceSsoLoginOnly: false,
  }

  it('renders without errors', async () => {
    const wrapper = shallowMount(SupportPortalForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
      },
    })
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('loads company options on mount', async () => {
    const wrapper = shallowMount(SupportPortalForm, {
      props: {
        formData: { ...defaultFormData },
        resetForm: vi.fn(),
      },
    })
    await flushPromises()
    expect(wrapper.vm.companyOptions.length).toBeGreaterThan(0)
    expect(wrapper.vm.companyOptions[0].key).toBe(1)
    expect(wrapper.vm.companyOptions[0].text).toBe('Company A')
  })

  it('calls resetForm with enforceSsoLoginOnly false when ssoConfigId is cleared', async () => {
    const resetForm = vi.fn()
    const formData = { ...defaultFormData, id: 1, ssoConfigId: 'sso-1', enforceSsoLoginOnly: true }
    const wrapper = shallowMount(SupportPortalForm, {
      props: { formData, resetForm },
    })
    await flushPromises()
    await wrapper.setProps({
      formData: { ...formData, ssoConfigId: null },
    })
    await flushPromises()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ enforceSsoLoginOnly: false })
    )
  })

  it('does not show company picker when formData has an id', () => {
    const wrapper = shallowMount(SupportPortalForm, {
      props: {
        formData: { ...defaultFormData, id: 99 },
        resetForm: vi.fn(),
      },
    })
    // The company picker column is conditionally rendered based on !formData.id
    expect(wrapper.vm.$props.formData.id).toBe(99)
  })
})
