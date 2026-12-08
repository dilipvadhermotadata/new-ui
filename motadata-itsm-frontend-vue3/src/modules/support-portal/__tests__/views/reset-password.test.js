import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))
vi.mock('../../support-portal-api', () => ({
  resetPasswordApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@components/password-input.vue', () => ({
  default: { template: '<input />', props: ['modelValue'] },
}))

import ResetPassword from '../../views/reset-password.vue'

describe('ResetPassword', () => {
  let resetPasswordApiMock

  beforeEach(async () => {
    vi.clearAllMocks()
    const api = await import('../../support-portal-api')
    resetPasswordApiMock = api.resetPasswordApi
    resetPasswordApiMock.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    Object.defineProperty(window.history, 'state', {
      value: { email: 'test@test.com' },
      writable: true,
      configurable: true,
    })
  })

  const mountComponent = (options = {}) => {
    return shallowMount(ResetPassword, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoPageHeader: { template: '<div><slot /></div>', props: ['title'] },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          PasswordInput: { template: '<input />', props: ['modelValue'] },
          MButton: { template: '<button><slot /></button>', props: ['loading', 'type'] },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
          MIcon: { template: '<i />', props: ['name'] },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(ResetPassword.name || ResetPassword.__name).toBe('ResetPassword')
  })

  it('renders submit button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('submit')
  })

  it('renders cancel button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('cancel')
  })

  describe('resetPassword', () => {
    it('calls resetPasswordApi with email and password', async () => {
      const wrapper = mountComponent()
      wrapper.vm.data.password = 'newPass123'
      wrapper.vm.data.confirmPassword = 'newPass123'
      wrapper.vm.resetPassword()
      expect(resetPasswordApiMock).toHaveBeenCalledWith({
        email: 'test@test.com',
        password: 'newPass123',
      })
    })

    it('sets inProgress to true while resetting', () => {
      const wrapper = mountComponent()
      wrapper.vm.data.password = 'newPass123'
      wrapper.vm.resetPassword()
      expect(wrapper.vm.inProgress).toBe(true)
    })

    it('calls router.push to login route after successful reset', async () => {
      const wrapper = mountComponent()
      wrapper.vm.data.password = 'newPass123'
      wrapper.vm.resetPassword()
      await vi.waitFor(() => {
        expect(mockPush).toHaveBeenCalled()
      })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ name: 'auth.login' }))
    })

    it('sets inProgress to false after completion', async () => {
      const wrapper = mountComponent()
      wrapper.vm.data.password = 'newPass123'
      wrapper.vm.resetPassword()
      await vi.waitFor(() => {
        expect(wrapper.vm.inProgress).toBe(false)
      })
    })

    it('does not call router.push when API stays pending', async () => {
      resetPasswordApiMock.mockReturnValueOnce(new Promise(() => {}))
      const wrapper = mountComponent()
      wrapper.vm.data.password = 'newPass123'
      wrapper.vm.resetPassword()
      await new Promise((r) => setTimeout(r, 10))
      expect(mockPush).not.toHaveBeenCalled()
      expect(wrapper.vm.inProgress).toBe(true)
    })
  })
})
