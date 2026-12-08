import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

const mockRoute = vi.hoisted(() => ({ params: { moduleName: 'request' }, query: {}, meta: {} }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => mockRoute,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const mockGetModuleRoute = vi.hoisted(() => vi.fn(() => ({ name: 'test-route' })))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: mockGetModuleRoute,
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['cmdb'] },
  }),
}))
vi.mock('@constants', () => ({
  default: { DISCOVERY: 'discovery', CMDB: 'cmdb' },
}))
vi.mock('../../workflow-definition-api', () => ({
  getWorkflowDefinitionsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteWorkflowDefinitionApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
  bulkUpdateWorkflowDefinitionApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => v }))

import WorkflowList from '../list.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(WorkflowList, {
    props: { ...propsOverrides },
    global: {
      stubs: {
        AdminPage: { template: '<div class="mock-admin-page"><slot /></div>' },
        FlotoCrudContainer: {
          template:
            '<div class="mock-crud"><slot name="add-controls" v-bind="{ refreshList: () => {} }" /><slot name="form" /></div>',
          props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
        },
        FlotoLink: { template: '<a class="mock-link"><slot /></a>', props: ['to', 'asButton'] },
        FlotoDeleteBtn: { template: '<button class="mock-delete" />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MInput: { template: '<input />', props: ['modelValue'] },
        MIcon: { template: '<i />' },
        MSwitch: { template: '<input type="checkbox" />' },
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MAffix: { template: '<div><slot /></div>' },
        MTab: { template: '<div><slot /></div>', props: ['activeKey'] },
        MTabPane: { template: '<div />', props: ['tab'] },
        AutomationFilterPicker: { template: '<div />' },
        ConfigureDiscoveryDrawer: { template: '<div />' },
      },
    },
  })
}

