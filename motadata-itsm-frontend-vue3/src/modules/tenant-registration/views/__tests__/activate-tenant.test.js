import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// Hoisted mock state
const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({
  query: {},
  params: {},
}))

const apiState = vi.hoisted(() => ({
  validateActivationTokenApi: vi.fn().mockResolvedValue({ email: 'tester@motadata.com' }),
  activateTenantApi: vi.fn().mockResolvedValue({ portalUrl: 'https://portal.test' }),
}))

const notificationsState = vi.hoisted(() => ({
  successNotification: vi.fn(),
  errorNotification: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  useRouter: () => mockRouter,
}))

vi.mock('../../tenant-registration-api', () => ({
  validateActivationTokenApi: (...args) => apiState.validateActivationTokenApi(...args),
  activateTenantApi: (...args) => apiState.activateTenantApi(...args),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: notificationsState.successNotification,
    errorNotification: notificationsState.errorNotification,
  }),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    template: '<div class="password-input-stub"><slot name="prefix" /></div>',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'vid'],
  },
}))

vi.mock('@modules/auth/components/bg.vue', () => ({
  default: { template: '<div class="bg-stub" />' },
}))

import ActivateTenant from '../activate-tenant.vue'

const VALID_TOKEN = btoa('apolo-some-extra-bits')

const mountActivate = () =>
  mount(ActivateTenant, {
    global: {
      stubs: {
        FlotoForm: {
          template:
            '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          props: ['layout'],
        },
        FlotoContentLoader: {
          template: '<div class="content-loader-stub"><slot /></div>',
          props: ['loading'],
        },
      },
    },
  })

