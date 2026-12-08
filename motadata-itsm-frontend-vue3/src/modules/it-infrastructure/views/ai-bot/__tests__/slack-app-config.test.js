import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    modulesStore: { getModuleRoute: vi.fn(() => ({ name: 'test' })) },
    getModuleRoute: vi.fn(() => ({ name: 'test' })),
  }),
}))

const mockGetSlackAppConfigApi = vi.fn()
const mockUpdateSlackAppConfigApi = vi.fn()

vi.mock('@/modules/it-infrastructure/api/ai-bot-api', () => ({
  getSlackAppConfigApi: (...args) => mockGetSlackAppConfigApi(...args),
  updateSlackAppConfigApi: (...args) => mockUpdateSlackAppConfigApi(...args),
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import SlackAppConfig from '../slack-app-config.vue'

describe('SlackAppConfig', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    mockGetSlackAppConfigApi.mockResolvedValue({
      enabled: false,
      domainName: '',
      clientId: '',
      clientSecret: '',
      sharableUrl: 'https://slack.example.com/install',
    })
    mockUpdateSlackAppConfigApi.mockResolvedValue({
      enabled: true,
      domainName: 'test.example.com',
      clientId: 'client-1',
      clientSecret: 'secret-1',
      sharableUrl: 'https://slack.example.com/install-new',
    })
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(SlackAppConfig)
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name SlackAppConfig', () => {
    const wrapper = shallowMount(SlackAppConfig)
    expect(wrapper.vm.$options.name).toBe('SlackAppConfig')
  })

  it('calls getSlackAppConfigApi on mount and populates state', async () => {
    const wrapper = shallowMount(SlackAppConfig)
    await flushPromises()
    expect(mockGetSlackAppConfigApi).toHaveBeenCalledTimes(1)
    expect(wrapper.vm.$.setupState.loading).toBe(false)
    expect(wrapper.vm.$.setupState.sharableUrl).toBe('https://slack.example.com/install')
  })

  it('handleSubmit calls updateSlackAppConfigApi with formData', async () => {
    const wrapper = shallowMount(SlackAppConfig)
    await flushPromises()
    const formDataSnapshot = { ...wrapper.vm.$.setupState.formData }
    await wrapper.vm.$.setupState.handleSubmit()
    expect(mockUpdateSlackAppConfigApi).toHaveBeenCalledWith(formDataSnapshot)
  })

  it('handleSubmit updates sharableUrl and formData from response', async () => {
    const wrapper = shallowMount(SlackAppConfig)
    await flushPromises()
    wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.sharableUrl).toBe('https://slack.example.com/install-new')
    expect(wrapper.vm.$.setupState.formData.enabled).toBe(true)
  })

  it('handleSubmit resets processing to false after completion', async () => {
    const wrapper = shallowMount(SlackAppConfig)
    await flushPromises()
    await wrapper.vm.$.setupState.handleSubmit()
    await flushPromises()
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })
})
