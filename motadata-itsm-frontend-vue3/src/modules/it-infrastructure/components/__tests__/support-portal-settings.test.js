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

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod) => ({ name: `${mod}.list` })),
  }),
}))

vi.mock('@/modules/it-infrastructure/it-infrastructure-api', () => ({
  getSupportPortalConfigApi: vi.fn(() =>
    Promise.resolve({
      id: 1,
      allowRequesterToCreateIncidents: true,
      allowToReopenClosedReq: true,
      allowToReopenResolvedReq: true,
      closedGraceTimeType: 'days',
      resolvedGraceTimeType: 'unlimited',
    })
  ),
  updateSupportPortalConfigApi: vi.fn(() =>
    Promise.resolve({ id: 1, allowRequesterToCreateIncidents: false })
  ),
}))

vi.mock('@/modules/admin/components/marked-content.vue', () => ({
  default: { name: 'MarkedContent', template: '<div><slot /></div>' },
}))

vi.mock('./support-portal-settings-form-fields.vue', () => ({
  default: { name: 'SupportPortalSettingsFormFields', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import SupportPortalSettings from '../support-portal-settings.vue'
import {
  getSupportPortalConfigApi,
  updateSupportPortalConfigApi,
} from '@/modules/it-infrastructure/it-infrastructure-api'

describe('SupportPortalSettings', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SupportPortalSettings)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getSupportPortalConfigApi on mount', () => {
    shallowMount(SupportPortalSettings)
    expect(getSupportPortalConfigApi).toHaveBeenCalled()
  })

  it('handleResetForm merges data into formData', async () => {
    const wrapper = shallowMount(SupportPortalSettings)
    await Promise.resolve()
    wrapper.vm.formData = { id: 1, allowSelfRegistration: false }
    wrapper.vm.handleResetForm({ allowSelfRegistration: true })
    expect(wrapper.vm.formData.allowSelfRegistration).toBe(true)
    expect(wrapper.vm.formData.id).toBe(1)
  })

  it('submitForm calls formRef.submit when formRef is set', () => {
    const wrapper = shallowMount(SupportPortalSettings)
    const submitMock = vi.fn()
    wrapper.vm.formRef = { submit: submitMock }
    wrapper.vm.submitForm()
    expect(submitMock).toHaveBeenCalled()
  })

  it('handleSubmit calls updateSupportPortalConfigApi', async () => {
    const wrapper = shallowMount(SupportPortalSettings)
    wrapper.vm.formData = { id: 1 }
    wrapper.vm.handleSubmit()
    expect(updateSupportPortalConfigApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('handleSubmit resets processing after completion', async () => {
    const wrapper = shallowMount(SupportPortalSettings)
    wrapper.vm.formData = { id: 1 }
    wrapper.vm.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.processing).toBe(false)
  })
})
