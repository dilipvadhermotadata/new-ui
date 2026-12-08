import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))

const mockGetGoogleChatAppConfigApi = vi.fn()
const mockUpdateGoogleChatAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getGoogleChatAppConfigApi: (...args) => mockGetGoogleChatAppConfigApi(...args),
  updateGoogleChatAppConfigApi: (...args) => mockUpdateGoogleChatAppConfigApi(...args),
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { flushPromises } from '@vue/test-utils'
import GoogleChatAppConfig from '../google-chat-app-config.vue'

describe('GoogleChatAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetGoogleChatAppConfigApi.mockResolvedValue({
      enabled: false,
      serviceAccountDetails: '',
      allowNotification: false,
    })
    mockUpdateGoogleChatAppConfigApi.mockResolvedValue({
      enabled: true,
      serviceAccountDetails: 'details',
      allowNotification: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name GoogleChatAppConfig', () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    expect(wrapper.vm.$options.name).toBe('GoogleChatAppConfig')
  })

  it('calls getGoogleChatAppConfigApi on mount and populates formData', async () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    await flushPromises()
    expect(mockGetGoogleChatAppConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.formData).toEqual({
      enabled: false,
      serviceAccountDetails: '',
      allowNotification: false,
    })
  })

  it('handleSubmit calls updateGoogleChatAppConfigApi', async () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateGoogleChatAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit sets processing false after completion', async () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleSubmit updates formData with response', async () => {
    const wrapper = shallowMount(GoogleChatAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData).toEqual({
      enabled: true,
      serviceAccountDetails: 'details',
      allowNotification: true,
    })
  })
})
