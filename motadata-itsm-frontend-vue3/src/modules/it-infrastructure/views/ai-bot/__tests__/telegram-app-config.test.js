import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: { value: 'test-token' } }),
}))

const mockGetTelegramAppConfigApi = vi.fn()
const mockUpdateTelegramAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getTelegramAppConfigApi: (...args) => mockGetTelegramAppConfigApi(...args),
  updateTelegramAppConfigApi: (...args) => mockUpdateTelegramAppConfigApi(...args),
}))

const mockGetTelegramFromTicketApi = vi.fn()
const mockUpdateTelegramFromTicketApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/telegram-from-ticket-api.js', () => ({
  getTelegramFromTicketApi: (...args) => mockGetTelegramFromTicketApi(...args),
  updateTelegramFromTicketApi: (...args) => mockUpdateTelegramFromTicketApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import TelegramAppConfig from '../telegram-app-config.vue'

describe('TelegramAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetTelegramAppConfigApi.mockResolvedValue({ enabled: false, clientId: 'tg-client', allowGuestUser: false })
    mockUpdateTelegramAppConfigApi.mockResolvedValue({ enabled: true, clientId: 'tg-client-updated', allowGuestUser: true })
    mockGetTelegramFromTicketApi.mockResolvedValue({ enabled: false, clientId: 'ticket-client', allowGuestUser: false })
    mockUpdateTelegramFromTicketApi.mockResolvedValue({ enabled: true, clientId: 'ticket-updated', allowGuestUser: false })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name TelegramAppConfig', () => {
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.vm.$options.name).toBe('TelegramAppConfig')
  })

  it('uses getTelegramAppConfigApi when componentKey is aiBot', async () => {
    shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    expect(mockGetTelegramAppConfigApi).toHaveBeenCalledTimes(1)
    expect(mockGetTelegramFromTicketApi).not.toHaveBeenCalled()
  })

  it('uses getTelegramFromTicketApi when componentKey is not aiBot', async () => {
    shallowMount(TelegramAppConfig, { props: { componentKey: 'messagingApp' } })
    await flushPromises()
    expect(mockGetTelegramFromTicketApi).toHaveBeenCalledTimes(1)
    expect(mockGetTelegramAppConfigApi).not.toHaveBeenCalled()
  })

  it('populates formData and clientId from API response on mount', async () => {
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    expect(wrapper.vm.$.setupState.clientId).toBe('tg-client')
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('handleSubmit calls updateTelegramAppConfigApi when componentKey is aiBot', async () => {
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateTelegramAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit calls updateTelegramFromTicketApi when componentKey is not aiBot', async () => {
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'messagingApp' } })
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateTelegramFromTicketApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('getTelegramAppInstallLink opens correct URL for aiBot componentKey', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'aiBot' } })
    wrapper.vm.$.setupState.getTelegramAppInstallLink()
    expect(openSpy).toHaveBeenCalledWith('/api/telegram/install?mid=test-token', '__blank')
    openSpy.mockRestore()
  })

  it('getTelegramAppInstallLink opens correct URL for messagingApp componentKey', () => {
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => {})
    const wrapper = shallowMount(TelegramAppConfig, { props: { componentKey: 'messagingApp' } })
    wrapper.vm.$.setupState.getTelegramAppInstallLink()
    expect(openSpy).toHaveBeenCalledWith('/api/telegram/request/install?mid=test-token', '__blank')
    openSpy.mockRestore()
  })
})