describe('tenant-registration views/activate-tenant.vue', () => {
  let originalLocation

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { token: VALID_TOKEN }
    apiState.validateActivationTokenApi = vi
      .fn()
      .mockResolvedValue({ email: 'tester@motadata.com' })
    apiState.activateTenantApi = vi.fn().mockResolvedValue({ portalUrl: 'https://portal.test' })

    originalLocation = window.location
    delete window.location
    window.location = { href: '' }
  })

  afterEach(() => {
    window.location = originalLocation
  })

  it('renders without errors', () => {
    const wrapper = mountActivate()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders two PasswordInput stubs (password + confirm)', () => {
    const wrapper = mountActivate()
    expect(wrapper.findAll('.password-input-stub')).toHaveLength(2)
  })

  describe('mount with no token', () => {
    it('redirects to 404 immediately', async () => {
      mockRoute.query = {}
      mountActivate()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
      expect(apiState.validateActivationTokenApi).not.toHaveBeenCalled()
    })
  })

  describe('mount with valid token', () => {
    it('calls validateActivationTokenApi with the query token', async () => {
      mountActivate()
      await flushPromises()
      expect(apiState.validateActivationTokenApi).toHaveBeenCalledWith(VALID_TOKEN)
    })

    it('shows success notification with decoded identifier', async () => {
      mountActivate()
      await flushPromises()
      expect(notificationsState.successNotification).toHaveBeenCalledTimes(1)
      const arg = notificationsState.successNotification.mock.calls[0][0]
      expect(arg.description).toBeDefined()
      expect(arg.duration).toBe(0)
    })

    it('clears loading once validation resolves', async () => {
      const wrapper = mountActivate()
      await flushPromises()
      expect(wrapper.vm.loading).toBe(false)
    })

    it('does not set linkError on a successful validation', async () => {
      const wrapper = mountActivate()
      await flushPromises()
      expect(wrapper.vm.linkError).toBeNull()
    })
  })

  describe('mount with invalid token', () => {
    it('redirects to 404 on a 404 response', async () => {
      apiState.validateActivationTokenApi = vi
        .fn()
        .mockRejectedValueOnce({ response: { status: 404 } })
      mountActivate()
      await flushPromises()
      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('sets linkError on a non-404 response', async () => {
      apiState.validateActivationTokenApi = vi.fn().mockRejectedValueOnce({
        response: { status: 400, data: { userMessage: 'Token expired' } },
      })
      const wrapper = mountActivate()
      await flushPromises()
      expect(wrapper.vm.linkError).toBe('Token expired')
      expect(wrapper.vm.loading).toBe(false)
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('keeps linkError undefined when userMessage is missing on non-404', async () => {
      apiState.validateActivationTokenApi = vi.fn().mockRejectedValueOnce({
        response: { status: 500 },
      })
      const wrapper = mountActivate()
      await flushPromises()
      expect(wrapper.vm.linkError).toBeUndefined()
      expect(wrapper.vm.loading).toBe(false)
    })
  })

  describe('activateTenant', () => {
    it('calls activateTenantApi with password and the token from query', async () => {
      const wrapper = mountActivate()
      await flushPromises()
      wrapper.vm.data.password = 'newPass123'
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(apiState.activateTenantApi).toHaveBeenCalledWith('newPass123', VALID_TOKEN)
    })

    it('redirects to portalUrl/login on success', async () => {
      apiState.activateTenantApi = vi
        .fn()
        .mockResolvedValue({ portalUrl: 'https://tenant.motadata.test' })
      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(window.location.href).toBe('https://tenant.motadata.test/login')
    })

    it('sets error from response.data.userMessage on failure', async () => {
      apiState.activateTenantApi = vi.fn().mockRejectedValue({
        response: { data: { userMessage: 'Activation failed' } },
      })
      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(wrapper.vm.error).toBe('Activation failed')
    })

    it('resets inProgress regardless of outcome', async () => {
      apiState.activateTenantApi = vi.fn().mockRejectedValue({
        response: { data: { userMessage: 'fail' } },
      })
      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()
      expect(wrapper.vm.inProgress).toBe(false)
    })
  })
})

/**
 * The two password v-models and the MAlert message/description slots, which the
 * global MAlert stub never renders.
 */
describe('tenant-registration activate-tenant fields and alert slots', () => {
  const alertStub = {
    name: 'MAlert',
    props: {
      type: { type: String, default: '' },
      banner: { type: Boolean, default: false },
      closable: { type: Boolean, default: true },
    },
    template:
      '<div class="alert"><div class="am"><slot name="message" /></div><div class="ad"><slot name="description" /></div><slot /></div>',
  }

  const mountWithAlert = () =>
    mount(ActivateTenant, {
      global: {
        stubs: {
          FlotoForm: {
            template:
              '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
            props: ['layout'],
          },
          FlotoContentLoader: {
            template: '<div class="content-loader-stub"><slot /></div>',
            props: ['loading'],
          },
          MAlert: alertStub,
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { token: VALID_TOKEN }
    apiState.validateActivationTokenApi = vi
      .fn()
      .mockResolvedValue({ email: 'tester@motadata.com' })
    apiState.activateTenantApi = vi.fn().mockResolvedValue({ portalUrl: 'https://portal.test' })
  })

  it('updates data.password from the password field v-model', async () => {
    const wrapper = mountWithAlert()
    await flushPromises()

    await wrapper
      .findAllComponents({ name: 'PasswordInput' })[0]
      .vm.$emit('update:modelValue', 'Sup3rSecret!')

    expect(wrapper.vm.$.setupState.data.password).toBe('Sup3rSecret!')
  })

  it('updates data.confirmPassword from the confirm field v-model', async () => {
    const wrapper = mountWithAlert()
    await flushPromises()

    await wrapper
      .findAllComponents({ name: 'PasswordInput' })[1]
      .vm.$emit('update:modelValue', 'Sup3rSecret!')

    expect(wrapper.vm.$.setupState.data.confirmPassword).toBe('Sup3rSecret!')
  })

  it('shows no alert while the activation link is valid', async () => {
    const wrapper = mountWithAlert()
    await flushPromises()

    expect(wrapper.findComponent({ name: 'MAlert' }).exists()).toBe(false)
    expect(wrapper.find('h2').exists()).toBe(true)
  })

  it('renders a submit error in both the alert message and description slots', async () => {
    const wrapper = mountWithAlert()
    await flushPromises()

    wrapper.vm.$.setupState.error = 'Activation failed'
    await wrapper.vm.$nextTick()

    const alert = wrapper.findComponent({ name: 'MAlert' })
    expect(alert.find('.am').text()).toBe('error')
    expect(alert.find('.ad').text()).toBe('Activation failed')
    // a submit error is a banner; a dead link is not
    expect(alert.props('banner')).toBe(true)
    expect(alert.props('type')).toBe('error')
  })

  it('renders a dead-link error as a non-banner alert and hides the form', async () => {
    apiState.validateActivationTokenApi = vi.fn().mockRejectedValue({
      response: { status: 400, data: { userMessage: 'Link expired' } },
    })
    const wrapper = mountWithAlert()
    await flushPromises()

    const alert = wrapper.findComponent({ name: 'MAlert' })
    expect(alert.find('.ad').text()).toBe('Link expired')
    expect(alert.props('banner')).toBe(false)
    expect(wrapper.find('form').exists()).toBe(false)
    expect(wrapper.find('h2').exists()).toBe(false)
  })
})