describe('WorkflowList (list.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-admin-page').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(WorkflowList.name || WorkflowList.__name).toMatch(/WorkflowList/i)
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-crud').exists()).toBe(true)
  })

  it('handleFilteTypeChange updates filterType and calls refreshList', () => {
    const wrapper = createWrapper()
    const refreshFn = vi.fn()
    wrapper.vm.handleFilteTypeChange('enabled', refreshFn)
    expect(wrapper.vm.filterType).toBe('enabled')
    expect(refreshFn).toHaveBeenCalled()
  })

  it('getWorkflowDefinations calls getWorkflowDefinitionsApi', async () => {
    const { getWorkflowDefinitionsApi } = await import('../../workflow-definition-api')
    getWorkflowDefinitionsApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = createWrapper()
    const result = await wrapper.vm.getWorkflowDefinations(10, 0)
    expect(getWorkflowDefinitionsApi).toHaveBeenCalled()
    expect(result.items).toHaveLength(1)
  })

  it('deleteWorkflowDefinition calls deleteWorkflowDefinitionApi', async () => {
    const { deleteWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    deleteWorkflowDefinitionApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.deleteWorkflowDefinition({ id: 5 })
    expect(deleteWorkflowDefinitionApi).toHaveBeenCalledWith(5)
  })

  it('updateWorkflow calls toggleEnableApi', async () => {
    const { toggleEnableApi } = await import('../../workflow-definition-api')
    toggleEnableApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.updateWorkflow({ id: 3, disabled: false })
    expect(toggleEnableApi).toHaveBeenCalledWith(3, { disabled: false })
  })

  it('bulkUpdateWorkflowDefinition calls bulkUpdateWorkflowDefinitionApi', async () => {
    const { bulkUpdateWorkflowDefinitionApi } = await import('../../workflow-definition-api')
    bulkUpdateWorkflowDefinitionApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.bulkUpdateWorkflowDefinition([{ id: 1, order: 0 }])
    expect(bulkUpdateWorkflowDefinitionApi).toHaveBeenCalledWith([{ id: 1, order: 0 }])
  })

  it('tableColumns includes discoveryPatternType when currentTab is discovery', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'discovery'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'discoveryPatternType')).toBe(true)
  })

  it('tableColumns excludes discoveryPatternType when currentTab is classification', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'classification'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'discoveryPatternType')).toBe(false)
  })

  it('hasCmdbModule returns true when cmdb is in availableModules', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.hasCmdbModule).toBe(true)
  })

  it('accepts addRoute prop', () => {
    const route = { name: 'custom-create' }
    const wrapper = createWrapper({ addRoute: route })
    expect(wrapper.props('addRoute')).toEqual(route)
  })

  it('getWorkflowDefinations passes searchTerm and filterType', async () => {
    const { getWorkflowDefinitionsApi } = await import('../../workflow-definition-api')
    getWorkflowDefinitionsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper()
    wrapper.vm.searchTerm = 'test-pattern'
    wrapper.vm.filterType = 'enabled'
    await wrapper.vm.getWorkflowDefinations(10, 0)
    expect(getWorkflowDefinitionsApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test-pattern', filterType: 'enabled' }),
      10,
      0
    )
  })

  it('getWorkflowDefinations passes currentTab as type', async () => {
    const { getWorkflowDefinitionsApi } = await import('../../workflow-definition-api')
    getWorkflowDefinitionsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'discovery'
    await wrapper.vm.getWorkflowDefinations(20, 5)
    expect(getWorkflowDefinitionsApi).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'discovery' }),
      20,
      5
    )
  })

  it('tableColumns includes standard columns for non-discovery tab', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'classification'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'name')).toBe(true)
    expect(cols.some((c) => c.key === 'description')).toBe(true)
    expect(cols.some((c) => c.key === 'updatedAt')).toBe(true)
    expect(cols.some((c) => c.key === 'enabled')).toBe(true)
    expect(cols.some((c) => c.key === 'actions')).toBe(true)
  })

  it('currentTab defaults to classification', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.currentTab).toBe('classification')
  })

  it('updating currentTab to discovery changes tableColumns', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentTab = 'discovery'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'discoveryPatternType')).toBe(true)
  })

  it('searchTerm defaults to empty string', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('filterType defaults to null', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.filterType).toBeNull()
  })

  it('getWorkflowDefinations returns data from API', async () => {
    const { getWorkflowDefinitionsApi } = await import('../../workflow-definition-api')
    getWorkflowDefinitionsApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }], total: 2 })
    const wrapper = createWrapper()
    const result = await wrapper.vm.getWorkflowDefinations(10, 0)
    expect(result.items).toHaveLength(2)
    expect(result.total).toBe(2)
  })
})

/**
 * The shared createWrapper() stub only renders the `add-controls` slot, so the
 * per-column cell templates never execute. These mount with a container stub that
 * renders every named column slot against a real row.
 */
