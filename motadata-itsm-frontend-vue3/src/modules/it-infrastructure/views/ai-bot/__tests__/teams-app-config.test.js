import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))
vi.mock('@/components/password-input.vue', () => ({
  default: { name: 'PasswordInput', template: '<div />' },
}))

const mockGetTeamsAppConfigApi = vi.fn()
const mockUpdateTeamsAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getTeamsAppConfigApi: (...args) => mockGetTeamsAppConfigApi(...args),
  updateTeamsAppConfigApi: (...args) => mockUpdateTeamsAppConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TeamsAppConfig from '../teams-app-config.vue'

describe('TeamsAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetTeamsAppConfigApi.mockResolvedValue({
      enabled: false,
      clientId: '',
      password: '',
      allowNotification: false,
    })
    mockUpdateTeamsAppConfigApi.mockResolvedValue({
      enabled: true,
      clientId: 'teams-client',
      password: 'teams-pass',
      allowNotification: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(TeamsAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name TeamsAppConfig', () => {
    const wrapper = shallowMount(TeamsAppConfig)
    expect(wrapper.vm.$options.name).toBe('TeamsAppConfig')
  })

  it('calls getTeamsAppConfigApi on mount and sets formData', async () => {
    const wrapper = shallowMount(TeamsAppConfig)
    await flushPromises()
    expect(mockGetTeamsAppConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(false)
  })

  it('handleSubmit calls updateTeamsAppConfigApi with formData', async () => {
    const wrapper = shallowMount(TeamsAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateTeamsAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates formData from response', async () => {
    const wrapper = shallowMount(TeamsAppConfig)
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
    expect(wrapper.vm.$.setupState.formData.clientId).toBe('teams-client')
  })

  it('handleSubmit resets processing to false on completion', async () => {
    const wrapper = shallowMount(TeamsAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
