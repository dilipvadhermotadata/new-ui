import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ── Mutable mock state (vi.hoisted ensures they're available before imports) ──
const mockRouter = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  resolve: vi.fn(() => ({ href: '/login' })),
}))

const timezoneState = vi.hoisted(() => ({
  options: [{ key: 'UTC' }, { key: 'America/New_York' }, { key: 'Asia/Kolkata' }],
  fetchImpl: vi.fn().mockResolvedValue(undefined),
}))

const momentState = vi.hoisted(() => ({ guess: vi.fn(() => 'UTC') }))

const apiState = vi.hoisted(() => ({
  registerTenantApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('vue-router', () => ({
  useRouter: () => mockRouter,
  RouterView: { template: '<div />' },
  RouterLink: { template: '<a><slot /></a>' },
}))

vi.mock('@/state/timezone/timezoneStore', () => ({
  useTimezoneStore: () => ({
    fetch: timezoneState.fetchImpl,
    get timezoneOptions() {
      return timezoneState.options
    },
  }),
}))

vi.mock('moment-timezone', () => ({
  default: {
    tz: {
      get guess() {
        return momentState.guess
      },
    },
  },
}))

vi.mock('../../tenant-registration-api', () => ({
  registerTenantApi: (...args) => apiState.registerTenantApi(...args),
}))

vi.mock('@components/password-input.vue', () => ({
  default: {
    name: 'PasswordInput',
    props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'vid', 'id'],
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

import RegisterTenant from '../../views/register-tenant.vue'

const mountRegister = () =>
  mount(RegisterTenant, {
    global: {
      stubs: {
        FlotoForm: {
          template:
            '<form @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
          props: ['layout'],
        },
        FlotoFormItem: {
          template:
            '<div class="form-item-stub"><slot name="prefix" /><slot /></div>',
          props: ['modelValue', 'placeholder', 'validationLabel', 'rules', 'id', 'autoFocus'],
        },
        FlotoTimeZonePicker: {
          template: '<div class="timezone-picker-stub" />',
          props: ['modelValue', 'placeholder', 'validateArchivedValue', 'bordered'],
        },
      },
    },
  })

describe('Integration: Registration Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    timezoneState.options = [{ key: 'UTC' }, { key: 'America/New_York' }, { key: 'Asia/Kolkata' }]
    timezoneState.fetchImpl = vi.fn().mockResolvedValue(undefined)
    momentState.guess = vi.fn(() => 'UTC')
    apiState.registerTenantApi = vi.fn().mockResolvedValue({})
    mockRouter.resolve = vi.fn(() => ({ href: '/login' }))
  })

  describe('Happy path: full registration journey', () => {
    it('page mounts, fetches timezones, and shows registration form', async () => {
      const wrapper = mountRegister()
      await flushPromises()

      expect(timezoneState.fetchImpl).toHaveBeenCalledTimes(1)
      expect(wrapper.text()).toContain('Register')
      expect(wrapper.vm.successMessage).toBeNull()
    })

    it('sets timezone to guessed zone on mount when it exists in options', async () => {
      momentState.guess = vi.fn(() => 'America/New_York')
      const wrapper = mountRegister()
      await flushPromises()

      expect(wrapper.vm.data.timezone).toBe('America/New_York')
    })

    it('user fills form data, submits, and reaches success state', async () => {
      const wrapper = mountRegister()
      await flushPromises()

      // Simulate user filling out the form
      wrapper.vm.data.name = 'Alice Smith'
      wrapper.vm.data.email = 'alice@acme.com'
      wrapper.vm.data.password = 'SecurePass1!'
      wrapper.vm.data.confirmPassword = 'SecurePass1!'
      wrapper.vm.data.contactNo = '+1-555-0100'
      wrapper.vm.data.companyName = 'Acme Corp'
      wrapper.vm.data.timezone = 'America/New_York'

      // Submit form
      await wrapper.find('form').trigger('submit')
      await flushPromises()

      expect(apiState.registerTenantApi).toHaveBeenCalled()
      const submittedData = apiState.registerTenantApi.mock.calls[0][0]
      expect(submittedData.name).toBe('Alice Smith')
      expect(submittedData.email).toBe('alice@acme.com')
      expect(submittedData.companyName).toBe('Acme Corp')
      expect(submittedData.timezone).toBe('America/New_York')

      expect(wrapper.vm.successMessage).toBe(true)
      expect(wrapper.vm.isProcessing).toBe(false)
      expect(wrapper.text()).toContain('Registration Completed Successfully')
    })

    it('success state shows login link using router.resolve', async () => {
      mockRouter.resolve = vi.fn(() => ({ href: '/custom/login' }))
      const wrapper = mountRegister()
      await flushPromises()

      await wrapper.vm.handleRegister()
      await flushPromises()

      const loginLink = wrapper.find('a')
      expect(loginLink.exists()).toBe(true)
      expect(loginLink.attributes('href')).toBe('/custom/login')
      expect(mockRouter.resolve).toHaveBeenCalledWith('/login')
    })

    it('hides registration form and heading after success', async () => {
      const wrapper = mountRegister()
      await flushPromises()
      await wrapper.vm.handleRegister()
      await flushPromises()

      // Form and "Register" heading should be gone, success message shown
      expect(wrapper.find('form').exists()).toBe(false)
      expect(wrapper.text()).not.toContain('Register\n')
      expect(wrapper.text()).toContain('Registration Completed Successfully')
    })
  })

  describe('Error recovery: API failure', () => {
    it('displays server error message and keeps form visible', async () => {
      apiState.registerTenantApi = vi.fn().mockRejectedValueOnce({
        response: { data: { userMessage: 'Domain already taken' } },
        message: 'fallback',
      })
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()

      await wrapper.vm.handleRegister()
      await flushPromises()

      expect(wrapper.vm.registerError).toBe('Domain already taken')
      expect(wrapper.vm.successMessage).toBeNull()
      expect(wrapper.vm.isProcessing).toBe(false)
      // Form should still be present for re-submission
      expect(wrapper.find('form').exists()).toBe(true)
      errSpy.mockRestore()
    })

    it('falls back to error.message when server provides no userMessage', async () => {
      apiState.registerTenantApi = vi.fn().mockRejectedValueOnce(new Error('Network timeout'))
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()

      await wrapper.vm.handleRegister()
      await flushPromises()

      expect(wrapper.vm.registerError).toBe('Network timeout')
      errSpy.mockRestore()
    })

    it('clears previous error when re-submitting after failure', async () => {
      apiState.registerTenantApi = vi.fn().mockRejectedValueOnce(new Error('First failure'))
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()

      // First attempt fails
      await wrapper.vm.handleRegister()
      await flushPromises()
      expect(wrapper.vm.registerError).toBe('First failure')

      // Second attempt succeeds
      apiState.registerTenantApi = vi.fn().mockResolvedValue({})
      await wrapper.vm.handleRegister()
      await flushPromises()

      expect(wrapper.vm.registerError).toBe(false)
      expect(wrapper.vm.successMessage).toBe(true)
      errSpy.mockRestore()
    })
  })

  describe('Timezone initialization edge cases', () => {
    it('falls back to UTC when guessed zone is not in options', async () => {
      momentState.guess = vi.fn(() => 'Pacific/Galapagos')
      const wrapper = mountRegister()
      await flushPromises()

      expect(wrapper.vm.data.timezone).toBe('UTC')
    })

    it('falls back to guessed timezone when fetch throws', async () => {
      timezoneState.fetchImpl = vi.fn().mockRejectedValueOnce(new Error('store error'))
      momentState.guess = vi.fn(() => 'Asia/Kolkata')
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
      const wrapper = mountRegister()
      await flushPromises()

      expect(wrapper.vm.data.timezone).toBe('Asia/Kolkata')
      errSpy.mockRestore()
    })
  })

  describe('isProcessing state during submission', () => {
    it('sets isProcessing true during API call, false on success', async () => {
      let resolveApi
      apiState.registerTenantApi = vi.fn(
        () => new Promise((res) => { resolveApi = res })
      )
      const wrapper = mountRegister()
      await flushPromises()

      const submitPromise = wrapper.vm.handleRegister()
      // isProcessing should be true while the API is pending
      expect(wrapper.vm.isProcessing).toBe(true)

      resolveApi({})
      await submitPromise
      await flushPromises()
      expect(wrapper.vm.isProcessing).toBe(false)
    })
  })
})