describe('WorkflowList table cell slots', () => {
  const row = {
    id: 7,
    name: 'Ping Sweep',
    description: 'ICMP discovery',
    discoveryPatternType: 'infrastructure',
    updatedAt: 1700000009999,
    enabled: true,
    canEdit: true,
    canDelete: true,
    moduleName: 'asset',
  }

  const update = vi.fn()
  const remove = vi.fn()

  function mountWithCells(item = row) {
    const cellContainer = {
      props: ['columns'],
      template: `
        <div class="cells">
          <slot name="name" :item="item" :index="0" />
          <slot name="description" :item="item" />
          <slot name="discoveryPatternType" :item="item" />
          <slot name="updatedAt" :item="item" />
          <slot name="enabled" :item="item" :update="update" />
          <slot name="actions" :item="item" :remove="remove" />
        </div>
      `,
      setup: () => ({ item, update, remove }),
    }
    return shallowMount(WorkflowList, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: cellContainer,
          FlotoLink: { template: '<a class="link"><slot /></a>', props: ['to'] },
          FlotoDeleteBtn: {
            name: 'FlotoDeleteBtn',
            props: ['message'],
            emits: ['confirm'],
            template: '<button class="del" />',
          },
          MSwitch: {
            name: 'MSwitch',
            props: ['checked'],
            emits: ['change'],
            template: '<input class="sw" type="checkbox" />',
          },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
        },
      },
    })
  }

  beforeEach(() => {
    update.mockClear()
    remove.mockClear()
    mockGetModuleRoute.mockClear()
  })

  it('renders the row number and name in the name cell', () => {
    const wrapper = mountWithCells()
    expect(wrapper.find('.cells').text()).toContain('1. Ping Sweep')
  })

  it('renders description and discovery type cells', () => {
    const text = mountWithCells().find('.cells').text()
    expect(text).toContain('ICMP discovery')
    expect(text).toContain('infrastructure')
  })

  it('renders the updated time through the datetime filter', () => {
    expect(mountWithCells().find('.cells').text()).toContain('1700000009999')
  })

  it('reflects the row enabled state on the switch', () => {
    const wrapper = mountWithCells()
    expect(wrapper.findComponent({ name: 'MSwitch' }).props('checked')).toBe(true)
  })

  it('sends disabled: false when the switch is turned on', async () => {
    const wrapper = mountWithCells({ ...row, enabled: false })
    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ id: 7, disabled: false }))
  })

  it('sends disabled: true when the switch is turned off', async () => {
    const wrapper = mountWithCells()
    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ id: 7, disabled: true }))
  })

  it('removes the row when the delete button confirms', async () => {
    const wrapper = mountWithCells()
    await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
  })

  it('asks for confirmation before deleting', () => {
    const wrapper = mountWithCells()
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).props('message')).toBe(
      'confirm_delete_item'
    )
  })

  it('hides the delete button for a row the server marks non-deletable', () => {
    const wrapper = mountWithCells({ ...row, canDelete: false })
    expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
  })

  it('hides the edit link for a row the server marks non-editable', () => {
    const withEdit = mountWithCells().findAll('.link').length
    const withoutEdit = mountWithCells({ ...row, canEdit: false }).findAll('.link').length
    expect(withoutEdit).toBe(withEdit - 1)
  })

  it('builds the edit route with the row id and the row moduleName', () => {
    mountWithCells()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'edit', {
      params: { id: 7, moduleName: 'asset' },
    })
  })

  it('builds the duplicate route as a create route carrying cloningId', () => {
    mountWithCells()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'create', {
      query: { cloningId: 7, moduleName: 'asset' },
    })
  })
})

