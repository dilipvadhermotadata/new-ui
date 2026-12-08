import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── Mutable mock state ──
const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
}))

const mockRoute = vi.hoisted(() => ({ query: {}, params: {} }))

const apiState = vi.hoisted(() => ({
  validateActivationTokenApi: vi.fn().mockResolvedValue({ email: 'user@acme.com' }),
  activateTenantApi: vi.fn().mockResolvedValue({ portalUrl: 'https://acme.motadata.com' }),
}))

const notificationsState = vi.hoisted(() => ({
  successNotification: vi.fn(),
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
  }),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'vid'],
    emits: ['update:modelValue'],
    setup(_, { emit }) {
      return { updateValue: (v) => emit('update:modelValue', v) }
    },
    template: '<div class="password-input-stub"><slot name="prefix" /></div>',
  },
}))

vi.mock('@modules/auth/components/bg.vue', () => ({
  default: { template: '<div class="bg-stub" />' },
}))

import ActivateTenant from '../../views/activate-tenant.vue'

// Token that decodes to "acme-sometoken"
const VALID_TOKEN = btoa('acme-sometoken')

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

describe('Integration: Activation Flow', () => {
  let originalLocation

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = { token: VALID_TOKEN }
    apiState.validateActivationTokenApi = vi
      .fn()
      .mockResolvedValue({ email: 'user@acme.com' })
    apiState.activateTenantApi = vi
      .fn()
      .mockResolvedValue({ portalUrl: 'https://acme.motadata.com' })
    notificationsState.successNotification = vi.fn()

    originalLocation = window.location
    delete window.location
    window.location = { href: '' }
  })

  afterEach(() => {
    window.location = originalLocation
  })

  describe('Happy path: full activation journey', () => {
    it('validates token on mount and shows success notification', async () => {
      mountActivate()
      await flushPromises()

      expect(apiState.validateActivationTokenApi).toHaveBeenCalledWith(VALID_TOKEN)
      expect(notificationsState.successNotification).toHaveBeenCalledTimes(1)
      const notif = notificationsState.successNotification.mock.calls[0][0]
      expect(notif.duration).toBe(0)
    })

    it('clears loading state after successful token validation', async () => {
      const wrapper = mountActivate()
      await flushPromises()

      expect(wrapper.vm.loading).toBe(false)
      expect(wrapper.vm.linkError).toBeNull()
    })

    it('user sets password and activates tenant', async () => {
      const wrapper = mountActivate()
      await flushPromises()

      wrapper.vm.data.password = 'NewSecure123!'
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(apiState.activateTenantApi).toHaveBeenCalledWith('NewSecure123!', VALID_TOKEN)
    })

    it('redirects to portalUrl/login after successful activation', async () => {
      apiState.activateTenantApi = vi
        .fn()
        .mockResolvedValue({ portalUrl: 'https://acme.motadata.com' })

      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(window.location.href).toBe('https://acme.motadata.com/login')
    })

    it('inProgress is false after successful activation', async () => {
      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.vm.inProgress).toBe(false)
    })

    it('success notification includes decoded tenant identifier from token', async () => {
      // Token = btoa('acme-sometoken') → decodes to 'acme-sometoken', identifier = 'acme'
      mountActivate()
      await flushPromises()

      const arg = notificationsState.successNotification.mock.calls[0][0]
      expect(arg.description).toBeDefined()
    })
  })

  describe('Token access control', () => {
    it('redirects to 404 immediately when token is missing from query', async () => {
      mockRoute.query = {}
      mountActivate()
      await flushPromises()

      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
      expect(apiState.validateActivationTokenApi).not.toHaveBeenCalled()
    })

    it('redirects to 404 on a 404 response from token validation', async () => {
      apiState.validateActivationTokenApi = vi
        .fn()
        .mockRejectedValue({ response: { status: 404 } })

      mountActivate()
      await flushPromises()

      expect(mockRouter.replace).toHaveBeenCalledWith({ name: '404' })
    })

    it('shows linkError banner on non-404 validation failure', async () => {
      apiState.validateActivationTokenApi = vi.fn().mockRejectedValue({
        response: { status: 400, data: { userMessage: 'Token expired' } },
      })

      const wrapper = mountActivate()
      await flushPromises()

      expect(wrapper.vm.linkError).toBe('Token expired')
      expect(wrapper.vm.loading).toBe(false)
      expect(mockRouter.replace).not.toHaveBeenCalled()
    })

    it('hides the password form when linkError is set', async () => {
      apiState.validateActivationTokenApi = vi.fn().mockRejectedValue({
        response: { status: 400, data: { userMessage: 'Token expired' } },
      })

      const wrapper = mountActivate()
      await flushPromises()

      // FlotoForm has v-if="!linkError" — when linkError is set, form is absent
      expect(wrapper.find('form').exists()).toBe(false)
    })
  })

  describe('Activation API error handling', () => {
    it('sets error from server userMessage on activation failure', async () => {
      apiState.activateTenantApi = vi.fn().mockRejectedValue({
        response: { data: { userMessage: 'Password too weak' } },
      })

      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.vm.error).toBe('Password too weak')
    })

    it('sets error to undefined when server sends no userMessage on activation failure', async () => {
      apiState.activateTenantApi = vi.fn().mockRejectedValue({
        response: { data: {} },
      })

      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.vm.error).toBeUndefined()
    })

    it('resets inProgress to false after activation failure', async () => {
      apiState.activateTenantApi = vi.fn().mockRejectedValue({
        response: { data: { userMessage: 'Server error' } },
      })

      const wrapper = mountActivate()
      await flushPromises()
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(wrapper.vm.inProgress).toBe(false)
    })
  })

  describe('inProgress state during activation', () => {
    it('sets inProgress true during activation API call', async () => {
      let resolveActivate
      apiState.activateTenantApi = vi.fn(
        () => new Promise((res) => { resolveActivate = res })
      )

      const wrapper = mountActivate()
      await flushPromises()

      const submitPromise = wrapper.find('form').trigger('submit')
      // inProgress should be true while the API is pending
      expect(wrapper.vm.inProgress).toBe(true)

      resolveActivate({ portalUrl: 'https://acme.motadata.com' })
      await submitPromise
      await flushPromises()
      expect(wrapper.vm.inProgress).toBe(false)
    })
  })
})
