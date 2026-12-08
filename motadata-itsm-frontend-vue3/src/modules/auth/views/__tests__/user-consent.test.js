import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockGetUserConsentApi = vi.hoisted(() => vi.fn())
const mockUpdateUserProfileApi = vi.hoisted(() => vi.fn())
const mockLogout = vi.hoisted(() => vi.fn())
const mockEmitter = vi.hoisted(() => ({ emit: vi.fn() }))
const mockUser = vi.hoisted(() => ({
  value: { id: 1, userType: 'technician', consentAcceptedTime: 0, superAdminRole: false },
}))

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    accessToken: { value: 'mock-access-token' },
    publicAccessToken: { value: 'mock-public-token' },
    user: mockUser,
  }),
  useAuthMethods: () => ({
    logout: mockLogout,
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    isSetupCompleted: { value: true },
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({
    mspPortal: { value: false },
  }),
}))

vi.mock('@state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: { value: { name: 'Test Portal' } },
    motadataCompanyLogo: { value: '/logo.png' },
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn((m) => ({ name: m })),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@modules/organization/privacy-setting-api', () => ({
  getUserConsentApi: mockGetUserConsentApi,
}))

vi.mock('@modules/users/users-api', () => ({
  updateUserProfileApi: mockUpdateUserProfileApi,
}))

vi.mock('@utils/emitter', () => ({ default: mockEmitter }))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => 1700000000000 }),
}))

vi.mock('../../components/bg.vue', () => ({ default: { template: '<div />' } }))

import UserConsent from '../user-consent.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout'],
  },
  FlotoFormItem: { template: '<div><slot /></div>', props: ['modelValue', 'rules'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'variant', 'disabled'],
  },
  MCheckbox: { template: '<input type="checkbox" />', props: ['modelValue', 'checked'] },
  Background: { template: '<div />' },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('user-consent.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUser.value = {
      id: 1,
      userType: 'technician',
      consentAcceptedTime: 0,
      superAdminRole: false,
    }
    mockGetUserConsentApi.mockResolvedValue({
      enabled: true,
      enforceConsentOnUpdate: false,
      consentType: 'url',
      consentURL: 'https://privacy.example.com',
    })
    mockUpdateUserProfileApi.mockResolvedValue({})
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('displays branding name in heading', () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    const h2 = wrapper.find('h2')
    expect(h2.exists()).toBe(true)
  })

  it('displays privacy policy text', () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    expect(wrapper.text()).toContain('Privacy Policy')
  })

  it('displays continue and cancel buttons', () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    expect(wrapper.text()).toContain('continue')
    expect(wrapper.text()).toContain('cancel')
  })

  it('calls getUserConsentApi on mount', async () => {
    shallowMount(UserConsent, mountOptions)
    await flushPromises()
    expect(mockGetUserConsentApi).toHaveBeenCalled()
  })

  it('redirects to dashboard when consent is not enabled', async () => {
    mockGetUserConsentApi.mockResolvedValue({ enabled: false })
    shallowMount(UserConsent, mountOptions)
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'dashboard' })
  })

  it('redirects when consent already accepted and no enforce on update', async () => {
    mockUser.value = {
      id: 1,
      userType: 'technician',
      consentAcceptedTime: 999,
      superAdminRole: false,
    }
    mockGetUserConsentApi.mockResolvedValue({ enabled: true, enforceConsentOnUpdate: false })
    shallowMount(UserConsent, mountOptions)
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalled()
  })

  it('calls updateUserProfileApi on form submit when agreed', async () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    await flushPromises()
    wrapper.vm.aggreed = true
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockUpdateUserProfileApi).toHaveBeenCalledWith(
      'technician',
      expect.objectContaining({ id: 1, consentAcceptedTime: 1700000000000 }),
      undefined,
      false
    )
  })

  it('redirects after successful consent acceptance', async () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    await flushPromises()
    wrapper.vm.aggreed = true
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockRouter.replace).toHaveBeenCalled()
  })

  it('does not call API when not agreed', async () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    await flushPromises()
    wrapper.vm.aggreed = false
    await wrapper.find('form').trigger('submit')
    await flushPromises()
    expect(mockUpdateUserProfileApi).not.toHaveBeenCalled()
  })

  it('calls logout and emits event on cancel', async () => {
    const wrapper = shallowMount(UserConsent, mountOptions)
    await flushPromises()
    wrapper.vm.performLogout()
    expect(mockLogout).toHaveBeenCalled()
    expect(mockEmitter.emit).toHaveBeenCalledWith('auth:logout', expect.any(Object))
    expect(mockRouter.replace).toHaveBeenCalledWith({ name: 'support-portal' })
  })

  it('sets document title', () => {
    shallowMount(UserConsent, mountOptions)
    expect(document.title).toBe('user_consent')
  })
})
