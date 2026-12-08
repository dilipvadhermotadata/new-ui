import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockGetTenantPreferences = vi.fn()
const mockUpdateTenantPreferences = vi.fn()
const mockFetchTenantPreferences = vi.fn()

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
  })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn((moduleName) => ({ name: moduleName })),
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceMethods: vi.fn(() => ({
    fetchTenantPreferences: mockFetchTenantPreferences,
  })),
}))

vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...args) => mockGetTenantPreferences(...args),
  updateTenantPrefrencesApi: (...args) => mockUpdateTenantPreferences(...args),
}))

import EmailPreferenceConfig from '../email-preference-config.vue'

function mount() {
  return shallowMount(EmailPreferenceConfig)
}

describe('EmailPreferenceConfig component', () => {
  beforeEach(() => {
    mockGetTenantPreferences.mockReset().mockResolvedValue({})
    mockUpdateTenantPreferences.mockReset().mockResolvedValue({})
    mockFetchTenantPreferences.mockReset()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('has component name EmailPreferenceConfig', () => {
    expect(mount().vm.$options.name).toBe('EmailPreferenceConfig')
  })

  it('no longer renders the enable-email-to-ticket master switch', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.find('#enable-email-to-ticket').exists()).toBe(false)
  })

  it('guest switch and recipient picker are not gated by a master switch', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.find('#enable-email-to-ticket-guest').attributes()).not.toHaveProperty(
      'disabled'
    )
    expect(wrapper.find('#recipient-type-for-request-cc-user').attributes()).not.toHaveProperty(
      'disabled'
    )
  })

  it('fetches tenant preferences on mount and populates formData', async () => {
    mockGetTenantPreferences.mockResolvedValue({
      enableEmailToRequestForGuestUser: true,
      closedRequestAction: 'add_replay_to_request',
    })
    const wrapper = mount()
    await flushPromises()
    expect(mockGetTenantPreferences).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.formData.enableEmailToRequestForGuestUser).toBe(true)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('handleSubmit calls updateTenantPrefrencesApi with type "email_preference" and refetches preferences', async () => {
    const wrapper = mount()
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.vm.$.setupState.processing).toBe(true)
    await flushPromises()
    expect(mockUpdateTenantPreferences).toHaveBeenCalledWith(
      wrapper.vm.$.setupState.formData,
      'email_preference'
    )
    expect(mockFetchTenantPreferences).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('re-fetches preferences when update fails', async () => {
    mockUpdateTenantPreferences.mockRejectedValueOnce(new Error('save failed'))
    const wrapper = mount()
    await flushPromises()
    mockGetTenantPreferences.mockClear()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(mockGetTenantPreferences).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('exposes closedRequestActionOptions mapped to the backend enum values', () => {
    const wrapper = mount()
    const values = wrapper.vm.$.setupState.closedRequestActionOptions.map((o) => o.value)
    expect(values).toEqual([
      'add_replay_to_request',
      'reopen_and_add_replay_to_request',
      'create_new_request',
    ])
  })

  it('exposes emailReplyPreferenceOptions mapped to the backend enum values', () => {
    const wrapper = mount()
    const values = wrapper.vm.$.setupState.emailReplyPreferenceOptions.map((o) => o.value)
    expect(values).toEqual(['add_reply_mail_as_collaboration', 'add_reply_mail_as_reply'])
  })

  it('exposes recipientTypeOptions mapped to the backend key values', () => {
    const wrapper = mount()
    const keys = wrapper.vm.$.setupState.recipientTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['To User', 'CC User'])
  })
})