/** The add-controls toolbar, and the moduleName branch driven by the route. */
describe('WorkflowList toolbar and route params', () => {
  let refreshList

  const toolbarStubs = () => ({
    AdminPage: { template: '<div><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['columns'],
      emits: ['drag-start', 'drag-end'],
      template: '<div class="crud"><slot name="add-controls" :refresh-list="refreshList" /></div>',
      setup: () => ({ refreshList }),
    },
    FlotoLink: {
      name: 'FlotoLink',
      props: ['to', 'asButton'],
      template: '<a v-bind="$attrs"><slot /></a>',
    },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    MInput: {
      name: 'MInput',
      props: {
        modelValue: { type: String, default: '' },
        placeholder: { type: String, default: '' },
      },
      emits: ['update:modelValue', 'enterKey'],
      template: '<div class="inp" v-bind="$attrs"><slot name="prefix" /></div>',
    },
    MIcon: { template: '<i />' },
    MAffix: { template: '<div><slot /></div>' },
    MTab: {
      name: 'MTab',
      props: { activeKey: { type: String, default: '' } },
      emits: ['update:activeKey', 'change'],
      template: '<div class="tab"><slot /></div>',
    },
    MTabPane: { name: 'MTabPane', props: ['tab'], template: '<div class="pane" />' },
    AutomationFilterPicker: {
      name: 'AutomationFilterPicker',
      props: { modelValue: { type: String, default: null } },
      emits: ['change'],
      template: '<div class="afp" />',
    },
    ConfigureDiscoveryDrawer: { name: 'ConfigureDiscoveryDrawer', template: '<div class="cdd" />' },
  })

  const mountToolbar = (props = {}) =>
    shallowMount(WorkflowList, { props, global: { stubs: toolbarStubs() } })

  beforeEach(() => {
    vi.clearAllMocks()
    refreshList = vi.fn()
    mockRoute.params = { moduleName: 'request' }
    mockRoute.query = {}
  })

  it('updates searchTerm from the search box v-model', async () => {
    const wrapper = mountToolbar()

    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'ping')

    expect(wrapper.vm.searchTerm).toBe('ping')
  })

  it('refreshes the list when the user presses enter in the search box', async () => {
    const wrapper = mountToolbar()

    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('enterKey')

    expect(refreshList).toHaveBeenCalled()
  })

  it('applies and refreshes on a filter change', async () => {
    const wrapper = mountToolbar()

    await wrapper.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'enabled')

    expect(wrapper.vm.filterType).toBe('enabled')
    expect(refreshList).toHaveBeenCalled()
  })

  it('refreshes the list when the tab changes', async () => {
    const wrapper = mountToolbar()

    await wrapper.findComponent({ name: 'MTab' }).vm.$emit('change')

    expect(refreshList).toHaveBeenCalled()
  })

  it('binds the active tab and updates it from the tab v-model', async () => {
    const wrapper = mountToolbar()
    const tab = wrapper.findComponent({ name: 'MTab' })
    expect(tab.props('activeKey')).toBe('classification')

    await tab.vm.$emit('update:activeKey', 'discovery')

    expect(wrapper.vm.currentTab).toBe('discovery')
  })

  it('offers a classification and a discovery tab', () => {
    const wrapper = mountToolbar()
    expect(wrapper.findAllComponents({ name: 'MTabPane' })).toHaveLength(2)
  })

  it('tracks the drag state from the crud container', async () => {
    const wrapper = mountToolbar()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })

    await crud.vm.$emit('drag-start')
    expect(wrapper.vm.isDragging).toBe(true)

    await crud.vm.$emit('drag-end')
    expect(wrapper.vm.isDragging).toBe(false)
  })

  it('shows the discovery settings drawer only when cmdb is licensed', () => {
    expect(mountToolbar().findComponent({ name: 'ConfigureDiscoveryDrawer' }).exists()).toBe(true)
  })

  it('prefers an explicitly supplied addRoute for the create button', () => {
    const addRoute = { name: 'custom.create' }
    const wrapper = mountToolbar({ addRoute })
    expect(wrapper.findComponent('#create-discovery-pattern-btn').props('to')).toEqual(addRoute)
  })

  it('falls back to the module create route when no addRoute is given', () => {
    const wrapper = mountToolbar()
    expect(wrapper.findComponent('#create-discovery-pattern-btn').props('to')).toEqual({
      name: 'test-route',
    })
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'create')
  })

  it('defaults currentModule to discovery when the route carries no moduleName', () => {
    mockRoute.params = {}
    const wrapper = mountToolbar()
    expect(wrapper.vm.currentModule).toBe('discovery')
  })

  it('takes currentModule from the route when present', () => {
    const wrapper = mountToolbar()
    expect(wrapper.vm.currentModule).toBe('request')
  })
})

describe('WorkflowList row links under the discovery module', () => {
  const row = { id: 7, name: 'Ping Sweep', canEdit: true, canDelete: true, moduleName: 'asset' }

  function mountRows() {
    const cellContainer = {
      props: ['columns'],
      template:
        '<div class="cells"><slot name="name" :item="item" :index="0" /><slot name="actions" :item="item" :remove="() => {}" /></div>',
      setup: () => ({ item: row }),
    }
    return shallowMount(WorkflowList, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: cellContainer,
          FlotoLink: { template: '<a class="link"><slot /></a>', props: ['to'] },
          FlotoDeleteBtn: { template: '<button />' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: { template: '<button><slot /></button>' },
          MIcon: { template: '<i />' },
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.query = {}
  })

  it('uses the row moduleName when the route names a non-discovery module', () => {
    mockRoute.params = { moduleName: 'request' }
    mountRows()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'edit', {
      params: { id: 7, moduleName: 'asset' },
    })
  })

  it('uses the discovery module name when the route has none', () => {
    mockRoute.params = {}
    mountRows()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'edit', {
      params: { id: 7, moduleName: 'discovery' },
    })
    expect(mockGetModuleRoute).toHaveBeenCalledWith('workflow-definition', 'create', {
      query: { cloningId: 7, moduleName: 'discovery' },
    })
  })
})
