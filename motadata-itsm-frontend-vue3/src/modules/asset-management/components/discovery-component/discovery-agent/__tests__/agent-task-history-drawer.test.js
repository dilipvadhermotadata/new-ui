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

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  agentTaskHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="stub-ResourceListTitle" />' },
}))

vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/constants', () => ({
  default: {
    AGENT_TASK_HISTORY: 'agent_task_history',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentTaskHistoryDrawer from '../agent-task-history-drawer.vue'

const defaultResource = {
  id: 42,
  name: 'Agent-001',
  hostName: 'host-01',
}

describe('AgentTaskHistoryDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoCrudContainer stub', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.html()).toContain('stub-FlotoCrudContainer')
  })

  it('accepts default type prop of agent', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts custom type prop', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource, type: 'rdp_agent' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes refresh method', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('tableColumns has required keys', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('parentId')
    expect(keys).toContain('agentActionType')
    // The Status column reads the execution status; `state` is no longer written to these rows.
    expect(keys).toContain('executionStatus')
    expect(keys).not.toContain('state')
    expect(keys).toContain('lastStateChangeTime')
    expect(keys).toContain('result')
  })

  it('searchCriterias starts with empty quals', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    expect(state.searchCriterias.quals).toEqual([])
    expect(state.searchCriterias.type).toBe('FlatQualificationRest')
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const criteria = { quals: [{ f: 'state' }], type: 'FlatQualificationRest' }
    state.applyCriteria(criteria, refreshList)
    expect(state.searchCriterias).toEqual(criteria)
    expect(refreshList).toHaveBeenCalledTimes(1)
  })

  it('shows full value via title attribute on truncatable cells (parentId, type, result)', () => {
    const item = {
      parentId: 'BAT-100',
      agentActionType: 'update_credential_profile',
      result: 'A very long result message that would be truncated with ellipsis',
    }
    const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
      props: { resource: defaultResource },
      global: {
        stubs: {
          FlotoCrudContainer: {
            props: ['columns'],
            template: `<table><tbody><tr>
              <slot name="parentId" :item="item" />
              <slot name="agentActionType" :item="item" />
              <slot name="result" :item="item" />
            </tr></tbody></table>`,
            data: () => ({ item }),
          },
        },
      },
    })
    const titledSpans = wrapper.findAll('td.text-ellipsis span[title]')
    const titles = titledSpans.map((s) => s.attributes('title'))
    expect(titles).toContain(item.parentId)
    // tc is mocked as identity, so the translated title equals the raw key
    expect(titles).toContain(item.agentActionType)
    expect(titles).toContain(item.result)
  })
})
