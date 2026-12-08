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

vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('./agent-log-request-drawer.vue', () => ({
  default: {
    name: 'AgentLogRequestDrawer',
    template: '<div class="stub-AgentLogRequestDrawer" />',
  },
}))

vi.mock('./agent-task-history-drawer.vue', () => ({
  default: {
    name: 'AgentTaskHistoryDrawer',
    template: '<div class="stub-AgentTaskHistoryDrawer" />',
  },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="stub-ResourceListTitle" />' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentLogTaskDrawer from '../agent-log-task-drawer.vue'

const defaultResource = {
  id: 5,
  name: 'Agent-005',
  hostName: 'host-005',
  ipAddress: '10.0.0.5',
  credentialProfileName: 'Profile-A',
  osName: 'Windows',
  agentVersion: '2.0.0',
  architecture: 'x64',
  lastRefreshCallTime: null,
}

describe('AgentLogTaskDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the trigger anchor', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.find('a.mx-2').exists()).toBe(true)
  })

  it('showDrawer is initially false', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('currentTab defaults to request_log', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.currentTab).toBe('request_log')
  })

  it('triggerAction emits trigger and sets showDrawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    await wrapper.find('a.mx-2').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('hideDrawer sets showDrawer to false', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
  })

  it('accepts agent type prop', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource, type: 'agent' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts rdp_agent type prop', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource, type: 'rdp_agent' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoDrawer stub', () => {
    const wrapper = shallowMountWithPlugins(AgentLogTaskDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.html()).toContain('stub-FlotoDrawer')
  })
})
