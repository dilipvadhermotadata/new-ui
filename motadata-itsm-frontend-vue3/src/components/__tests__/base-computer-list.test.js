import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: vi.fn((k) => k), tc: vi.fn((k) => k) }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => '/test'),
  })),
}))

vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: {
    name: 'ResourceListTitle',
    template: '<div />',
    props: ['name', 'link', 'internalLink'],
  },
}))

vi.mock('@components/data-picker/architecture-picker.vue', () => ({
  default: { name: 'ArchitecturePicker', template: '<div />' },
}))

vi.mock('@components/data-picker/system-health-picker.vue', () => ({
  default: { name: 'SystemHealthPicker', template: '<div />' },
}))

vi.mock('@modules/computer/computer-api', () => ({
  searchComputerApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@modules/computer/components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

vi.mock('@modules/patch-management/api/remote-office-api.js', () => ({
  getRemoteOfficesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn().mockResolvedValue({ optForMoreSecureCommunication: false }),
  getDiscoverPollerConfigApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@components/search/sources', () => ({
  computerExcludeSearchParams: ['param1', 'param2'],
  endpointAgentIdSearchParams: () => [{ name: 'agent_id', paramName: 'agentName' }],
}))

vi.mock('@data/form', () => ({
  getOperatorMaps: vi.fn(() => ({
    listCaseInsensitive: [{ key: 'in' }],
    tag: [{ key: 'tag_contains' }],
    empty_not_empty: [{ key: 'is_empty' }],
  })),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-id'),
}))

vi.mock('@constants', () => ({
  default: {
    PATCH_COMPUTERS: 'patch_computers',
    AGENT: 'agent',
    PACKAGES_REMOTE_DEPLOYMENT: 'packages_remote_deployment',
    REGISRTY_REMOTE_DEPLOYMENT: 'registry_remote_deployment',
    ASSET_CONFIGURATION: 'asset_configuration',
    PACKAGES_COMPUTERS: 'packages_computers',
  },
}))

vi.mock('lodash/cloneDeep', () => ({
  default: vi.fn((v) => JSON.parse(JSON.stringify(v))),
}))

vi.mock('lodash/uniq', () => ({
  default: vi.fn((v) => [...new Set(v)]),
}))

// Component under test — a test must import its subject to mount it. The
// "no global Floto imports" rule targets app code, not specs.
// nosemgrep: no-import-floto-components
import FlotoComputerList from '../_base-computer-list.vue'
import {
  getAgentSettingApi,
  getDiscoverPollerConfigApi,
} from '@modules/asset-management/api/discovery-agents-api'
import { searchComputerApi } from '@modules/computer/computer-api'
import { getRemoteOfficesApi } from '@modules/patch-management/api/remote-office-api.js'

describe('FlotoComputerList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAgentSettingApi.mockResolvedValue({ optForMoreSecureCommunication: false })
    searchComputerApi.mockResolvedValue({ items: [] })
    getRemoteOfficesApi.mockResolvedValue({ items: [] })
    getDiscoverPollerConfigApi.mockResolvedValue({ items: [] })
  })

  const factory = (props = {}, opts = {}) =>
    shallowMount(FlotoComputerList, {
      props,
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div class="stub-FlotoCrudContainer"><slot /></div>',
            props: [
              'asTable',
              'scrollable',
              'moduleName',
              'fetchFn',
              'deleteFn',
              'columns',
              'selectable',
            ],
          },
        },
      },
      ...opts,
    })

  // ────────────────────────────────────────────────────────────
  // Rendering
  // ────────────────────────────────────────────────────────────
  describe('rendering', () => {
    it('renders without errors', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders FlotoCrudContainer after loading', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    })

    it('renders FlotoCrudContainer', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // onMounted — getAgentSettingApi
  // ────────────────────────────────────────────────────────────
  describe('onMounted', () => {
    it('calls getAgentSettingApi on mount', async () => {
      factory()
      await flushPromises()
      expect(getAgentSettingApi).toHaveBeenCalled()
    })

    it('sets loading to false after API resolves', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.vm.loading).toBe(false)
    })

    it('sets optForMoreSecureCommunication from API response', async () => {
      getAgentSettingApi.mockResolvedValueOnce({ optForMoreSecureCommunication: true })
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.vm.optForMoreSecureCommunication).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // Props defaults
  // ────────────────────────────────────────────────────────────
  describe('props defaults', () => {
    it('defaults moduleName to PATCH_COMPUTERS', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('moduleName')).toBe('patch_computers')
    })

    it('defaults hasActions to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('hasActions')).toBe(false)
    })

    it('defaults searchable to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('searchable')).toBe(false)
    })

    it('defaults scrollable to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('scrollable')).toBe(false)
    })

    it('defaults selectable to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('selectable')).toBe(false)
    })

    it('defaults includePlatformQual to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('includePlatformQual')).toBe(false)
    })

    it('renders the detail empty state in the crud container no-data slot', async () => {
      const wrapper = factory(
        { emptySubtitle: 'why empty' },
        {
          global: {
            stubs: {
              FlotoCrudContainer: {
                name: 'FlotoCrudContainer',
                template: '<div class="stub-FlotoCrudContainer"><slot name="no-data" /></div>',
              },
            },
          },
        }
      )
      await flushPromises()
      const empty = wrapper.findComponent({ name: 'DetailEmptyState' })
      expect(empty.exists()).toBe(true)
      expect(empty.props('title')).toBe('no_endpoints_found')
      expect(empty.props('subtitle')).toBe('why empty')
      expect(empty.props('icon')).toBe('computer')
    })

    it('defaults hiddenColumns to empty array', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('hiddenColumns')).toEqual([])
    })

    it('defaults excludeSearchParams to empty array', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('excludeSearchParams')).toEqual([])
    })

    it('defaults hoverableActions to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('hoverableActions')).toBe(false)
    })

    it('defaults allowBulkAction to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('allowBulkAction')).toBe(false)
    })

    it('defaults allowManualPatchAction to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('allowManualPatchAction')).toBe(false)
    })

    it('defaults disableRoute to false', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.props('disableRoute')).toBe(false)
    })
  })

  // ────────────────────────────────────────────────────────────
  // tableColumns computed
  // ────────────────────────────────────────────────────────────
  describe('tableColumns', () => {
    it('includes all default columns when no hiddenColumns', async () => {
      const wrapper = factory()
      await flushPromises()
      const columns = wrapper.vm.tableColumns
      const keys = columns.map((c) => c.key)
      expect(keys).toContain('name')
      expect(keys).toContain('hostName')
      expect(keys).toContain('ipAddress')
      expect(keys).toContain('pollerId')
      expect(keys).toContain('credentialProfileName')
      expect(keys).toContain('osName')
      expect(keys).toContain('agentVersion')
      expect(keys).toContain('servicePack')
      expect(keys).toContain('architecture')
      expect(keys).toContain('loggedOnUser')
      expect(keys).toContain('patchEnabled')
      expect(keys).toContain('healthType')
      expect(keys).toContain('remoteOfficeId')
    })

    it('does NOT include actions column when hasActions is false', async () => {
      const wrapper = factory({ hasActions: false })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('actions')
    })

    it('includes actions column when hasActions is true', async () => {
      const wrapper = factory({ hasActions: true })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('actions')
    })

    it('hides servicePack when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['servicePack'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('servicePack')
    })

    it('hides architecture when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['architecture'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('architecture')
    })

    it('hides loggedOnUser when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['loggedOnUser'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('loggedOnUser')
    })

    it('hides patchEnabled when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['patchEnabled'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('patchEnabled')
    })

    it('hides healthType when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['healthType'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('healthType')
    })

    it('hides remoteOfficeId when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['remoteOfficeId'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('remoteOfficeId')
    })

    it('hides multiple columns simultaneously', async () => {
      const wrapper = factory({ hiddenColumns: ['servicePack', 'architecture', 'healthType'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('servicePack')
      expect(keys).not.toContain('architecture')
      expect(keys).not.toContain('healthType')
      expect(keys).toContain('loggedOnUser')
      expect(keys).toContain('patchEnabled')
    })

    it('includes rebootRequired column by default', async () => {
      const wrapper = factory()
      await flushPromises()
      const col = wrapper.vm.tableColumns.find((c) => c.key === 'rebootRequired')
      expect(col).toBeDefined()
      expect(col.name).toBe('reboot_required')
    })

    it('hides rebootRequired when in hiddenColumns', async () => {
      const wrapper = factory({ hiddenColumns: ['rebootRequired'] })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).not.toContain('rebootRequired')
    })

    it('includes rebootRequired column for agent-context lists (showAgentId)', async () => {
      const wrapper = factory({ showAgentId: true })
      await flushPromises()
      const keys = wrapper.vm.tableColumns.map((c) => c.key)
      expect(keys).toContain('rebootRequired')
    })

    it('name column has 150px width', async () => {
      const wrapper = factory()
      await flushPromises()
      const nameCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(nameCol.width).toBe('150px')
    })

    it('actions column has 120px width', async () => {
      const wrapper = factory({ hasActions: true })
      await flushPromises()
      const actionsCol = wrapper.vm.tableColumns.find((c) => c.key === 'actions')
      expect(actionsCol.width).toBe('120px')
    })

    it('ipAddress column has 100px minWidth', async () => {
      const wrapper = factory()
      await flushPromises()
      const ipCol = wrapper.vm.tableColumns.find((c) => c.key === 'ipAddress')
      expect(ipCol.minWidth).toBe('100px')
    })
  })

  describe('rebootRequired cell', () => {
    const mountWithRebootSlot = (item) =>
      factory(
        {},
        {
          global: {
            stubs: {
              FlotoCrudContainer: {
                name: 'FlotoCrudContainer',
                template:
                  '<div class="stub-FlotoCrudContainer"><slot name="rebootRequired" :item="item" /></div>',
                data: () => ({ item }),
              },
            },
          },
        }
      )

    it('renders "yes" when the endpoint requires a reboot', async () => {
      const wrapper = mountWithRebootSlot({ id: 1, rebootRequired: true })
      await flushPromises()
      expect(wrapper.find('td').text()).toBe('yes')
    })

    it('renders "no" when the endpoint does not require a reboot', async () => {
      const wrapper = mountWithRebootSlot({ id: 1, rebootRequired: false })
      await flushPromises()
      expect(wrapper.find('td').text()).toBe('no')
    })
  })

  // ────────────────────────────────────────────────────────────
  // cardColumns computed — the card view's own compact field set
  // ────────────────────────────────────────────────────────────
  describe('cardColumns', () => {
    it('has exactly the reference card fields, in order', async () => {
      const wrapper = factory()
      await flushPromises()
      const keys = wrapper.vm.cardColumns.map((c) => c.key)
      expect(keys).toEqual([
        'ipAddress',
        'pollerId',
        'osName',
        'credentialProfileName',
        'agentVersion',
        'servicePack',
        'architecture',
        'loggedOnUser',
        'healthType',
        'remoteOfficeId',
      ])
    })

    it('drops hiddenColumns keys, same as the table view', async () => {
      const wrapper = factory({ hiddenColumns: ['healthType', 'remoteOfficeId'] })
      await flushPromises()
      const keys = wrapper.vm.cardColumns.map((c) => c.key)
      expect(keys).not.toContain('healthType')
      expect(keys).not.toContain('remoteOfficeId')
      expect(keys).toContain('ipAddress')
    })
  })

  // ────────────────────────────────────────────────────────────
  // showAgentId — first column label (Agent ID vs Endpoint ID)
  // ────────────────────────────────────────────────────────────
  describe('showAgentId column label', () => {
    it('labels the first column "endpoint_id" by default', async () => {
      const wrapper = factory()
      await flushPromises()
      const idCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(idCol.name).toBe('endpoint_id')
    })

    it('labels the first column "agent_id" when showAgentId is true', async () => {
      const wrapper = factory({ showAgentId: true })
      await flushPromises()
      const idCol = wrapper.vm.tableColumns.find((c) => c.key === 'name')
      expect(idCol.name).toBe('agent_id')
    })

    it('keeps the column key as "name" regardless of showAgentId', async () => {
      const wrapper = factory({ showAgentId: true })
      await flushPromises()
      // Key stays 'name' so the single #name slot renders in both contexts.
      expect(wrapper.vm.tableColumns.map((c) => c.key)).toContain('name')
      expect(wrapper.vm.tableColumns.map((c) => c.key)).not.toContain('agentName')
    })
  })

  // ────────────────────────────────────────────────────────────
  // deleteItemLabel — guarded delete-confirmation label
  // ────────────────────────────────────────────────────────────
  describe('deleteItemLabel', () => {
    it('defaults to the "computer" label', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.vm.deleteItemLabel).toBe('computer')
    })

    it('uses the provided itemLabel', async () => {
      const wrapper = factory({ itemLabel: 'agent' })
      await flushPromises()
      expect(wrapper.vm.deleteItemLabel).toBe('agent')
    })

    it('falls back to "computer" when itemLabel is empty', async () => {
      const wrapper = factory({ itemLabel: '' })
      await flushPromises()
      expect(wrapper.vm.deleteItemLabel).toBe('computer')
    })
  })

  // ────────────────────────────────────────────────────────────
  // handleAdditionSearchParams computed
  // ────────────────────────────────────────────────────────────
  describe('handleAdditionSearchParams', () => {
    it('returns empty array when mode is not missing/installed/ignored', async () => {
      const wrapper = factory({ mode: undefined })
      await flushPromises()
      expect(wrapper.vm.handleAdditionSearchParams).toEqual([])
    })

    it('returns search params for "missing" mode', async () => {
      const wrapper = factory({ mode: 'missing' })
      await flushPromises()
      const params = wrapper.vm.handleAdditionSearchParams
      expect(params).toHaveLength(2)
      expect(params[0].paramName).toBe('endPointName')
      expect(params[0].inputType).toBe('multiStringValue')
      expect(params[1].paramName).toBe('agentTags')
      expect(params[1].inputType).toBe('tags')
    })

    it('returns search params for "installed" mode', async () => {
      const wrapper = factory({ mode: 'installed' })
      await flushPromises()
      const params = wrapper.vm.handleAdditionSearchParams
      expect(params).toHaveLength(2)
    })

    it('returns search params for "ignored" mode', async () => {
      const wrapper = factory({ mode: 'ignored' })
      await flushPromises()
      const params = wrapper.vm.handleAdditionSearchParams
      expect(params).toHaveLength(2)
    })

    it('agentName param has correct exclusive and allowedModules', async () => {
      const wrapper = factory({ mode: 'missing' })
      await flushPromises()
      const agentParam = wrapper.vm.handleAdditionSearchParams[0]
      expect(agentParam.exclusive).toBe(true)
      expect(agentParam.allowedModules).toEqual(['agent'])
    })

    it('agentTags param includes tag and empty_not_empty operators', async () => {
      const wrapper = factory({ mode: 'missing' })
      await flushPromises()
      const tagsParam = wrapper.vm.handleAdditionSearchParams[1]
      expect(tagsParam.operators).toEqual([{ key: 'tag_contains' }, { key: 'is_empty' }])
    })
  })

  // ────────────────────────────────────────────────────────────
  // handleExcludeSearchParams computed
  // ────────────────────────────────────────────────────────────
  describe('handleExcludeSearchParams', () => {
    it('returns computerExcludeSearchParams when excludeSearchParams is empty', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['param1', 'param2'])
    })

    it('returns ASSET_CONFIGURATION exclusions with healthType appended', async () => {
      const wrapper = factory({
        excludeSearchParams: ['custom1'],
        moduleName: 'asset_configuration',
      })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['custom1', 'healthType'])
    })

    it('returns default excludeSearchParams for unknown module with excludeSearchParams', async () => {
      const wrapper = factory({
        excludeSearchParams: ['custom1'],
        moduleName: 'unknown_module',
      })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['custom1'])
    })

    // Regression: missing/installed/ignored modes inject endPointName + agentTags
    // via handleAdditionSearchParams, so the default `name` and `tags` params must
    // be excluded — otherwise the search dropdown shows "Tags" (and the ID/name
    // entry) twice. A prior bug unconditionally overwrote this exclusion.
    it('excludes default name and tags for missing mode when excludeSearchParams is empty', async () => {
      const wrapper = factory({ mode: 'missing' })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['param1', 'param2', 'name', 'tags'])
    })

    it('excludes default name and tags for installed mode when excludeSearchParams is empty', async () => {
      const wrapper = factory({ mode: 'installed' })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toContain('tags')
      expect(wrapper.vm.handleExcludeSearchParams).toContain('name')
    })

    it('does NOT exclude name/tags when mode is absent and excludeSearchParams is empty', async () => {
      const wrapper = factory({ mode: undefined })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['param1', 'param2'])
    })

    it('keeps Reboot Required searchable for agent-context lists (showAgentId)', async () => {
      const wrapper = factory({ showAgentId: true })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).not.toContain('rebootRequired')
    })

    it('does not append Reboot Required to caller exclusions for agent-context lists', async () => {
      const wrapper = factory({ showAgentId: true, excludeSearchParams: ['custom1'] })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).not.toContain('rebootRequired')
    })

    it('keeps Reboot Required searchable on endpoint lists', async () => {
      const wrapper = factory({ excludeSearchParams: ['custom1'] })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).not.toContain('rebootRequired')
    })
  })

  // ────────────────────────────────────────────────────────────
  // Bug 51176 — the ID filter must query the value the Agent ID column shows
  // ────────────────────────────────────────────────────────────
  describe('agent ID search filter', () => {
    const paramNames = (wrapper) => wrapper.vm.handleAdditionSearchParams.map((p) => p.paramName)

    it('filters by agentName instead of name on agent lists', async () => {
      const wrapper = factory({ showAgentId: true })
      await flushPromises()
      expect(paramNames(wrapper)).toEqual(['agentName'])
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['param1', 'param2', 'name'])
    })

    it('keeps caller exclusions and still drops name on agent lists', async () => {
      const wrapper = factory({ showAgentId: true, excludeSearchParams: ['custom1'] })
      await flushPromises()
      expect(wrapper.vm.handleExcludeSearchParams).toEqual(['custom1', 'name'])
    })

    it('keeps the mode params alongside the agent ID filter', async () => {
      const wrapper = factory({ showAgentId: true, mode: 'missing' })
      await flushPromises()
      expect(paramNames(wrapper)).toEqual(['agentName', 'endPointName', 'agentTags'])
    })

    it('leaves endpoint lists on the default name filter', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(paramNames(wrapper)).toEqual([])
      expect(wrapper.vm.handleExcludeSearchParams).not.toContain('name')
    })
  })

  // ────────────────────────────────────────────────────────────
  // fetchTicketFn
  // ────────────────────────────────────────────────────────────
  describe('fetchTicketFn', () => {
    it('calls searchComputerApi when no custom fetchFn is provided', async () => {
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith({}, { quals: [] }, 10, 0)
    })

    it('calls custom fetchFn when provided', async () => {
      const customFetch = vi.fn().mockResolvedValue({ items: [] })
      const wrapper = factory({ fetchFn: customFetch })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(customFetch).toHaveBeenCalledWith({}, { quals: [] }, 10, 0)
      expect(searchComputerApi).not.toHaveBeenCalled()
    })

    it('passes excludedIds in filters when provided', async () => {
      const wrapper = factory({ excludedIds: [1, 2, 3] })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith(
        expect.objectContaining({ excludedIds: [1, 2, 3] }),
        expect.anything(),
        10,
        0
      )
    })

    it('passes ids in filters when provided', async () => {
      const wrapper = factory({ ids: [10, 20] })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith(
        expect.objectContaining({ ids: [10, 20] }),
        expect.anything(),
        10,
        0
      )
    })

    it('adds platform filter when includePlatformQual is true and module is not PACKAGES_COMPUTERS', async () => {
      const wrapper = factory({ includePlatformQual: true, moduleName: 'some_module' })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith(
        expect.objectContaining({ platform: 'windows' }),
        expect.anything(),
        10,
        0
      )
    })

    it('does NOT add platform filter when moduleName is PACKAGES_COMPUTERS', async () => {
      const wrapper = factory({ includePlatformQual: true, moduleName: 'packages_computers' })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith(
        expect.not.objectContaining({ platform: 'windows' }),
        expect.anything(),
        10,
        0
      )
    })

    it('adds autoDeploymentPlatform filter when platform prop is set', async () => {
      const wrapper = factory({ platform: 'linux' })
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      expect(searchComputerApi).toHaveBeenCalledWith(
        expect.objectContaining({ autoDeploymentPlatform: 'linux' }),
        expect.anything(),
        10,
        0
      )
    })

    it('fetches remote offices when items have remoteOfficeIds', async () => {
      searchComputerApi.mockResolvedValueOnce({
        items: [{ id: 1, remoteOfficeId: 100, pollerId: null }],
      })
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      await flushPromises()
      expect(getRemoteOfficesApi).toHaveBeenCalledWith({ ids: [100] }, undefined, undefined, {
        archived: true,
      })
    })

    it('fetches pollers when items have pollerIds', async () => {
      searchComputerApi.mockResolvedValueOnce({
        items: [{ id: 1, remoteOfficeId: null, pollerId: 200 }],
      })
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.fetchTicketFn(10, 0)
      await flushPromises()
      expect(getDiscoverPollerConfigApi).toHaveBeenCalledWith({ ids: [200] })
    })

    it('does NOT fetch remote offices when items list is empty', async () => {
      searchComputerApi.mockResolvedValueOnce({ items: [] })
      const wrapper = factory()
      await flushPromises()
      getRemoteOfficesApi.mockClear()
      await wrapper.vm.fetchTicketFn(10, 0)
      await flushPromises()
      expect(getRemoteOfficesApi).not.toHaveBeenCalled()
    })

    it('returns data from searchComputerApi', async () => {
      const mockData = { items: [{ id: 1, remoteOfficeId: null, pollerId: null }] }
      searchComputerApi.mockResolvedValueOnce(mockData)
      const wrapper = factory()
      await flushPromises()
      const result = await wrapper.vm.fetchTicketFn(10, 0)
      expect(result).toEqual(mockData)
    })

    it('returns data from custom fetchFn', async () => {
      const mockData = { items: [{ id: 5, remoteOfficeId: null, pollerId: null }] }
      const customFetch = vi.fn().mockResolvedValue(mockData)
      const wrapper = factory({ fetchFn: customFetch })
      await flushPromises()
      const result = await wrapper.vm.fetchTicketFn(10, 0)
      expect(result).toEqual(mockData)
    })
  })

  // ────────────────────────────────────────────────────────────
  // deleteComputerFn
  // ────────────────────────────────────────────────────────────
  describe('deleteComputerFn', () => {
    it('calls custom deleteFn when provided', async () => {
      const customDelete = vi.fn().mockResolvedValue({ success: true })
      const wrapper = factory({ deleteFn: customDelete })
      await flushPromises()
      const result = await wrapper.vm.deleteComputerFn({ id: 1 })
      expect(customDelete).toHaveBeenCalledWith({ id: 1 })
      expect(result).toEqual({ success: true })
    })

    it('returns empty resolved promise when no deleteFn', async () => {
      const wrapper = factory()
      await flushPromises()
      const result = await wrapper.vm.deleteComputerFn({ id: 1 })
      expect(result).toEqual({})
    })
  })

  // ────────────────────────────────────────────────────────────
  // applyCriteria
  // ────────────────────────────────────────────────────────────
  describe('applyCriteria', () => {
    it('updates searchCriterias and calls refreshList', async () => {
      const wrapper = factory()
      await flushPromises()
      const refreshList = vi.fn()
      const newCriteria = { quals: [{ field: 'name', value: 'test' }] }
      wrapper.vm.applyCriteria(newCriteria, refreshList)
      expect(wrapper.vm.searchCriterias).toEqual(newCriteria)
      expect(refreshList).toHaveBeenCalled()
    })
  })

  // ────────────────────────────────────────────────────────────
  // stickActionFor / unStickActionFor
  // ────────────────────────────────────────────────────────────
  describe('stickActionFor / unStickActionFor', () => {
    it('adds item id to actionSticked', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.stickActionFor({ id: 1 })
      expect(wrapper.vm.actionSticked).toContain(1)
    })

    it('does not duplicate ids in actionSticked', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.stickActionFor({ id: 1 })
      wrapper.vm.stickActionFor({ id: 1 })
      expect(wrapper.vm.actionSticked.filter((id) => id === 1)).toHaveLength(1)
    })

    it('removes item id from actionSticked', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.stickActionFor({ id: 1 })
      wrapper.vm.stickActionFor({ id: 2 })
      wrapper.vm.unStickActionFor({ id: 1 })
      expect(wrapper.vm.actionSticked).not.toContain(1)
      expect(wrapper.vm.actionSticked).toContain(2)
    })

    it('handles unstick when actionSticked is empty', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.unStickActionFor({ id: 999 })
      expect(wrapper.vm.actionSticked).toEqual([])
    })
  })

  // ────────────────────────────────────────────────────────────
  // getRemoteOfficeName / getPollerName
  // ────────────────────────────────────────────────────────────
  describe('getRemoteOfficeName', () => {
    it('returns name when remote office is found', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.remoteOfficeList = [{ id: 1, name: 'Office A' }]
      expect(wrapper.vm.getRemoteOfficeName(1)).toBe('Office A')
    })

    it('returns undefined when remote office is not found', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.remoteOfficeList = []
      expect(wrapper.vm.getRemoteOfficeName(999)).toBeUndefined()
    })
  })

  describe('getPollerName', () => {
    it('returns name when poller is found', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.pollerList = [{ id: 1, name: 'Poller X' }]
      expect(wrapper.vm.getPollerName(1)).toBe('Poller X')
    })

    it('returns "---" when poller is not found', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.pollerList = []
      expect(wrapper.vm.getPollerName(999)).toBe('---')
    })

    it('returns "---" when poller has no name', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.pollerList = [{ id: 1, name: '' }]
      expect(wrapper.vm.getPollerName(1)).toBe('---')
    })
  })

  // ────────────────────────────────────────────────────────────
  // handleDelete
  // ────────────────────────────────────────────────────────────
  describe('handleDelete', () => {
    it('emits "delete" with ids', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.handleDelete([1, 2, 3])
      expect(wrapper.emitted('delete')).toBeTruthy()
      expect(wrapper.emitted('delete')[0]).toEqual([[1, 2, 3]])
    })
  })

  // ────────────────────────────────────────────────────────────
  // selection-change event
  // ────────────────────────────────────────────────────────────
  describe('selection-change', () => {
    it('emits selection-change from FlotoCrudContainer', async () => {
      const wrapper = factory({ selectable: true })
      await flushPromises()
      const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      crud.vm.$emit('selection-change', [1, 2])
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('selection-change')).toBeTruthy()
      expect(wrapper.emitted('selection-change')[0]).toEqual([[1, 2]])
    })
  })

  // ────────────────────────────────────────────────────────────
  // refresh exposed method
  // ────────────────────────────────────────────────────────────
  describe('refresh', () => {
    it('is exposed via defineExpose', async () => {
      const wrapper = factory()
      await flushPromises()
      expect(typeof wrapper.vm.refresh).toBe('function')
    })

    it('calls listRef.refresh when available', async () => {
      const wrapper = factory()
      await flushPromises()
      const mockRefresh = vi.fn()
      wrapper.vm.listRef = { refresh: mockRefresh }
      wrapper.vm.refresh()
      expect(mockRefresh).toHaveBeenCalled()
    })

    it('does not throw when listRef is null', async () => {
      const wrapper = factory()
      await flushPromises()
      wrapper.vm.listRef = null
      expect(() => wrapper.vm.refresh()).not.toThrow()
    })
  })

  // ────────────────────────────────────────────────────────────
  // Card view — #list-items renders a real MRow/MCol grid, 3 cards per row
  // ────────────────────────────────────────────────────────────
  describe('card view grid', () => {
    const items = [
      { id: 1, name: 'EP-1', hostName: 'host-1', osName: 'Windows 11' },
      { id: 2, name: 'EP-2', hostName: 'host-2', osName: 'Ubuntu Linux' },
      { id: 3, name: 'EP-3', hostName: 'host-3', osName: 'macOS 14' },
      { id: 4, name: 'EP-4', hostName: 'host-4', osName: 'Windows 10' },
    ]

    // Renders #list-items with the same scoped-slot shape FlotoCrudContainer
    // actually provides, so the component's own EntityCardGrid/EntityCardItem
    // markup renders for real instead of being swallowed by a plain stub.
    // EntityCardGrid must opt out of shallowMount's auto-stubbing (`false`)
    // — it owns the MRow/MCol chunking, and a shallow stub would swallow its
    // scoped default slot, leaving every card's `item` undefined.
    const cardFactory = (props = {}, extraStubs = {}) =>
      shallowMount(FlotoComputerList, {
        props: { cardView: true, ...props },
        global: {
          stubs: {
            EntityCardGrid: false,
            ...extraStubs,
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template: '<div><slot name="list-items" v-bind="listItemsProps" /></div>',
              props: [
                'asTable',
                'scrollable',
                'moduleName',
                'fetchFn',
                'deleteFn',
                'columns',
                'selectable',
              ],
              data() {
                return {
                  listItemsProps: {
                    items,
                    toggleSelectItem: vi.fn(),
                    selectedItemIds: [],
                    remove: vi.fn(),
                  },
                }
              },
            },
          },
        },
      })

    it('isCardView is true once cardView prop is set and viewMode defaults to card', async () => {
      const wrapper = cardFactory()
      await flushPromises()
      expect(wrapper.vm.isCardView).toBe(true)
    })

    it('chunks items into rows of 3', async () => {
      const wrapper = cardFactory()
      await flushPromises()
      const rows = wrapper
        .findAllComponents({ name: 'MRow' })
        .filter((r) => r.classes('entity-card-grid-row'))
      expect(rows).toHaveLength(2)
    })

    it('renders one MCol + EntityCardItem per item', async () => {
      const wrapper = cardFactory()
      await flushPromises()
      const cards = wrapper.findAllComponents({ name: 'EntityCardItem' })
      expect(cards).toHaveLength(4)
    })

    it('shows a card its remote office name once the office list has loaded, else ---', async () => {
      const cell = {
        name: 'EntityCardItem',
        props: ['item'],
        template: '<div class="card"><slot name="field-remoteOfficeId" :value="100" /></div>',
      }
      const tooltip = { template: '<div><slot name="trigger" /></div>' }
      searchComputerApi.mockResolvedValueOnce({
        items: [{ id: 1, remoteOfficeId: 100, pollerId: null }],
      })
      getRemoteOfficesApi.mockResolvedValueOnce({ items: [{ id: 100, name: 'Head Office' }] })
      const wrapper = cardFactory(
        {},
        { EntityCardItem: cell, MTooltip: tooltip, MTag: { template: '<span><slot /></span>' } }
      )
      await flushPromises()
      expect(wrapper.findAll('.card')[0].text()).toBe('---')
      await wrapper.vm.fetchTicketFn(10, 0)
      await flushPromises()
      expect(wrapper.findAll('.card')[0].text()).toBe('Head Office')
    })

    it('last row holds the remainder (1 card, not padded to 3)', async () => {
      const wrapper = cardFactory()
      await flushPromises()
      const rows = wrapper
        .findAllComponents({ name: 'MRow' })
        .filter((r) => r.classes('entity-card-grid-row'))
      const lastRowCards = rows[1].findAllComponents({ name: 'EntityCardItem' })
      expect(lastRowCards).toHaveLength(1)
    })

    it('passes each card its host name, id pill and card columns', async () => {
      const wrapper = cardFactory()
      await flushPromises()
      const first = wrapper.findAllComponents({ name: 'EntityCardItem' })[0]
      expect(first.props('title')).toBe('host-1')
      expect(first.props('displayId')).toBe('EP-1')
      expect(first.props('columns').map((c) => c.key)).toEqual([
        'ipAddress',
        'pollerId',
        'osName',
        'credentialProfileName',
        'agentVersion',
        'servicePack',
        'architecture',
        'loggedOnUser',
        'healthType',
        'remoteOfficeId',
      ])
    })

    it('uses agentName for the id pill when showAgentId is true', async () => {
      const wrapper = cardFactory({ showAgentId: true })
      await flushPromises()
      // items don't define agentName, so this should read agentName (undefined,
      // which EntityCardItem's displayId prop defaults to '') rather than name.
      const first = wrapper.findAllComponents({ name: 'EntityCardItem' })[0]
      expect(first.props('displayId')).toBe('')
    })
  })

  // ────────────────────────────────────────────────────────────
  // getRemoteOffice / getPollers (internal fetch methods)
  // ────────────────────────────────────────────────────────────
  describe('getRemoteOffice', () => {
    it('populates remoteOfficeList from API', async () => {
      getRemoteOfficesApi.mockResolvedValueOnce({
        items: [
          { id: 1, name: 'Office A' },
          { id: 2, name: 'Office B' },
        ],
      })
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.getRemoteOffice([1, 2])
      await flushPromises()
      expect(wrapper.vm.remoteOfficeList).toEqual([
        { id: 1, name: 'Office A' },
        { id: 2, name: 'Office B' },
      ])
    })

    it('calls getRemoteOfficesApi with archived flag', async () => {
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.getRemoteOffice([1])
      expect(getRemoteOfficesApi).toHaveBeenCalledWith({ ids: [1] }, undefined, undefined, {
        archived: true,
      })
    })
  })

  describe('getPollers', () => {
    it('populates pollerList from API', async () => {
      getDiscoverPollerConfigApi.mockResolvedValueOnce({
        items: [{ id: 10, name: 'Poller 1' }],
      })
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.getPollers([10])
      await flushPromises()
      expect(wrapper.vm.pollerList).toEqual([{ id: 10, name: 'Poller 1' }])
    })

    it('calls getDiscoverPollerConfigApi with ids', async () => {
      const wrapper = factory()
      await flushPromises()
      await wrapper.vm.getPollers([10, 20])
      expect(getDiscoverPollerConfigApi).toHaveBeenCalledWith({ ids: [10, 20] })
    })
  })

  describe('header-controls slot', () => {
    // The shared stub above renders only the default slot; the header lives in
    // the container's #add-controls slot, so render that one here.
    const mountWithHeader = (props = {}) =>
      shallowMount(FlotoComputerList, {
        props: { searchable: true, ...props },
        slots: { 'header-controls': '<div class="custom-header-control" />' },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              template:
                '<div><slot name="add-controls" :refresh-list="() => {}" :items="[]" /></div>',
            },
          },
        },
      })

    it('renders slotted controls in the search row', async () => {
      const wrapper = mountWithHeader()
      await flushPromises()
      expect(wrapper.find('.custom-header-control').exists()).toBe(true)
    })

    it('renders slotted controls even without the card/list toggle', async () => {
      const wrapper = mountWithHeader({ cardView: false })
      await flushPromises()
      expect(wrapper.find('.custom-header-control').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'ViewModeToggle' }).exists()).toBe(false)
    })

    it('places slotted controls before the card/list toggle', async () => {
      const wrapper = mountWithHeader({ cardView: true })
      await flushPromises()
      const control = wrapper.find('.custom-header-control').element
      const toggle = wrapper.findComponent({ name: 'ViewModeToggle' }).element
      expect(control.nextElementSibling).toBe(toggle)
    })
  })

  describe('import filter', () => {
    const qualification = { type: 'RelationalQualificationRest', operator: 'in_case_insensitive' }
    const withControls = {
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="add-controls" :refreshList="() => {}" :items="[]" /></div>',
          },
        },
      },
    }

    it('hides the Import control unless the screen opts in', async () => {
      const wrapper = factory({ searchable: true }, withControls)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ImportFilter' }).exists()).toBe(false)
    })

    it('shows the Import control when opted in', async () => {
      const wrapper = factory({ searchable: true, importFilterType: 'endpoint' }, withControls)
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ImportFilter' }).exists()).toBe(true)
    })

    it('ANDs the imported condition with the search bar criteria', async () => {
      const wrapper = factory()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      const refreshList = vi.fn()
      state.applyCriteria({ quals: [{ id: 'search' }] }, vi.fn())
      state.applyImportFilter({ qualifications: [qualification] }, refreshList)

      await state.fetchTicketFn(25, 0)

      expect(refreshList).toHaveBeenCalledOnce()
      expect(searchComputerApi.mock.calls.at(-1)[1].quals).toEqual([
        { id: 'search' },
        qualification,
      ])
    })

    it('survives a search bar change', async () => {
      const wrapper = factory()
      await flushPromises()
      const state = wrapper.vm.$.setupState
      state.applyImportFilter({ qualifications: [qualification] }, vi.fn())
      state.applyCriteria({ quals: [] }, vi.fn())

      await state.fetchTicketFn(25, 0)

      expect(searchComputerApi.mock.calls.at(-1)[1].quals).toEqual([qualification])
    })
  })
})
