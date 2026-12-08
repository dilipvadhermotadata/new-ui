import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    attachmentPassword: { value: 'pass123' },
  }),
}))

vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  searchAgentActionsInstallationsApi: vi.fn(() => Promise.resolve({ items: [] })),
  exportAgentActionHistoryApi: vi.fn(() => Promise.resolve({})),
  getCredentialProfileApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div class="stub-ExportButton" />' },
}))

vi.mock('@/components/resource/resource-list-title.vue', () => ({
  default: { name: 'ResourceListTitle', template: '<div class="stub-ResourceListTitle" />' },
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ quals: q })),
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))

vi.mock('@/filters/datetime.js', () => ({
  default: vi.fn((v) => String(v)),
}))

vi.mock('@/constants', () => ({
  default: {
    AGENT_ACTIONS_HISTORY: 'agent_actions_history',
    AGENT: 'agent',
  },
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import { exportAgentActionHistoryApi } from '@/modules/asset-management/api/discovery-agents-api'
import AgentActionsViewDrawer from '../agent-actions-view-drawer.vue'

const defaultResource = {
  id: 1,
  name: 'Action-001',
  displayName: 'Test Action',
  agentActionType: 'upgrade_agent',
  totalInstallations: 5,
  remoteDeployStage: 'ready_to_deploy',
  installAfterTime: null,
  expireTime: null,
  createdById: 10,
  description: 'A test description',
  configId: null,
}

describe('AgentActionsViewDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders the trigger anchor link', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.find('a').exists()).toBe(true)
  })

  it('emits trigger when link is clicked', async () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    await wrapper.find('a').trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
  })

  it('showDrawer is initially false', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
  })

  it('triggerAction sets showDrawer to true after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(500)
    expect(wrapper.vm.$.setupState.showDrawer).toBe(true)
    vi.useRealTimers()
  })

  it('hideDrawer resets showDrawer to false', async () => {
    vi.useFakeTimers()
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    await wrapper.find('a').trigger('click')
    vi.advanceTimersByTime(500)
    wrapper.vm.$.setupState.hideDrawer()
    expect(wrapper.vm.$.setupState.showDrawer).toBe(false)
    vi.useRealTimers()
  })

  it('filterType is initially undefined', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    expect(wrapper.vm.$.setupState.filterType).toBeUndefined()
  })

  it('handleFilterChange sets filterType for non-all values', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.handleFilterChange('successful', refreshList)
    expect(state.filterType).toBe('successful')
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleFilterChange clears filterType for "all" value', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    state.handleFilterChange('successful', refreshList)
    state.handleFilterChange('all', refreshList)
    expect(state.filterType).toBeUndefined()
  })

  it('applyCriteria updates searchCriterias and calls refreshList', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    const refreshList = vi.fn()
    const newCriteria = { quals: [{ field: 'name' }], type: 'FlatQualificationRest' }
    state.applyCriteria(newCriteria, refreshList)
    expect(state.searchCriterias).toEqual(newCriteria)
    expect(refreshList).toHaveBeenCalled()
  })

  it('getCredentialProfileName returns --- when no item', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const result = wrapper.vm.$.setupState.getCredentialProfileName(null)
    expect(result).toBe('---')
  })

  it('getCredentialProfileName returns name from loaded profiles', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: defaultResource },
    })
    const state = wrapper.vm.$.setupState
    state.loadedCredentialProfile = [{ id: 5, name: 'Profile A' }]
    const result = state.getCredentialProfileName(5)
    expect(result).toBe('Profile A')
  })

  it.each(['upgrade_agent', 'update_credential_profile', 'system_reboot', 'system_shutdown'])(
    'offers the six agent statuses as filters for %s',
    (agentActionType) => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: { resource: { ...defaultResource, agentActionType } },
      })
      expect(wrapper.vm.$.setupState.filterOptions.map((o) => o.key)).toEqual([
        'all',
        'awaiting_endpoint_delivery',
        'queued_on_endpoint',
        'installing',
        'successful',
        'failed',
        'cancelled',
      ])
    }
  )

  it('tableColumns includes upgrade_agent columns for upgrade_agent type', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: {
        resource: { ...defaultResource, agentActionType: 'upgrade_agent' },
      },
    })
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.some((c) => c.key === 'oldVersion')).toBe(true)
    expect(cols.some((c) => c.key === 'upgradedVersion')).toBe(true)
  })

  it('tableColumns includes credential profile columns for update_credential_profile type', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: {
        resource: { ...defaultResource, agentActionType: 'update_credential_profile' },
      },
    })
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.some((c) => c.key === 'previousCredentialProfile')).toBe(true)
  })

  it('tableColumns uses the agentName column (not endpointName)', () => {
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: { ...defaultResource } },
    })
    const cols = wrapper.vm.$.setupState.tableColumns
    expect(cols.some((c) => c.key === 'agentName')).toBe(true)
    expect(cols.some((c) => c.key === 'endpointName')).toBe(false)
  })

  it('shows full value via title attribute on hostName, ipAddress and osName cells', () => {
    const item = {
      hostName: 'localhost.localdomain.very.long.host.name',
      ipAddress: '172.20.21.27',
      osName: 'CentOS Stream release 9 (x86_64)',
    }
    const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
      props: { resource: { ...defaultResource } },
      global: {
        stubs: {
          FlotoCrudContainer: {
            template: `<table><tbody><tr>
              <slot name="hostName" :item="item" />
              <slot name="ipAddress" :item="item" />
              <slot name="osName" :item="item" />
            </tr></tbody></table>`,
            data: () => ({ item }),
          },
          FlotoDrawer: {
            template:
              '<div><slot name="title" /><slot /><slot name="actions" :hide="() => {}" /></div>',
          },
        },
      },
    })
    const spanTitles = wrapper
      .findAll('td.text-ellipsis span[title]')
      .map((s) => s.attributes('title'))
    expect(spanTitles).toContain(item.hostName)
    expect(spanTitles).toContain(item.osName)
    // ipAddress carries the title on the td itself
    const ipTd = wrapper
      .findAll('td.text-ellipsis')
      .find((td) => td.attributes('title') === item.ipAddress)
    expect(ipTd).toBeDefined()
  })

  describe('download payload (Task 43117)', () => {
    const getExportColumns = () => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: { resource: defaultResource },
      })
      wrapper.vm.$.setupState.handleDownloadAssetDepreciationDetails({
        exportFormat: 'excel',
        enabled: false,
      })
      const [, requestData] = exportAgentActionHistoryApi.mock.calls[0]
      return requestData.columns
    }

    it('sends the patchResult propKey, not result', () => {
      const columns = getExportColumns()
      const propKeys = columns.map((c) => c.propKey)
      expect(propKeys).toContain('patchResult')
      expect(propKeys).not.toContain('result')
    })

    it('posts to the remote_agent_actions download endpoint', () => {
      getExportColumns()
      const [moduleName] = exportAgentActionHistoryApi.mock.calls[0]
      expect(moduleName).toBe('remote_agent_actions')
    })

    it('keeps patchResult in third position with a sequential orderNumber', () => {
      const columns = getExportColumns()
      expect(columns[2]).toMatchObject({ propKey: 'patchResult', orderNumber: 3 })
    })
  })

  describe('reboot / shutdown task', () => {
    const rebootResource = {
      ...defaultResource,
      agentActionType: 'system_reboot',
      shutdownMode: 'allow_skip_or_postpone',
      allowSkip: true,
      allowUserToPostpone: true,
      maxPostponeCount: 3,
      timeFrameSet: [{ time: 3, unit: 'minutes' }],
    }

    const mountReboot = () =>
      shallowMountWithPlugins(AgentActionsViewDrawer, { props: { resource: rebootResource } })

    it('shows agent, status and remark columns without version or credential columns', () => {
      const keys = mountReboot().vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).toEqual([
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'lastStateChangeTime',
        'executionStatus',
        'remark',
      ])
    })

    it('filters on exactly the selected execution status', async () => {
      const { searchAgentActionsInstallationsApi } =
        await import('@/modules/asset-management/api/discovery-agents-api')
      const state = mountReboot().vm.$.setupState
      state.filterType = 'queued_on_endpoint'
      await state.getAgentActions(10, 0)
      expect(searchAgentActionsInstallationsApi.mock.calls[0][1].quals).toContainEqual({
        field: 'executionStatus',
        op: 'in',
        val: 'queued_on_endpoint',
      })
    })

    it('sends an Awaiting Endpoint Delivery search unchanged', async () => {
      const { searchAgentActionsInstallationsApi } =
        await import('@/modules/asset-management/api/discovery-agents-api')
      searchAgentActionsInstallationsApi.mockClear()
      const state = mountReboot().vm.$.setupState
      state.applyCriteria(
        {
          type: 'FlatQualificationRest',
          quals: [
            {
              type: 'RelationalQualificationRest',
              leftOperand: { key: 'executionStatus' },
              operator: 'in',
              rightOperand: {
                type: 'ValueOperandRest',
                value: { type: 'ListEnumValueRest', value: ['awaiting_endpoint_delivery'] },
              },
            },
          ],
        },
        vi.fn()
      )
      await state.getAgentActions(10, 0)

      const sentQuals = searchAgentActionsInstallationsApi.mock.calls[0][1].quals
      expect(sentQuals[0].rightOperand.value).toEqual({
        type: 'ListEnumValueRest',
        value: ['awaiting_endpoint_delivery'],
      })
    })

    it('leaves a search on any other execution status alone', async () => {
      const { searchAgentActionsInstallationsApi } =
        await import('@/modules/asset-management/api/discovery-agents-api')
      searchAgentActionsInstallationsApi.mockClear()
      const state = mountReboot().vm.$.setupState
      state.applyCriteria(
        {
          type: 'FlatQualificationRest',
          quals: [
            {
              type: 'RelationalQualificationRest',
              leftOperand: { key: 'executionStatus' },
              operator: 'in',
              rightOperand: {
                type: 'ValueOperandRest',
                value: { type: 'ListEnumValueRest', value: ['failed'] },
              },
            },
          ],
        },
        vi.fn()
      )
      await state.getAgentActions(10, 0)

      const sentQuals = searchAgentActionsInstallationsApi.mock.calls[0][1].quals
      expect(sentQuals[0].rightOperand.value).toEqual({
        type: 'ListEnumValueRest',
        value: ['failed'],
      })
    })

    it('uses the first result line as the remark', () => {
      const state = mountReboot().vm.$.setupState
      expect(state.remarkOf({ result: 'Rebooted at 10:02\nexecution log' })).toBe(
        'Rebooted at 10:02'
      )
      expect(state.remarkOf({})).toBe('')
    })

    it('lists the postpone intervals in the configuration block', () => {
      expect(mountReboot().vm.$.setupState.postponeIntervals).toBe('minutes_count')
    })

    it('reads the configuration block with the labels the spec lists', () => {
      const html = mountReboot().html()
      expect(html).toContain('shutdown_mode')
      expect(html).toContain('skip_allowed')
      expect(html).toContain('allowed_postpone_intervals')
      expect(html).toContain('postpone_allowed_and_up_to_how_many_times')
      expect(html).toContain('remind_user_before_task_and_frequency')
      expect(html).toContain('description')
    })

    it('shows the reminder lead time and how often it repeats as one line', () => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: {
          resource: { ...rebootResource, reminderBeforeMinutes: 15, notifyEveryMinutes: 5 },
        },
      })
      expect(wrapper.vm.$.setupState.reminderAndFrequency).toBe('reminder_lead_every_frequency')
    })

    it('shows a dash for the reminder when the task never prompts', () => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: { resource: { ...rebootResource, reminderBeforeMinutes: 0 } },
      })
      expect(wrapper.vm.$.setupState.reminderAndFrequency).toBe('---')
    })

    it('shows a dash for the intervals when the user may not postpone', () => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: { resource: { ...rebootResource, allowUserToPostpone: false } },
      })
      expect(wrapper.html()).toContain('---')
    })
  })

  describe('announcement task', () => {
    const announcementResource = {
      ...defaultResource,
      agentActionType: 'announcement',
      announcementConfig: {
        title: 'Office closed',
        message: 'Closed Friday',
        showMode: 'repeat',
        repeatEvery: 2,
        repeatUnit: 'hours',
        numberOfTimes: 5,
        allowDontShowAgain: true,
      },
    }

    const mountAnnouncement = (resource = announcementResource) =>
      shallowMountWithPlugins(AgentActionsViewDrawer, { props: { resource } })

    it('shows ID, agent, status and remark columns without version or credential columns', () => {
      const keys = mountAnnouncement().vm.$.setupState.tableColumns.map((c) => c.key)
      expect(keys).toEqual([
        'name',
        'agentName',
        'hostName',
        'ipAddress',
        'osName',
        'lastStateChangeTime',
        'executionStatus',
        'remark',
      ])
    })

    it('shows the configuration block with title, message, frequency and stop permission', () => {
      const wrapper = mountAnnouncement()
      expect(wrapper.find('#announcement-configuration').exists()).toBe(true)
      expect(wrapper.find('#power-action-configuration').exists()).toBe(false)
      expect(wrapper.find('#announcement-title-value').text()).toBe('Office closed')
      expect(wrapper.find('#announcement-message-value').text()).toBe('Closed Friday')
      expect(wrapper.vm.$.setupState.announcementShowText).toBe('announcement_repeat_summary')
      expect(wrapper.find('#announcement-dont-show-again-value').text()).toBe('allowed')
    })

    it('shows Once and hides the stop permission for a one-time announcement', () => {
      const wrapper = mountAnnouncement({
        ...announcementResource,
        announcementConfig: { title: 'T', message: 'M', showMode: 'once' },
      })
      expect(wrapper.find('#announcement-show-value').text()).toBe('once')
      expect(wrapper.find('#announcement-dont-show-again-value').exists()).toBe(false)
    })

    it('does not show the announcement block for other task types', () => {
      const wrapper = shallowMountWithPlugins(AgentActionsViewDrawer, {
        props: { resource: { ...defaultResource } },
      })
      expect(wrapper.find('#announcement-configuration').exists()).toBe(false)
    })
  })
})
