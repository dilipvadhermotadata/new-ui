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
    getRoute: vi.fn((n) => ({ name: n })),
    getModuleRoute: vi.fn((m, n) => ({ name: `${m}.${n}` })),
  }),
}))
vi.mock('../../support-portal-api', () => ({
  validateUserApi: vi.fn().mockResolvedValue({
    email: 'test@test.com',
    configuredQuestions: ['q1'],
    selfServiceType: 'reset_password',
  }),
  selfServiceEnabledApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@composables/useNotifications', () => ({
  useNotifications: () => ({
    successNotification: vi.fn(),
    errorNotification: vi.fn(),
  }),
}))

import SelfService from '../../views/self-service.vue'

describe('SelfService', () => {
  let validateUserApiMock
  let selfServiceEnabledApiMock

  beforeEach(async () => {
    vi.clearAllMocks()
    // Re-import to get the mocked function reference
    const api = await import('../../support-portal-api')
    validateUserApiMock = api.validateUserApi
    validateUserApiMock.mockResolvedValue({
      email: 'test@test.com',
      configuredQuestions: ['q1'],
      selfServiceType: 'reset_password',
    })
    selfServiceEnabledApiMock = api.selfServiceEnabledApi
    selfServiceEnabledApiMock.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(SelfService, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoPageHeader: { template: '<div><slot /></div>', props: ['backLink', 'title'] },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoForm: { template: '<div><slot /><slot name="submit" /></div>' },
          FlotoFormItem: { template: '<div><slot /></div>' },
          MButton: { template: '<button><slot /></button>', props: ['type'] },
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
    expect(SelfService.name || SelfService.__name).toBe('SelfService')
  })

  it('renders reset_password button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('reset_password')
  })

  it('renders unlock_account button', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('unlock_account')
  })

  describe('self-service enabled check on mount', () => {
    it('calls selfServiceEnabledApi on mount', () => {
      mountComponent()
      expect(selfServiceEnabledApiMock).toHaveBeenCalledTimes(1)
    })

    it('does not redirect when the check succeeds', async () => {
      mountComponent()
      await vi.waitFor(() => expect(selfServiceEnabledApiMock).toHaveBeenCalled())
      await new Promise((r) => setTimeout(r, 0))
      expect(mockReplace).not.toHaveBeenCalled()
    })

    it('redirects to 404 when the check fails', async () => {
      selfServiceEnabledApiMock.mockRejectedValueOnce(new Error('disabled'))
      mountComponent()
      await vi.waitFor(() => {
        expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
      })
    })
  })

  describe('validateUser', () => {
    it('calls validateUserApi with email and selfServiceType', async () => {
      const wrapper = mountComponent()
      wrapper.vm.email = 'user@example.com'
      wrapper.vm.selfServiceType = 'reset_password'
      wrapper.vm.validateUser()
      expect(validateUserApiMock).toHaveBeenCalledWith({
        email: 'user@example.com',
        selfServiceType: 'reset_password',
      })
    })

    it('calls router.replace with question-answer-portal route after successful validation', async () => {
      const wrapper = mountComponent()
      wrapper.vm.email = 'user@example.com'
      wrapper.vm.selfServiceType = 'reset_password'
      wrapper.vm.validateUser()
      await vi.waitFor(() => {
        expect(mockReplace).toHaveBeenCalled()
      })
      expect(mockReplace).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'question-answer-portal' })
      )
    })

    it('calls validateUserApi with unlock_account selfServiceType', async () => {
      const wrapper = mountComponent()
      wrapper.vm.email = 'admin@example.com'
      wrapper.vm.selfServiceType = 'unlock_account'
      wrapper.vm.validateUser()
      expect(validateUserApiMock).toHaveBeenCalledWith({
        email: 'admin@example.com',
        selfServiceType: 'unlock_account',
      })
    })

    it('does not call router.replace when validateUserApi stays pending', async () => {
      // Use a never-resolving promise to simulate pending state
      validateUserApiMock.mockReturnValueOnce(new Promise(() => {}))
      const wrapper = mountComponent()
      wrapper.vm.email = 'bad@example.com'
      wrapper.vm.selfServiceType = 'reset_password'
      wrapper.vm.validateUser()
      await new Promise((r) => setTimeout(r, 10))
      expect(mockReplace).not.toHaveBeenCalled()
    })
  })
})
