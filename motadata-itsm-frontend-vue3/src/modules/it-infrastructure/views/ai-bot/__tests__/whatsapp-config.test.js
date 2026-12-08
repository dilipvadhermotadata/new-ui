import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))

const mockGetWatsappConfigApi = vi.fn()
const mockUpdateWhatsappConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getWatsappConfigApi: (...args) => mockGetWatsappConfigApi(...args),
  updateWhatsappConfigApi: (...args) => mockUpdateWhatsappConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import WhatsAppConfig from '../whatsapp-config.vue'

describe('WhatsAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetWatsappConfigApi.mockResolvedValue({
      enabled: false,
      clientId: '',
      phoneId: null,
      accessId: '',
      allowGuestUser: false,
      allowNotification: false,
    })
    mockUpdateWhatsappConfigApi.mockResolvedValue({
      enabled: true,
      clientId: 'wa-client',
      phoneId: 123456,
      accessId: 'access-abc',
      allowGuestUser: true,
      allowNotification: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(WhatsAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name WhatsAppConfig', () => {
    const wrapper = shallowMount(WhatsAppConfig)
    expect(wrapper.vm.$options.name).toBe('WhatsAppConfig')
  })

  it('calls getWatsappConfigApi on mount and sets formData', async () => {
    const wrapper = shallowMount(WhatsAppConfig)
    await flushPromises()
    expect(mockGetWatsappConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(false)
  })

  it('handleSubmit calls updateWhatsappConfigApi with formData', async () => {
    const wrapper = shallowMount(WhatsAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateWhatsappConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates formData from response', async () => {
    const wrapper = shallowMount(WhatsAppConfig)
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
    expect(wrapper.vm.$.setupState.formData.clientId).toBe('wa-client')
  })

  it('handleSubmit resets processing to false on completion', async () => {
    const wrapper = shallowMount(WhatsAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
