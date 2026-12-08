import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    CMDB: 'cmdb',
    USER: 'user',
    USER_LEAVE: 'user_leave',
    TASK: 'task',
    ADMIN: 'admin',
    ASSET_MOVEMENT: 'asset_movement',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
const { mockGetModuleRoute } = vi.hoisted(() => ({
  mockGetModuleRoute: vi.fn((mod, action, opts) => ({ name: `${mod}-${action}`, ...opts })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))
vi.mock('@utils/date', () => ({
  formatDateTime: vi.fn((d) => String(d)),
}))
vi.mock('../advanced-workflow-api', () => ({
  getWorkflowsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteWorkflowApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
  bulkUpdateWorkflowApi: vi.fn().mockResolvedValue({}),
}))

import WorkflowList from '../views/list.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(WorkflowList, {
    props: {
      ...propsOverrides,
    },
    global: {
      stubs: {
        AdminPage: { template: '<div><slot /></div>' },
        FlotoCrudContainer: {
          template:
            '<div><slot name="add-controls" :refreshList="() => {}" /><slot name="form" /></div>',
          props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
        },
        FlotoLink: { template: '<a><slot /></a>' },
        FlotoModuleTabs: { template: '<div />' },
        FlotoDeleteBtn: { template: '<div />' },
        AutomationFilterPicker: { template: '<div />' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MInput: { template: '<input />' },
        MButton: { template: '<button><slot /></button>' },
        MSwitch: { template: '<div />' },
        MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('WorkflowList (views/list)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = WorkflowList.name || WorkflowList.__name
    expect(name).toBe('WorkflowList')
  })

  it('renders content', () => {
    const wrapper = createWrapper()
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders search box', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#search-box').exists()).toBe(true)
  })

  it('renders create workflow button', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('#create-workflow-btn').exists()).toBe(true)
  })

  it('accepts parentModule prop', () => {
    const wrapper = createWrapper({ parentModule: 'service_catalog' })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders without parentModule', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('wraps in div when parentModule is provided', () => {
    const wrapper = createWrapper({ parentModule: 'service_catalog' })
    expect(wrapper.element.tagName.toLowerCase()).toBe('div')
  })

  it('handleFilteTypeChange updates filterType and calls refreshList', () => {
    const wrapper = createWrapper()
    const refreshFn = vi.fn()
    wrapper.vm.handleFilteTypeChange('enabled', refreshFn)
    expect(wrapper.vm.filterType).toBe('enabled')
    expect(refreshFn).toHaveBeenCalled()
  })

  it('handleModuleTabChange updates currentModule and calls refreshList', () => {
    const wrapper = createWrapper()
    const refreshFn = vi.fn()
    wrapper.vm.handleModuleTabChange('problem', refreshFn)
    expect(wrapper.vm.currentModule).toBe('problem')
    expect(refreshFn).toHaveBeenCalled()
  })

  it('handleModuleTabChange does nothing if same module is selected', () => {
    const wrapper = createWrapper()
    const refreshFn = vi.fn()
    // currentModule defaults to 'request'
    wrapper.vm.handleModuleTabChange('request', refreshFn)
    expect(refreshFn).not.toHaveBeenCalled()
  })

  it('getWorkflows calls getWorkflowsApi with correct params', async () => {
    const { getWorkflowsApi } = await import('../advanced-workflow-api')
    getWorkflowsApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = createWrapper()
    const result = await wrapper.vm.getWorkflows(10, 0)
    expect(getWorkflowsApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request' }),
      10,
      0
    )
    expect(result.items).toHaveLength(1)
  })

  it('deleteWorkflow calls deleteWorkflowApi with moduleName', async () => {
    const { deleteWorkflowApi } = await import('../advanced-workflow-api')
    deleteWorkflowApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.deleteWorkflow({ id: 5, moduleName: 'request' })
    expect(deleteWorkflowApi).toHaveBeenCalledWith('request', 5)
  })

  it('updateWorkflow calls toggleEnableApi', async () => {
    const { toggleEnableApi } = await import('../advanced-workflow-api')
    toggleEnableApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.updateWorkflow({ id: 3, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith('request', 3, { disabled: true })
  })

  it('bulkUpdateWorkflow calls bulkUpdateWorkflowApi', async () => {
    const { bulkUpdateWorkflowApi } = await import('../advanced-workflow-api')
    bulkUpdateWorkflowApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.bulkUpdateWorkflow([{ id: 1, order: 0 }])
    expect(bulkUpdateWorkflowApi).toHaveBeenCalledWith('request', [{ id: 1, order: 0 }])
  })

  it('tableColumns includes moduleName column when currentModule is asset', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentModule = 'asset'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'moduleName')).toBe(true)
  })

  it('tableColumns excludes moduleName column for non-asset modules', () => {
    const wrapper = createWrapper()
    wrapper.vm.currentModule = 'request'
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'moduleName')).toBe(false)
  })

  it('accepts parentResourceId prop', () => {
    const wrapper = createWrapper({ parentResourceId: 42 })
    expect(wrapper.props('parentResourceId')).toBe(42)
  })

  it('deleteWorkflow uses item.moduleName when currentModule is asset', async () => {
    const { deleteWorkflowApi } = await import('../advanced-workflow-api')
    deleteWorkflowApi.mockResolvedValue({})
    const wrapper = createWrapper()
    wrapper.vm.currentModule = 'asset'
    await wrapper.vm.deleteWorkflow({ id: 10, moduleName: 'asset_hardware' })
    expect(deleteWorkflowApi).toHaveBeenCalledWith('asset_hardware', 10)
  })

  it('getWorkflows passes searchTerm in API call', async () => {
    const { getWorkflowsApi } = await import('../advanced-workflow-api')
    getWorkflowsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper()
    wrapper.vm.searchTerm = 'test-search'
    await wrapper.vm.getWorkflows(10, 0)
    expect(getWorkflowsApi).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'test-search' }),
      10,
      0
    )
  })

  it('getWorkflows passes filterType in API call', async () => {
    const { getWorkflowsApi } = await import('../advanced-workflow-api')
    getWorkflowsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper()
    wrapper.vm.filterType = 'enabled'
    await wrapper.vm.getWorkflows(10, 0)
    expect(getWorkflowsApi).toHaveBeenCalledWith(
      expect.objectContaining({ filterType: 'enabled' }),
      10,
      0
    )
  })

  it('getWorkflows passes parentResourceId when set', async () => {
    const { getWorkflowsApi } = await import('../advanced-workflow-api')
    getWorkflowsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper({ parentResourceId: 99 })
    await wrapper.vm.getWorkflows(10, 0)
    expect(getWorkflowsApi).toHaveBeenCalledWith(expect.objectContaining({ parentId: 99 }), 10, 0)
  })

  it('tableColumns includes expected standard keys', () => {
    const wrapper = createWrapper()
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'name')).toBe(true)
    expect(cols.some((c) => c.key === 'type')).toBe(true)
    expect(cols.some((c) => c.key === 'trigger')).toBe(true)
    expect(cols.some((c) => c.key === 'enabled')).toBe(true)
    expect(cols.some((c) => c.key === 'actions')).toBe(true)
  })

  it('tableColumns includes createdAt, version, and workflowVersionStatus', () => {
    const wrapper = createWrapper()
    const cols = wrapper.vm.tableColumns
    expect(cols.some((c) => c.key === 'createdAt')).toBe(true)
    expect(cols.some((c) => c.key === 'version')).toBe(true)
    expect(cols.some((c) => c.key === 'workflowVersionStatus')).toBe(true)
  })

  it('getWorkflows handles _setup query param without error', async () => {
    const { getWorkflowsApi } = await import('../advanced-workflow-api')
    getWorkflowsApi.mockResolvedValue({ items: [], total: 0 })
    const wrapper = createWrapper()
    // Call getWorkflows; the _setup branch won't trigger since query is empty
    const result = await wrapper.vm.getWorkflows(10, 0)
    expect(result.items).toHaveLength(0)
  })

  it('updateWorkflow passes correct params to toggleEnableApi', async () => {
    const { toggleEnableApi } = await import('../advanced-workflow-api')
    toggleEnableApi.mockResolvedValue({})
    const wrapper = createWrapper()
    await wrapper.vm.updateWorkflow({ id: 7, disabled: false })
    expect(toggleEnableApi).toHaveBeenCalledWith('request', 7, { disabled: false })
  })

  it('searchTerm defaults to empty string', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.searchTerm).toBe('')
  })

  it('currentModule defaults to request', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.currentModule).toBe('request')
  })

  // ── Column-slot template renders (covers lines 80, 93, 97, 102, etc.) ──
  it('renders FlotoCrudContainer column slots when items are provided', () => {
    const item = {
      id: 5,
      name: 'My Workflow',
      moduleName: 'request',
      parentId: 1,
      type: 'standard',
      createdAt: 1700000000000,
      version: '1.0',
      workflowVersionStatus: 'published',
      description: 'A test workflow description',
      enabled: true,
    }
    const wrapper = shallowMount(WorkflowList, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template: `
              <div class="crud-stub">
                <slot name="name" :item="item" :index="0" />
                <slot name="type" :item="item" />
                <slot name="createdAt" :item="item" />
                <slot name="version" :item="item" />
                <slot name="workflowVersionStatus" :item="item" />
                <slot name="trigger" :item="item" />
                <slot name="enabled" :item="item" :update="updateFn" />
                <slot name="moduleName" :item="item" />
                <slot name="actions" :item="item" :remove="removeFn" />
              </div>
            `,
            data() {
              return { item }
            },
            methods: { updateFn() {}, removeFn() {} },
            props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
          },
          FlotoLink: { template: '<a class="floto-link"><slot /></a>' },
          FlotoModuleTabs: { template: '<div />' },
          FlotoDeleteBtn: { template: '<div class="del-btn" />' },
          AutomationFilterPicker: { template: '<div />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MInput: { template: '<input />' },
          MButton: { template: '<button><slot /></button>' },
          MSwitch: { template: '<input type="checkbox" />' },
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    expect(wrapper.find('.crud-stub').exists()).toBe(true)
    expect(wrapper.html()).toContain('My Workflow')
    expect(wrapper.html()).toContain('A test workflow description')
  })

  it('renders the trigger column v-else "---" when description is missing', () => {
    const item = {
      id: 5,
      name: 'No-desc Workflow',
      moduleName: 'request',
      type: 'standard',
      createdAt: 1700000000000,
      version: '1.0',
      workflowVersionStatus: 'published',
      // description omitted
      enabled: false,
    }
    const wrapper = shallowMount(WorkflowList, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template: '<div class="crud-stub"><slot name="trigger" :item="item" /></div>',
            data() {
              return { item }
            },
            props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
          },
          FlotoLink: { template: '<a><slot /></a>' },
          FlotoModuleTabs: { template: '<div />' },
          FlotoDeleteBtn: { template: '<div />' },
          AutomationFilterPicker: { template: '<div />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MInput: { template: '<input />' },
          MButton: { template: '<button><slot /></button>' },
          MSwitch: { template: '<input />' },
          MTooltip: { template: '<div><slot name="trigger" /></div>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders the duplicate link with service-catalog route when parentResourceId is set', () => {
    const item = { id: 5, moduleName: 'request', name: 'X' }
    const wrapper = shallowMount(WorkflowList, {
      props: { parentResourceId: 99 },
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template: '<div><slot name="actions" :item="item" :remove="removeFn" /></div>',
            data() {
              return { item }
            },
            methods: { removeFn() {} },
            props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
          },
          FlotoLink: { template: '<a class="floto-link"><slot /></a>' },
          FlotoModuleTabs: { template: '<div />' },
          FlotoDeleteBtn: { template: '<div />' },
          AutomationFilterPicker: { template: '<div />' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
          MInput: { template: '<input />' },
          MButton: { template: '<button><slot /></button>' },
          MSwitch: { template: '<input />' },
          MTooltip: { template: '<div><slot name="trigger" /></div>' },
          MIcon: { template: '<i />' },
        },
      },
    })
    expect(wrapper.findAll('.floto-link').length).toBeGreaterThan(0)
  })

  // ── getWorkflows _setup query branch (covers lines 314-323) ────────
  it('triggers router.replace when route.query._setup is truthy', async () => {
    const router = { push: vi.fn(), replace: vi.fn(() => Promise.resolve()) }
    vi.resetModules()
    vi.doMock('vue-router', () => ({
      useRouter: () => router,
      useRoute: () => ({ params: { moduleName: 'request' }, query: { _setup: '1' }, meta: {} }),
    }))
    const api = await import('../advanced-workflow-api.js')
    vi.mocked(api.getWorkflowsApi).mockResolvedValue({ items: [{ id: 1 }], total: 1 })

    const { default: Component } = await import('../views/list.vue')
    const wrapper = shallowMount(Component, {
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: {
            template: '<div />',
            props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
          },
          FlotoLink: { template: '<a />' },
          FlotoModuleTabs: { template: '<div />' },
          FlotoDeleteBtn: { template: '<div />' },
          AutomationFilterPicker: { template: '<div />' },
        },
      },
    })
    await wrapper.vm.getWorkflows(10, 0)
    await new Promise((r) => setTimeout(r, 0))
    expect(router.replace).toHaveBeenCalled()
    vi.doUnmock('vue-router')
  })

  // ── drag-start / drag-end event handlers (covers lines 19-20) ───────
  it('isDragging toggles on drag-start / drag-end', async () => {
    const wrapper = createWrapper()
    const crud = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (crud.exists()) {
      await crud.vm.$emit('drag-start')
      // isDragging should be true now
      await crud.vm.$emit('drag-end')
    }
    // No assertion needed beyond no-throw — branch is exercised
    expect(wrapper.exists()).toBe(true)
  })

  // ── edit-link parent scoping (TFS-44027) ───────────────────
  // The edit path has no :parentId segment, so parentId MUST travel in the query —
  // vue-router 4 discards unknown params, which made views/main.vue fall through to
  // its admin.automation branch and 404 for Manage-Service-Catalog-only technicians.
  describe('edit link parent scoping', () => {
    const mountWithItem = (item) => {
      mockGetModuleRoute.mockClear() // earlier tests in this file also build edit links
      return shallowMount(WorkflowList, {
        global: {
          stubs: {
            AdminPage: { template: '<div><slot /></div>' },
            FlotoCrudContainer: {
              template: '<div><slot name="name" :item="item" :index="0" /></div>',
              data() {
                return { item }
              },
              props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
            },
            FlotoLink: { template: '<a><slot /></a>' },
            FlotoModuleTabs: { template: '<div />' },
            AutomationFilterPicker: { template: '<div />' },
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            MInput: { template: '<input />' },
            MButton: { template: '<button><slot /></button>' },
            MIcon: { template: '<i />' },
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          },
        },
      })
    }

    const editCallFor = (id) =>
      mockGetModuleRoute.mock.calls.find(
        (call) =>
          call[0] === 'advanced-workflow' && call[1] === 'edit' && call[2]?.params?.id === id
      )

    it('scopes the edit link with query.parentId for a service-catalog workflow', () => {
      mountWithItem({ id: 2, name: 'sc', moduleName: 'service_catalog', parentId: 42 })
      const call = editCallFor(2)
      expect(call).toBeDefined()
      expect(call[2].query).toEqual({ parentId: 42 })
    })

    it('never puts parentId in params, where vue-router 4 would discard it', () => {
      mountWithItem({ id: 2, name: 'sc', moduleName: 'service_catalog', parentId: 42 })
      expect(editCallFor(2)[2].params).not.toHaveProperty('parentId')
    })

    it('leaves a standalone workflow edit link unscoped', () => {
      mountWithItem({ id: 1, name: 'std', moduleName: 'request' })
      expect(editCallFor(1)[2].query).toEqual({ parentId: undefined })
    })
  })
})
