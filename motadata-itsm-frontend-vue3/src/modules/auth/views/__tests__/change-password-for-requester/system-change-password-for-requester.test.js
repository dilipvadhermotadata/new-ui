import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockChangePasswordForRequesteApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockSuccessNotification = vi.hoisted(() => vi.fn())
const mockSetTwoFactorAuthToken = vi.hoisted(() => vi.fn())
const mockGetTenantPrefrencesApi = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ showPassword: false })
)

// Encode a fake token
const fakeTokenJson = { access_token: 'fake-access-token-123' }
const fakeEncryptedToken = btoa(JSON.stringify(fakeTokenJson))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@modules/auth/auth-api', () => ({
  changePasswordForRequesteApi: mockChangePasswordForRequesteApi,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
  }),
}))

vi.mock('@state/auth/authStore', () => ({
  useAuthStore: () => ({
    twoFactorAuthToken: fakeEncryptedToken,
    setTwoFactorAuthToken: mockSetTwoFactorAuthToken,
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: mockSuccessNotification,
    errorNotification: vi.fn(),
  }),
}))

vi.mock('@state/preference/api', () => ({
  getTenantPreferenceApi: mockGetTenantPrefrencesApi,
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/_base-form.vue', () => ({
  default: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
}))
vi.mock('@components/_base-app-link.vue', () => ({
  default: { template: '<a><slot /></a>', props: ['to'] },
}))
vi.mock('@components/password-input.vue', () => ({
  default: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}))

import SystemChangePasswordForRequester from '../../change-password-for-requester/system-change-password-for-requester.vue'

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: {
    template: '<button @click="$emit(\'click\')"><slot /></button>',
    props: ['loading', 'type', 'disabled'],
  },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: {
    template: '<div class="m-alert"><slot /></div>',
    props: ['type', 'closable', 'showIcon', 'banner'],
  },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  PasswordInput: {
    template: '<div />',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules'],
  },
}

const mountComponent = () => {
  return mount(SystemChangePasswordForRequester, {
    global: { stubs: globalStubs },
  })
}

describe('SystemChangePasswordForRequester', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockGetTenantPrefrencesApi.mockResolvedValue({ showPassword: false })
    mockChangePasswordForRequesteApi.mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors after tenant prefs load', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('fetches tenant preferences on mount via .then()', async () => {
    mountComponent()
    await flushPromises()
    expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
  })

  it('displays change_password heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('change_password')
  })

  it('calls changePasswordForRequesteApi on form submit', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'oldPass',
      password: 'newPass123!',
      confirmPassword: 'newPass123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockChangePasswordForRequesteApi).toHaveBeenCalledWith(
      {
        currentPassword: 'oldPass',
        password: 'newPass123!',
        confirmPassword: 'newPass123!',
      },
      'fake-access-token-123'
    )
  })

  it('clears two factor auth token on success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'old',
      password: 'new123!',
      confirmPassword: 'new123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockSetTwoFactorAuthToken).toHaveBeenCalledWith(null)
  })

  it('shows success notification on successful password change', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'old',
      password: 'new123!',
      confirmPassword: 'new123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockSuccessNotification).toHaveBeenCalled()
  })

  it('redirects to login after success with setTimeout', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'old',
      password: 'new123!',
      confirmPassword: 'new123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    // The component uses setTimeout(300) for redirect
    vi.advanceTimersByTime(300)
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error message when API call fails', async () => {
    mockChangePasswordForRequesteApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'Old password incorrect' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'wrong',
      password: 'new123!',
      confirmPassword: 'new123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.changePasswordError).toBe('Old password incorrect')
    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('stays in loading state while tenant prefs have not resolved', async () => {
    // Use a never-settling promise so loading stays true
    mockGetTenantPrefrencesApi.mockReturnValueOnce(new Promise(() => {}))

    const wrapper = mountComponent()
    await flushPromises()

    expect(wrapper.vm.loading).toBe(true)
  })

  it('sets inProgress to false in finally block', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.data = {
      currentPassword: 'old',
      password: 'new123!',
      confirmPassword: 'new123!',
    }

    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.inProgress).toBe(false)
  })
})
