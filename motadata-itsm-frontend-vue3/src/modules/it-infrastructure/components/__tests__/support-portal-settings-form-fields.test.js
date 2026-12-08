import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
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

let mockAvailableModules = ['request', 'service_catalog', 'asset', 'cmdb', 'change']

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: {
      get value() {
        return mockAvailableModules
      },
    },
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    CMDB: 'cmdb',
    CHANGE: 'change',
  },
}))

import { reactive } from 'vue'
import { shallowMount } from '@vue/test-utils'
import SupportPortalSettingsFormFields from '../support-portal-settings-form-fields.vue'

const defaultProps = {
  formData: {
    allowRequesterToCreateIncidents: false,
    allowGuestToReportRequest: false,
    allowRequesterToAccessServiceRequest: false,
    allowSelfRegistration: false,
    selfRegistrationType: 'allow_everyone',
    allowToReopenResolvedReq: false,
    allowToReopenClosedReq: false,
    resolvedGraceTimeType: 'unlimited',
    closedGraceTimeType: 'unlimited',
    requestAccessScopes: [],
  },
  resetForm: vi.fn(),
}

describe('SupportPortalSettingsFormFields', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('hasRequestModule is true when request is in availableModules', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasRequestModule).toBe(true)
  })

  it('hasServiceCatalogModule is true when service_catalog is in availableModules', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasServiceCatalogModule).toBe(true)
  })

  it('selfRegistrationTypeOptions returns two options', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.selfRegistrationTypeOptions).toHaveLength(2)
    expect(wrapper.vm.selfRegistrationTypeOptions.map((o) => o.value)).toContain('allow_everyone')
    expect(wrapper.vm.selfRegistrationTypeOptions.map((o) => o.value)).toContain('set_of_domain')
  })

  it('requestReopenTypeOptions returns unlimited and days', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    const values = wrapper.vm.requestReopenTypeOptions.map((o) => o.value)
    expect(values).toContain('unlimited')
    expect(values).toContain('days')
  })

  it('requesterTicketVisibilityOptions returns my_requests and group_requests', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    const values = wrapper.vm.requesterTicketVisibilityOptions.map((o) => o.value)
    expect(values).toContain('my_requests')
    expect(values).toContain('group_requests')
  })

  it('hasAssetModule is true when asset is in availableModules', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasAssetModule).toBe(true)
  })

  it('hasCmdbModule is true when cmdb is in availableModules', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('hasChangeModule is true when change is in availableModules', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasChangeModule).toBe(true)
  })

  it('handleAllowRequesterToCreateIncidentsChange calls resetForm when change is false', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { ...defaultProps, resetForm },
    })
    wrapper.vm.handleAllowRequesterToCreateIncidentsChange(false)
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        allowRequesterToCreateIncidents: false,
        allowGuestToReportRequest: false,
      })
    )
  })

  it('handleAllowRequesterToCreateIncidentsChange sets prop directly when change is true', () => {
    const resetForm = vi.fn()
    const formData = { ...defaultProps.formData, allowRequesterToCreateIncidents: false }
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { formData, resetForm },
    })
    wrapper.vm.handleAllowRequesterToCreateIncidentsChange(true)
    expect(formData.allowRequesterToCreateIncidents).toBe(true)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('handleAllowRequesterToAccessServiceRequestChange calls resetForm when change is false', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { ...defaultProps, resetForm },
    })
    wrapper.vm.handleAllowRequesterToAccessServiceRequestChange(false)
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        allowRequesterToAccessServiceRequest: false,
        allowGuestRequestersToRequestForService: false,
      })
    )
  })

  it('handleAllowRequesterToAccessServiceRequestChange sets prop directly when change is true', () => {
    const resetForm = vi.fn()
    const formData = { ...defaultProps.formData, allowRequesterToAccessServiceRequest: false }
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { formData, resetForm },
    })
    wrapper.vm.handleAllowRequesterToAccessServiceRequestChange(true)
    expect(formData.allowRequesterToAccessServiceRequest).toBe(true)
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('respects formData prop', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.props('formData')).toEqual(defaultProps.formData)
  })

  it('respects resetForm prop as function', () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { ...defaultProps, resetForm },
    })
    expect(typeof wrapper.props('resetForm')).toBe('function')
  })

  it('requestReopenTypeOptions has exactly 2 entries', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.requestReopenTypeOptions).toHaveLength(2)
  })

  it('requesterTicketVisibilityOptions has exactly 2 entries', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.requesterTicketVisibilityOptions).toHaveLength(2)
  })

  it('renders signature switch when hasRequestModule is true', () => {
    const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
    expect(wrapper.vm.hasRequestModule).toBe(true)
    expect(wrapper.find('#show-signature-tab-in-support-portal').exists()).toBe(true)
  })

  it('does not render signature switch when hasRequestModule is false', () => {
    mockAvailableModules = ['service_catalog', 'asset', 'cmdb', 'change']
    try {
      const wrapper = shallowMount(SupportPortalSettingsFormFields, { props: defaultProps })
      expect(wrapper.vm.hasRequestModule).toBe(false)
      expect(wrapper.find('#show-signature-tab-in-support-portal').exists()).toBe(false)
    } finally {
      mockAvailableModules = ['request', 'service_catalog', 'asset', 'cmdb', 'change']
    }
  })

  it('toggling signature switch updates allowRequesterToAccestTicketSignatureTab in formData', async () => {
    const formData = {
      ...defaultProps.formData,
      allowRequesterToAccestTicketSignatureTab: false,
    }
    const wrapper = shallowMount(SupportPortalSettingsFormFields, {
      props: { ...defaultProps, formData },
    })
    const switchEl = wrapper.findComponent('[id="show-signature-tab-in-support-portal"]')
    expect(switchEl.exists()).toBe(true)
    await switchEl.vm.$emit('change', true)
    expect(formData.allowRequesterToAccestTicketSignatureTab).toBe(true)
  })

  describe('grace period default (reopen resolved/closed request)', () => {
    const mountWith = (overrides) => {
      const formData = reactive({ ...defaultProps.formData, ...overrides })
      const wrapper = shallowMount(SupportPortalSettingsFormFields, {
        props: { ...defaultProps, formData },
      })
      return { wrapper, formData }
    }

    it('defaults resolvedGraceTimeType to unlimited when the saved value is null', () => {
      const { formData } = mountWith({
        allowToReopenResolvedReq: true,
        resolvedGraceTimeType: null,
      })
      expect(formData.resolvedGraceTimeType).toBe('unlimited')
    })

    it('defaults closedGraceTimeType to unlimited when the saved value is null', () => {
      const { formData } = mountWith({
        allowToReopenClosedReq: true,
        closedGraceTimeType: null,
      })
      expect(formData.closedGraceTimeType).toBe('unlimited')
    })

    it('retains a saved days grace time type', () => {
      const { formData } = mountWith({
        allowToReopenResolvedReq: true,
        resolvedGraceTimeType: 'days',
        allowToReopenClosedReq: true,
        closedGraceTimeType: 'days',
      })
      expect(formData.resolvedGraceTimeType).toBe('days')
      expect(formData.closedGraceTimeType).toBe('days')
    })

    it('leaves the grace time type untouched while the reopen toggle is off', () => {
      const { formData } = mountWith({
        allowToReopenResolvedReq: false,
        resolvedGraceTimeType: null,
        allowToReopenClosedReq: false,
        closedGraceTimeType: null,
      })
      expect(formData.resolvedGraceTimeType).toBeNull()
      expect(formData.closedGraceTimeType).toBeNull()
    })

    it('re-applies the unlimited default when the parent swaps in a freshly saved formData', async () => {
      const { wrapper } = mountWith({
        allowToReopenResolvedReq: true,
        allowToReopenClosedReq: true,
      })
      // Mirrors the parent assigning the update response, where the server sends
      // back a null grace time type for "unlimited".
      const savedFormData = reactive({
        ...defaultProps.formData,
        allowToReopenResolvedReq: true,
        allowToReopenClosedReq: true,
        resolvedGraceTimeType: null,
        closedGraceTimeType: null,
      })
      await wrapper.setProps({ formData: savedFormData })
      expect(savedFormData.resolvedGraceTimeType).toBe('unlimited')
      expect(savedFormData.closedGraceTimeType).toBe('unlimited')
    })

    it('restores the unlimited default when the resolved toggle is disabled and enabled again', async () => {
      const { wrapper, formData } = mountWith({
        allowToReopenResolvedReq: true,
        resolvedGraceTimeType: null,
      })
      const switchEl = wrapper.findComponent('[id="allow-requester-to-reopen-resolved-request"]')
      expect(switchEl.exists()).toBe(true)
      await switchEl.vm.$emit('change', false)
      formData.resolvedGraceTimeType = null
      await switchEl.vm.$emit('change', true)
      expect(formData.allowToReopenResolvedReq).toBe(true)
      expect(formData.resolvedGraceTimeType).toBe('unlimited')
    })

    it('restores the unlimited default when the closed toggle is disabled and enabled again', async () => {
      const { wrapper, formData } = mountWith({
        allowToReopenClosedReq: true,
        closedGraceTimeType: null,
      })
      const switchEl = wrapper.findComponent('[id="allow-requester-to-reopen-closed-request"]')
      expect(switchEl.exists()).toBe(true)
      await switchEl.vm.$emit('change', false)
      formData.closedGraceTimeType = null
      await switchEl.vm.$emit('change', true)
      expect(formData.allowToReopenClosedReq).toBe(true)
      expect(formData.closedGraceTimeType).toBe('unlimited')
    })
  })
})
