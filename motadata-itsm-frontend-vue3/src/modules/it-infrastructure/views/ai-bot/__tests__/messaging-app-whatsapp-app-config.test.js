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

const mockGetMessagingAppWatsappConfigApi = vi.fn()
const mockUpdateMessagingAppWhatsappConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api.js', () => ({
  getMessagingAppWatsappConfigApi: (...args) => mockGetMessagingAppWatsappConfigApi(...args),
  updateMessagingAppWhatsappConfigApi: (...args) => mockUpdateMessagingAppWhatsappConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import MessagingAppWhatsappAppConfig from '../messaging-app-whatsapp-app-config.vue'

describe('MessagingAppWhatsappAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetMessagingAppWatsappConfigApi.mockResolvedValue({
      enabled: false,
      clientId: '',
      password: '',
      clientNumber: '',
    })
    mockUpdateMessagingAppWhatsappConfigApi.mockResolvedValue({
      enabled: true,
      clientId: 'client-1',
      password: 'pass',
      clientNumber: '123456',
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name MessagingAppWhatsAppConfig', () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    expect(wrapper.vm.$options.name).toBe('MessagingAppWhatsAppConfig')
  })

  it('calls getMessagingAppWatsappConfigApi on mount and sets formData', async () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    await flushPromises()
    expect(mockGetMessagingAppWatsappConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(false)
  })

  it('handleSubmit calls updateMessagingAppWhatsappConfigApi', async () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateMessagingAppWhatsappConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates formData with response', async () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
    expect(wrapper.vm.$.setupState.formData.clientId).toBe('client-1')
  })

  it('handleSubmit resets processing to false on completion', async () => {
    const wrapper = shallowMount(MessagingAppWhatsappAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
