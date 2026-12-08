import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))

const mockGetLineAppConfigApi = vi.fn()
const mockUpdateLineAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getLineAppConfigApi: (...args) => mockGetLineAppConfigApi(...args),
  updateLineAppConfigApi: (...args) => mockUpdateLineAppConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import LineAppConfig from '../line-app-config.vue'

describe('LineAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetLineAppConfigApi.mockResolvedValue({ enabled: false, clientId: 'abc123', allowGuestUser: false })
    mockUpdateLineAppConfigApi.mockResolvedValue({ enabled: true, clientId: 'new-id', allowGuestUser: true })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name LineAppConfig', () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'aiBot' } })
    expect(wrapper.vm.$options.name).toBe('LineAppConfig')
  })

  it('calls getLineAppConfigApi on mount and sets formData', async () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    expect(mockGetLineAppConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.formData).toEqual({ enabled: false, clientId: 'abc123', allowGuestUser: false })
    expect(wrapper.vm.$.setupState.clientId).toBe('abc123')
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('accepts componentKey prop as String', () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'messagingApp' } })
    expect(wrapper.props('componentKey')).toBe('messagingApp')
  })

  it('handleSubmit calls updateLineAppConfigApi with formData', async () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateLineAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates formData and clientId from response', async () => {
    const wrapper = shallowMount(LineAppConfig, { props: { componentKey: 'aiBot' } })
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.clientId).toBe('new-id')
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
  })
})
