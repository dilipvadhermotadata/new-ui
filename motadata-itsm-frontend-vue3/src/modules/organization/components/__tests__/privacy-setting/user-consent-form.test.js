import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))

const mockGetUserConsentApi = vi
  .fn()
  .mockResolvedValue({ enabled: true, consentType: 'url', consentURL: 'https://example.com' })
const mockUpdateUserConsentApi = vi
  .fn()
  .mockResolvedValue({ enabled: true, consentType: 'url', consentURL: 'https://updated.com' })

vi.mock('../../../privacy-setting-api', () => ({
  getUserConsentApi: (...a) => mockGetUserConsentApi(...a),
  updateUserConsentApi: (...a) => mockUpdateUserConsentApi(...a),
}))

import UserConsentForm from '../../privacy-setting/user-consent-form.vue'

function mount() {
  return shallowMount(UserConsentForm)
}

describe('UserConsentForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('calls getUserConsentApi on setup', async () => {
    mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockGetUserConsentApi).toHaveBeenCalled()
  })

  it('populates formData from getUserConsentApi response', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.formData.enabled).toBe(true)
    expect(wrapper.vm.formData.consentType).toBe('url')
  })

  it('consentTypeOptions has url and attachment', () => {
    const wrapper = mount()
    const values = wrapper.vm.consentTypeOptions.map((o) => o.value)
    expect(values).toContain('url')
    expect(values).toContain('attachment')
  })

  it('handleSubmit calls updateUserConsentApi', async () => {
    const wrapper = mount()
    await new Promise((r) => setTimeout(r, 0))
    wrapper.vm.handleSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(mockUpdateUserConsentApi).toHaveBeenCalled()
  })
})
