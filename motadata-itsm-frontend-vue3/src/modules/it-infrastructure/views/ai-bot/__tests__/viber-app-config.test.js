import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: { value: 'viber-token' } }),
}))

const mockGetViberAppConfigApi = vi.fn()
const mockUpdateViberAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getViberAppConfigApi: (...args) => mockGetViberAppConfigApi(...args),
  updateViberAppConfigApi: (...args) => mockUpdateViberAppConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import ViberAppConfig from '../viber-app-config.vue'

describe('ViberAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetViberAppConfigApi.mockResolvedValue({
      enabled: false,
      name: 'viber-bot',
      clientId: 'viber-123',
      allowGuestUser: false,
    })
    mockUpdateViberAppConfigApi.mockResolvedValue({
      enabled: true,
      name: 'viber-bot-updated',
      clientId: 'viber-456',
      allowGuestUser: true,
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(ViberAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name ViberAppConfig', () => {
    const wrapper = shallowMount(ViberAppConfig)
    expect(wrapper.vm.$options.name).toBe('ViberAppConfig')
  })

  it('calls getViberAppConfigApi on mount and sets formData and clientId', async () => {
    const wrapper = shallowMount(ViberAppConfig)
    await flushPromises()
    expect(mockGetViberAppConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.clientId).toBe('viber-123')
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('handleSubmit calls updateViberAppConfigApi with formData', async () => {
    const wrapper = shallowMount(ViberAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateViberAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates formData and clientId from response', async () => {
    const wrapper = shallowMount(ViberAppConfig)
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.clientId).toBe('viber-456')
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
  })

  it('getViberAppInstallLink opens correct URL when accessToken is set', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = shallowMount(ViberAppConfig)
    wrapper.vm.$.setupState.getViberAppInstallLink()
    expect(openSpy).toHaveBeenCalledWith('/api/viber?mid=viber-token', '__blank')
    openSpy.mockRestore()
  })

  it('handleSubmit resets processing to false on completion', async () => {
    const wrapper = shallowMount(ViberAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
