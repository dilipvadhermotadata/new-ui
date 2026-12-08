import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// --- hoisted mocks ---
const mockRouter = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }))
const mockRoute = vi.hoisted(() => ({ query: {}, params: {}, meta: {}, name: '' }))
const mockForgotPasswordApi = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const mockSuccessNotification = vi.hoisted(() => vi.fn())
const mockLoginMethod = vi.hoisted(() => ({ value: 'email_and_logon_name' }))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  useRoute: () => mockRoute,
}))

vi.mock('@modules/auth/auth-api', () => ({
  forgotPasswordApi: mockForgotPasswordApi,
}))

vi.mock('@state/branding', () => ({
  useBrandingStore: () => ({
    branding: { name: 'Test', pagesCustomization: [] },
    logo: '/images/default-logo.png',
    fetch: vi.fn().mockResolvedValue({}),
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

vi.mock('@state/user-security-config', () => ({
  useUserSecurityConfigStore: () => ({
    loginMethod: mockLoginMethod.value,
  }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    setCurrentModule: vi.fn(),
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))

vi.mock('@modules/auth/components/bg.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/_base-form.vue', () => ({
  default: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
}))
vi.mock('@components/_base-form-item.vue', () => ({
  default: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
}))
vi.mock('@components/_base-app-link.vue', () => ({
  default: { template: '<a><slot /></a>', props: ['to'] },
}))
vi.mock('@components/captcha/captcha.vue', () => ({
  default: { template: '<div />', props: ['modelValue', 'action'] },
}))

import SystemForgotPassword from '../../forgot-password/system-forgot-password.vue'

const globalStubs = {
  MRow: { template: '<div><slot /></div>', props: ['align', 'justify', 'gutter'] },
  MCol: { template: '<div><slot /></div>', props: ['size'] },
  MCard: { template: '<div><slot /></div>', props: ['bordered'] },
  MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>', props: ['loading', 'type', 'disabled'] },
  MIcon: { template: '<i />', props: ['name'] },
  MAlert: { template: '<div class="m-alert"><slot /></div>', props: ['type', 'closable', 'showIcon', 'banner'] },
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoForm: {
    template: '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
    props: ['layout', 'id', 'name'],
  },
  FlotoFormItem: {
    template: '<div><slot /></div>',
    props: ['modelValue', 'rules', 'validationLabel', 'placeholder'],
  },
}

const mountComponent = () => {
  return mount(SystemForgotPassword, {
    global: { stubs: globalStubs },
  })
}

describe('SystemForgotPassword', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockLoginMethod.value = 'email_and_logon_name'
  })

  it('renders without errors after mount', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('shows the forgot_password heading', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('forgot_password')
  })

  it('calls forgotPasswordApi on form submit and redirects on success', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.email = 'user@test.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockForgotPasswordApi).toHaveBeenCalledWith('user@test.com', {})
    expect(mockSuccessNotification).toHaveBeenCalled()
    expect(mockRouter.push).toHaveBeenCalledWith({ name: 'auth.login' })
  })

  it('shows error alert when API call fails', async () => {
    mockForgotPasswordApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'User not found' } },
    })

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.email = 'bad@test.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.forgotPasswordError).toBe('User not found')
    expect(wrapper.vm.inProgress).toBe(false)
  })

  it('increments captchaRenderCount on error to refresh captcha', async () => {
    mockForgotPasswordApi.mockRejectedValueOnce({
      response: { data: { userMessage: 'fail' } },
    })

    const wrapper = mountComponent()
    await flushPromises()
    const before = wrapper.vm.captchaRenderCount

    wrapper.vm.email = 'x@x.com'
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.captchaRenderCount).toBe(before + 1)
  })

  it('includes captcha token in API call when present', async () => {
    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.email = 'a@b.com'
    wrapper.vm.captcha = { token: 'tok123', captcha: 'cap456' }
    await wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(mockForgotPasswordApi).toHaveBeenCalledWith('a@b.com', {
      token: 'tok123',
      captcha: 'cap456',
    })
  })

  it('sets inProgress to true during submission', async () => {
    mockForgotPasswordApi.mockReturnValueOnce(new Promise(() => {}))

    const wrapper = mountComponent()
    await flushPromises()

    wrapper.vm.email = 'a@b.com'
    wrapper.find('form').trigger('submit')
    await flushPromises()

    expect(wrapper.vm.inProgress).toBe(true)
  })

  it('displays submit button text', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.text()).toContain('submit')
  })
})
