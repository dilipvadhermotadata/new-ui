import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    accessToken: 'mock-token',
  }),
}))

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  getAgentsLogApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  requestLogApi: vi.fn(() => Promise.resolve({})),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentLogRequestDrawer from '../agent-log-request-drawer.vue'
import { getAgentsLogApi, requestLogApi } from '@/modules/asset-management/api/discovery-agents-api'

const defaultResource = {
  id: 10,
  name: 'Agent-010',
  hostName: 'host-010',
}

const crudContainerStub = {
  name: 'stub-FlotoCrudContainer',
  template: '<div class="stub-FlotoCrudContainer"><slot /></div>',
  methods: { refresh: vi.fn() },
}

const mountDrawer = (props = {}) =>
  shallowMountWithPlugins(AgentLogRequestDrawer, {
    props: { resource: defaultResource, ...props },
    global: { stubs: { FlotoCrudContainer: crudContainerStub } },
  })

describe('AgentLogRequestDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mountDrawer()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the request button', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('#req-log-btn').exists()).toBe(true)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountDrawer()
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('exposes refresh method', () => {
    const wrapper = mountDrawer()
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('downloadLog computed returns agent log URL for agent type', () => {
    const wrapper = mountDrawer({ type: 'agent' })
    const state = wrapper.vm.$.setupState
    expect(state.downloadLog).toBe('/agent/log/download/10')
  })

  it('downloadLog computed returns rdp_agent log URL for rdp_agent type', () => {
    const wrapper = mountDrawer({ type: 'rdp_agent' })
    const state = wrapper.vm.$.setupState
    expect(state.downloadLog).toBe('/rdpagent/log/download/10')
  })

  it('downloadLog computed returns integration_connector log URL', () => {
    const wrapper = mountDrawer({ type: 'integration_connector' })
    const state = wrapper.vm.$.setupState
    expect(state.downloadLog).toBe('/integration_connector/log/download/10')
  })

  it('tableColumns has correct keys', () => {
    const wrapper = mountDrawer()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('createdTime')
    expect(keys).toContain('updatedTime')
    expect(keys).toContain('state')
    expect(keys).toContain('actions')
  })

  it('clicking request button calls requestLogApi', async () => {
    const wrapper = mountDrawer({ type: 'agent' })
    await wrapper.find('#req-log-btn').trigger('click')
    expect(requestLogApi).toHaveBeenCalledWith(10, 'agent')
  })

  it('getAgentLogHistory calls getAgentsLogApi with correct args', async () => {
    const wrapper = mountDrawer({ type: 'rdp_agent' })
    const state = wrapper.vm.$.setupState
    await state.getAgentLogHistory(10, 0)
    expect(getAgentsLogApi).toHaveBeenCalledWith('rdp_agent', 10, 10, 0)
  })
})
