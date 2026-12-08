import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

// ── Hoisted mock state ──────────────────────────────────────────────────
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockGetEnrollMfaApi = vi.hoisted(() => vi.fn())
const mockValidateMultiFactorAuthApi = vi.hoisted(() => vi.fn())
const mockGenerateQrCode = vi.hoisted(() => vi.fn())
const mockCopyToClipboard = vi.hoisted(() => vi.fn())
const mockGetDecryptedPassword = vi.hoisted(() => vi.fn())
const mockAttachmentDownloadApi = vi.hoisted(() => vi.fn())
const mockIsPortalLogin = vi.hoisted(() => vi.fn(() => false))

// ── Module mocks ────────────────────────────────────────────────────────
vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: {
      name: 'ITSM Portal',
      loginScreenPreference: 'combined_login_screen',
      customerPortalTitle: 'CP',
      technicianPortalTitle: 'TP',
      pagesCustomization: [],
    },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => ({}),
}))

vi.mock('@utils/auth', () => ({ isPortalLogin: mockIsPortalLogin }))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    twoFactorAuthToken: { value: btoa(JSON.stringify({ access_token: 'mock-token' })) },
    branding: { value: {} },
  }),
  useAuthMethods: () => ({
    setToken: vi.fn(),
    changeLoginType: vi.fn(),
    setTwoFactorAuthToken: vi.fn(),
    refreshUser: vi.fn().mockResolvedValue(null),
    logout: vi.fn(),
  }),
}))

vi.mock('@state/preference/helpers', () => ({
  usePreferenceMethods: () => ({
    fetchTenantPreferences: vi.fn(),
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@composables/useCurrentModule', () => ({
  useCurrentModule: () => ({}),
}))

vi.mock('@src/modules/auth/auth-api', () => ({
  getEnrollMfaApi: mockGetEnrollMfaApi,
  validateMultiFactorAuthApi: mockValidateMultiFactorAuthApi,
}))

vi.mock('@utils/qrcode', () => ({
  generateQrCodeForAssetUsingQrData: mockGenerateQrCode,
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: mockCopyToClipboard,
}))

vi.mock('@utils/password', () => ({
  getDecryptedPassword: mockGetDecryptedPassword,
}))

vi.mock('@data/attachment', () => ({
  attachmentDownloadApi: mockAttachmentDownloadApi,
}))

vi.mock('lodash/chunk', () => ({
  default: (arr, n) => {
    const result = []
    for (let i = 0; i < arr.length; i += n) result.push(arr.slice(i, i + n))
    return result
  },
}))

vi.mock('@src/modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}))

import MultiFactorAuthEnroll from '../multi-factor-auth-enroll.vue'

// ── Stubs ───────────────────────────────────────────────────────────────
const globalStubs = {
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'variant'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'banner'],
  },
  MInput: { template: '<div><slot name="addonAfter" /></div>', props: ['value', 'id'] },
  MCollapse: { template: '<div><slot /></div>', props: ['bordered', 'accordion'] },
  MCollapsePanel: { template: '<div><slot /><slot name="header" /></div>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MCheckbox: { template: '<input type="checkbox" />', props: ['modelValue', 'checked'] },
  Background: { template: '<div />' },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}

const mountOptions = { global: { stubs: globalStubs } }

describe('multi-factor-auth-enroll.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetDecryptedPassword.mockImplementation((v) => v || 'decrypted')
    mockGetEnrollMfaApi.mockResolvedValue({ mfaSecretCode: 'SECRET', mfaQrCode: 'QRDATA' })
    mockGenerateQrCode.mockResolvedValue('data:image/png;base64,qrcode')
    mockValidateMultiFactorAuthApi.mockResolvedValue({})
    mockAttachmentDownloadApi.mockResolvedValue({})
  })

  it('downloads recovery codes from the plain analytics path for a technician', async () => {
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    await wrapper.vm.handleDownload()
    expect(mockAttachmentDownloadApi.mock.calls[0][0]).toBe(
      'analytics/download/user/mfarecoverycode'
    )
  })

  it('downloads recovery codes from the cportal analytics twin on the support portal', async () => {
    mockIsPortalLogin.mockReturnValue(true)
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    await wrapper.vm.handleDownload()
    expect(mockAttachmentDownloadApi.mock.calls[0][0]).toBe(
      'analytics/cportal/download/user/mfarecoverycode'
    )
    mockIsPortalLogin.mockReturnValue(false)
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    expect(wrapper.exists()).toBe(true)
  })

  it('calls enrollMfa on mount', async () => {
    shallowMount(MultiFactorAuthEnroll, mountOptions)
    await flushPromises()
    expect(mockGetEnrollMfaApi).toHaveBeenCalledWith('mock-token')
  })

  it('displays setup steps', () => {
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    expect(wrapper.text()).toContain('Setup Two-factor Authentication')
    expect(wrapper.text()).toContain('Step 1')
    expect(wrapper.text()).toContain('Step 2')
    expect(wrapper.text()).toContain('Step 3')
  })

  it('generates QR code after enrollMfa succeeds', async () => {
    shallowMount(MultiFactorAuthEnroll, mountOptions)
    await flushPromises()
    expect(mockGenerateQrCode).toHaveBeenCalled()
  })

  it('redirects to login when verify succeeds without recovery codes', async () => {
    mockValidateMultiFactorAuthApi.mockResolvedValue({})
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    await flushPromises()
    // Trigger the enroll form submit
    const forms = wrapper.findAll('form')
    const enrollForm = forms[forms.length - 1]
    await enrollForm.trigger('submit')
    await flushPromises()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows recovery codes after verify succeeds with recovery codes', async () => {
    mockValidateMultiFactorAuthApi.mockResolvedValue({
      mfaRecoveryCode: ['code1', 'code2', 'code3', 'code4'],
    })
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    await flushPromises()
    const forms = wrapper.findAll('form')
    const enrollForm = forms[forms.length - 1]
    await enrollForm.trigger('submit')
    await flushPromises()
    expect(wrapper.text()).toContain('Recovery Codes')
    expect(wrapper.text()).toContain('code1')
  })

  it('copies secret code to clipboard when clicking copy icon', async () => {
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    await flushPromises()
    wrapper.vm.clickMfaSecretCode()
    expect(mockCopyToClipboard).toHaveBeenCalled()
  })

  // The branding-name heading (`<h2>{{ branding.name }}</h2>`) was removed from
  // the template (it is now commented out), so the enroll screen no longer renders
  // the branding name. The rebranded screen shows the hardcoded MFA setup heading.
  it('displays the MFA setup heading', () => {
    const wrapper = shallowMount(MultiFactorAuthEnroll, mountOptions)
    expect(wrapper.text()).toContain('Setup Two-factor Authentication')
  })

  it('sets document title on mount', () => {
    shallowMount(MultiFactorAuthEnroll, mountOptions)
    expect(document.title).toBe('login')
  })
})
