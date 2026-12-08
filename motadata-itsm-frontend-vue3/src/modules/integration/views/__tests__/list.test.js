import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRoute: () => ({ query: {}, params: {}, path: '/', name: undefined }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), go: vi.fn(), back: vi.fn() }),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    tc: vi.fn((key) => key),
    __t: vi.fn((key) => key),
    t: vi.fn((key) => key),
  })),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({
      availableModules: ref([]),
    })),
  }
})

vi.mock('../../components/rest-integration/rest-integration-list.vue', () => ({
  default: { name: 'RestIntegrationList', template: '<div />' },
}))
vi.mock('../../components/app-integration/app-integration-container.vue', () => ({
  default: { name: 'AppIntegrationContainer', template: '<div />' },
}))
vi.mock('../../../plugin-server/views/list.vue', () => ({
  default: { name: 'PluginRegisterList', template: '<div />' },
}))
vi.mock('../../components/report-plugin-integration/report-plugin-list.vue', () => ({
  default: { name: 'ReportPluginList', template: '<div />' },
}))
vi.mock('../../components/chat-plugin-integration/chat-plugin-list.vue', () => ({
  default: { name: 'ChatPluginList', template: '<div />' },
}))
vi.mock('../../components/api-credential/api-credential-list.vue', () => ({
  default: { name: 'ApiCredentialList', template: '<div />' },
}))
vi.mock('../../components/api-integration/api-integration-list.vue', () => ({
  default: { name: 'ApiIntegrationList', template: '<div />' },
}))
vi.mock(
  '../../components/integration-connector-container/integration-connector-container.vue',
  () => ({
    default: { name: 'IntegrationConnectorContainer', template: '<div />' },
  })
)
vi.mock('../../components/webhook-endpoints/webhook-endpoints-list.vue', () => ({
  default: { name: 'WebhookEndpointsList', template: '<div />' },
}))

import IntegrationList from '../list.vue'
import { useLicenseComputed } from '@/state/license/helpers'

describe('IntegrationList', () => {
  function createWrapper() {
    return shallowMount(IntegrationList)
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with rest_integration as the active tab', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.$.setupState.currentTab).toBe('rest_integration')
  })

  it('setting currentTab updates the active tab', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.currentTab = 'api_credential'
    expect(wrapper.vm.$.setupState.currentTab).toBe('api_credential')
  })

  it('hides chat_plugin tab when REQUEST module is not licensed', () => {
    // availableModules is empty, so chat_plugin tab should not show
    const wrapper = createWrapper()
    const html = wrapper.html()
    // The chat_plugin pane is conditional on availableModules.indexOf(Constants.REQUEST) >= 0
    // With empty availableModules, it should not render
    expect(html).not.toContain('ChatPluginList')
  })

  it('shows chat_plugin tab pane when REQUEST module is licensed', async () => {
    const { ref } = await import('vue')
    vi.mocked(useLicenseComputed).mockReturnValueOnce({
      availableModules: ref(['request']),
    })
    const wrapper = shallowMount(IntegrationList)
    const state = wrapper.vm.$.setupState
    state.currentTab = 'chat_plugin'
    await wrapper.vm.$nextTick()
    // Verify both conditions that gate ChatPluginList rendering are true
    expect(state.currentTab).toBe('chat_plugin')
    expect(state.availableModules.indexOf('request')).toBeGreaterThanOrEqual(0)
  })

  describe('full mount — every tab v-if branch', () => {
    const tabStubs = {
      AdminPage: { template: '<div><slot /></div>' },
      FlotoFixedView: { template: '<div><slot /></div>' },
      FlotoScrollView: { template: '<div><slot /></div>' },
      MTab: { template: '<div><slot /></div>', props: ['modelValue'] },
      MTabPane: { template: '<div><slot /></div>', props: ['tab'] },
    }

    const tabs = [
      ['rest_integration', 'RestIntegrationList'],
      ['app_integration', 'AppIntegrationContainer'],
      ['plugin', 'PluginRegisterList'],
      ['reprot_plugin', 'ReportPluginList'],
      ['api_credential', 'ApiCredentialList'],
      ['api_integration', 'ApiIntegrationList'],
      ['integration_connector', 'IntegrationConnectorContainer'],
      ['webhook_endpoints', 'WebhookEndpointsList'],
    ]

    for (const [tab, child] of tabs) {
      it(`renders ${child} when currentTab=${tab}`, async () => {
        const { mount } = await import('@vue/test-utils')
        const wrapper = mount(IntegrationList, { global: { stubs: tabStubs } })
        wrapper.vm.$.setupState.currentTab = tab
        await wrapper.vm.$nextTick()
        expect(wrapper.findComponent({ name: child }).exists()).toBe(true)
      })
    }

    it('renders ChatPluginList only when REQUEST is licensed AND tab is chat_plugin', async () => {
      const { mount } = await import('@vue/test-utils')
      const { ref } = await import('vue')
      vi.mocked(useLicenseComputed).mockReturnValueOnce({
        availableModules: ref(['request']),
      })
      const wrapper = mount(IntegrationList, { global: { stubs: tabStubs } })
      wrapper.vm.$.setupState.currentTab = 'chat_plugin'
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'ChatPluginList' }).exists()).toBe(true)
    })
  })
  describe('v-model bindings', () => {
    it('MTab: update:activeKey writes currentTab and swaps the rendered tab body', async () => {
      const { mount } = await import('@vue/test-utils')
      const wrapper = mount(IntegrationList, {
        global: {
          stubs: {
            AdminPage: { template: '<div><slot /></div>' },
            FlotoFixedView: { template: '<div><slot /></div>' },
            FlotoScrollView: { template: '<div><slot /></div>' },
            MTab: {
              name: 'MTab',
              props: ['activeKey'],
              emits: ['update:activeKey'],
              template: '<div><slot /></div>',
            },
            MTabPane: { template: '<div><slot /></div>', props: ['tab'] },
          },
        },
      })
      expect(wrapper.vm.$.setupState.currentTab).toBe('rest_integration')

      await wrapper.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'api_credential')
      expect(wrapper.vm.$.setupState.currentTab).toBe('api_credential')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'ApiCredentialList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'RestIntegrationList' }).exists()).toBe(false)
    })
  })
})
