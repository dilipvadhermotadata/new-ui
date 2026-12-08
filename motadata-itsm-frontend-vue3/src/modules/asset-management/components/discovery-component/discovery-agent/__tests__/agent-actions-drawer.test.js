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

vi.mock('@/modules/remote-deployment/remote-deployment-api', () => ({
  searchRemoteDeploymentApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  createApi: vi.fn(() => Promise.resolve({ id: 99 })),
  updateApi: vi.fn(() => Promise.resolve({ id: 99 })),
}))

vi.mock('./agent-actions-form.vue', () => ({
  default: {
    name: 'AgentActionsForm',
    template: '<div class="stub-AgentActionsForm" />',
  },
}))

vi.mock('./agent-actions-view-drawer.vue', () => ({
  default: {
    name: 'AgentActionsViewDrawer',
    template: '<div class="stub-AgentActionsViewDrawer" />',
  },
}))

vi.mock('./cancel-agent-actions.vue', () => ({
  default: {
    name: 'CancelAgentActions',
    template: '<div class="stub-CancelAgentActions" />',
  },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="stub-ResourceListTitle" />' },
}))

vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/constants', () => ({
  default: {
    AGENT_ACTIONS: 'agent_actions',
    AGENT: 'agent',
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AgentActionsDrawer from '../agent-actions-drawer.vue'
import {
  searchRemoteDeploymentApi,
  createApi,
  updateApi,
} from '@/modules/remote-deployment/remote-deployment-api'

const defaultResource = {
  id: 1,
  name: 'Agent-001',
  hostName: 'host-001',
}

describe('AgentActionsDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the trigger anchor', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.find('a.ml-2.mr-2').exists()).toBe(true)
  })

  it('showDrawer is initially false', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
  })

  it('triggerAction emits trigger and opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    await wrapper.find('a.ml-2.mr-2').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('hideDrawer closes the drawer', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
  })

  it('canSaveAsDraft is initially true', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.canSaveAsDraft).toBe(true)
  })

  it('defaultItem has correct configType', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.defaultItem).toEqual({
      configType: 'remote_agent_actions',
    })
  })

  it('tableColumns has required column keys', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('createdById')
    expect(keys).toContain('remoteDeployStage')
    expect(keys).toContain('actions')
  })

  it('tableColumns has the Action Type column right after Name', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys.indexOf('agentActionType')).toBe(keys.indexOf('displayName') + 1)
    expect(cols.find((c) => c.key === 'agentActionType').name).toBe('action_type')
  })

  it('renders translated action type with full-value title in the cell', () => {
    const item = { agentActionType: 'update_credential_profile' }
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
      global: {
        stubs: {
          FlotoCrudContainer: {
            template:
              '<table><tbody><tr><slot name="agentActionType" :item="item" /></tr></tbody></table>',
            data: () => ({ item }),
          },
          FlotoDrawer: { template: '<div><slot /><slot name="actions" :hide="() => {}" /></div>' },
        },
      },
    })
    const span = wrapper.find('td.text-ellipsis span[title]')
    expect(span.exists()).toBe(true)
    // tc is mocked as identity so translated text equals the raw key
    expect(span.text()).toBe(item.agentActionType)
    expect(span.attributes('title')).toBe(item.agentActionType)
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const criteria = { quals: [], type: 'FlatQualificationRest' }
    state.applyCriteria(criteria, refreshList)
    expect(state.searchCriterias).toEqual(criteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('hideDrawer clears the search filter so reopening fetches the full list', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const filtered = {
      quals: [{ type: 'FlatQualificationRest', operator: 'contains', value: 'reboot' }],
      type: 'FlatQualificationRest',
    }
    state.applyCriteria(filtered, vi.fn())
    state.showDrawer = true
    state.hideDrawer()

    await state.getAgentActions(25, 0)
    expect(searchRemoteDeploymentApi).toHaveBeenCalledWith(
      'agent_actions',
      { quals: [], type: 'FlatQualificationRest' },
      25,
      0,
      undefined
    )
  })

  it('handlePublish sets publish to true and calls submit', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const submit = vi.fn()
    state.handlePublish({ id: 1 }, submit)
    expect(state.publish).toBe(true)
    expect(submit).toHaveBeenCalledWith({ id: 1 })
  })

  it('handleSaveAsDraft sets publish to false and calls submit', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.publish = true
    const submit = vi.fn()
    state.handleSaveAsDraft({ id: 2 }, submit)
    expect(state.publish).toBe(false)
    expect(submit).toHaveBeenCalledWith({ id: 2 })
  })

  it('createAgentAction calls createApi with ready_to_deploy when publish is true', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.publish = true
    await state.createAgentAction({ displayName: 'Test' })
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'ready_to_deploy' }),
      'agent_actions'
    )
  })

  it('createAgentAction calls createApi with draft when publish is false', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.publish = false
    await state.createAgentAction({ displayName: 'Draft' })
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'draft' }),
      'agent_actions'
    )
  })

  it('updateAgentAction preserves cancelled stage', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.publish = false
    await state.updateAgentAction({ id: 5, remoteDeployStage: 'cancelled' })
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'cancelled' }),
      'agent_actions'
    )
  })

  it('getAgentActions calls searchRemoteDeploymentApi', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    await state.getAgentActions(10, 0)
    expect(searchRemoteDeploymentApi).toHaveBeenCalled()
  })

  it('does not schedule a Skip/Postpone task with both Skip and Postpone off', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    })
    const submit = vi.fn()
    wrapper.vm.$.setupState.handlePublish(
      {
        agentActionType: 'system_shutdown',
        shutdownMode: 'allow_skip_or_postpone',
        allowSkip: false,
        allowUserToPostpone: false,
      },
      submit
    )
    expect(submit).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.publish).toBe(false)
  })

  it('shows --- for counts only while the task has no agent rows', () => {
    const state = shallowMountWithPlugins(AgentActionsDrawer, {
      props: { resource: defaultResource },
    }).vm.$.setupState
    expect(state.hasNoAgentTasks({ remoteDeployStage: 'draft' })).toBe(true)
    expect(state.hasNoAgentTasks({ remoteDeployStage: 'ready_to_deploy' })).toBe(true)
    expect(state.hasNoAgentTasks({ remoteDeployStage: 'cancelled' })).toBe(true)
    expect(state.hasNoAgentTasks({ remoteDeployStage: 'in_progress' })).toBe(false)
  })
})
