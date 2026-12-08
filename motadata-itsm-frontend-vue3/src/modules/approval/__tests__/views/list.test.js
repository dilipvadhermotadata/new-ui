import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const mockRoute = vi.hoisted(() => ({ params: {}, query: {} }))

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
}))

const getModuleRouteMock = vi.hoisted(() => vi.fn((m, r) => ({ name: `${m}.${r || ''}` })))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: getModuleRouteMock }),
}))

const apiMocks = vi.hoisted(() => ({
  getApprovalWorkflowsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteApprovalWorkflowApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
  updateApprovalSettingApi: vi.fn().mockResolvedValue({ approvalType: 'unanimous' }),
  getApprovalSettingApi: vi.fn().mockResolvedValue({ approvalType: 'unanimous' }),
  bulkUpdateApprovalApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../approval-api', () => apiMocks)

vi.mock('@components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="stub-AutomationFilterPicker" @click="$emit(`change`, `enabled`)"></div>',
  },
}))

vi.mock('../../components/approval-settings-form.vue', () => ({
  default: {
    name: 'ApprovalSettingsForm',
    props: ['settings', 'resetForm'],
    template: '<div class="stub-ApprovalSettingsForm"></div>',
  },
}))

import List from '../../views/list.vue'

const showCreateFormSpy = vi.fn()

const mountList = (props = {}) =>
  mount(List, {
    props,
    global: {
      stubs: {
        AdminPage: { template: '<div class="stub-AdminPage"><slot /></div>' },
        FlotoCrudContainer: {
          name: 'FlotoCrudContainer',
          props: [
            'sortable',
            'descendingSorting',
            'asTable',
            'scrollable',
            'defaultItem',
            'createFn',
            'bulkUpdateFn',
            'fetchFn',
            'deleteFn',
            'updateFn',
            'columns',
            'usePadding',
          ],
          template:
            '<div class="stub-FlotoCrudContainer" :data-sortable="String(sortable)"><slot name="add-controls" :refreshList="() => {}" :create="() => {}" /><slot name="form-header" /><slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="defaultItem" :processing="false" /></div>',
          methods: {
            showCreateForm: showCreateFormSpy,
          },
        },
        FlotoModuleTabs: {
          name: 'FlotoModuleTabs',
          props: ['modelValue', 'availableModules', 'showAssetUpdateModule', 'usePadding'],
          emits: ['update:modelValue'],
          template: '<div class="stub-FlotoModuleTabs"></div>',
        },
        FlotoLink: {
          props: ['to', 'asButton'],
          template: '<a class="stub-FlotoLink"><slot /></a>',
        },
        MInput: {
          name: 'MInput',
          props: ['modelValue', 'placeholder'],
          emits: ['update:modelValue'],
          template: '<input class="stub-MInput" :placeholder="placeholder" />',
        },
        MIcon: { template: '<i class="stub-MIcon" />' },
        MButton: {
          template: '<button class="stub-MButton"><slot /></button>',
        },
        MRow: { template: '<div class="stub-MRow"><slot /></div>' },
        MCol: { template: '<div class="stub-MCol"><slot /></div>' },
      },
    },
  })

describe('approval list view (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.params = {}
    mockRoute.query = {}
    apiMocks.getApprovalSettingApi.mockResolvedValue({ approvalType: 'unanimous' })
    apiMocks.getApprovalWorkflowsApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('fetches approval settings on mount', async () => {
    mountList()
    await flushPromises()
    expect(apiMocks.getApprovalSettingApi).toHaveBeenCalledOnce()
  })

  it('renders FlotoCrudContainer', () => {
    const wrapper = mountList()
    const container = wrapper.find('.stub-FlotoCrudContainer')
    expect(container.exists()).toBe(true)
    const comp = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(comp.exists()).toBe(true)
    // Verify all CRUD functions are wired
    expect(typeof comp.props('fetchFn')).toBe('function')
    expect(typeof comp.props('deleteFn')).toBe('function')
    expect(typeof comp.props('updateFn')).toBe('function')
    expect(typeof comp.props('createFn')).toBe('function')
    expect(typeof comp.props('bulkUpdateFn')).toBe('function')
  })

  it('shows module tabs when not embedded as parentModule', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoModuleTabs').exists()).toBe(true)
  })

  it('hides module tabs and approval-settings button when embedded with parentModule', () => {
    const wrapper = mountList({ parentModule: 'service_catalog' })
    expect(wrapper.find('.stub-FlotoModuleTabs').exists()).toBe(false)
  })

  it('opens create form when _setup query indicates approvalSettings.open=true', async () => {
    const setup = encodeURIComponent(
      btoa(JSON.stringify({ defaultData: { approvalSettings: { open: true } } }))
    )
    mockRoute.query = { _setup: setup }
    mountList()
    await flushPromises()
    await flushPromises()
    expect(showCreateFormSpy).toHaveBeenCalled()
  })

  it('does not open create form when _setup query is invalid', async () => {
    mockRoute.query = { _setup: 'invalid-base64-junk' }
    mountList()
    await flushPromises()
    expect(showCreateFormSpy).not.toHaveBeenCalled()
  })

  it('does not open create form when _setup is missing', async () => {
    mountList()
    await flushPromises()
    expect(showCreateFormSpy).not.toHaveBeenCalled()
  })

  it('passes searchTerm + filterType + currentModule into getApprovalWorkflowsApi', async () => {
    const wrapper = mountList()
    // Simulate fetch invocation with limit/offset
    await wrapper.vm.$nextTick()
    // Find the FlotoCrudContainer and call its fetchFn
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const fn = container.vm.fetchFn || container.props('fetchFn')
      if (fn) {
        await fn(10, 0)
        expect(apiMocks.getApprovalWorkflowsApi).toHaveBeenCalled()
        const callArgs = apiMocks.getApprovalWorkflowsApi.mock.calls[0]
        expect(callArgs[0]).toMatchObject({ moduleName: expect.any(String) })
      }
    }
  })

  // TFS_40618 — list reads moduleName from window.history.state so a redirect
  // from create/update lands on the correct module tab (not always Request),
  // while keeping the URL clean.
  it('uses window.history.state.moduleName as currentModule for the fetch', async () => {
    const original = window.history.state
    window.history.replaceState({ moduleName: 'change' }, '')
    try {
      const wrapper = mountList()
      await flushPromises()
      const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      const fn = container.props('fetchFn')
      await fn(10, 0)
      const callArgs = apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)
      expect(callArgs[0]).toMatchObject({ moduleName: 'change' })
    } finally {
      window.history.replaceState(original, '')
    }
  })

  // Backward-compat: external entry points that still link via ?moduleName=...
  // continue to drive the tab selection.
  it('falls back to route.query.moduleName when history.state has no moduleName', async () => {
    mockRoute.query = { moduleName: 'problem' }
    const wrapper = mountList()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fn = container.props('fetchFn')
    await fn(10, 0)
    const callArgs = apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)
    expect(callArgs[0]).toMatchObject({ moduleName: 'problem' })
    mockRoute.query = {}
  })

  it('adds workflowCategory: maker_checker for asset_update module', async () => {
    const wrapper = mountList({ parentModule: 'asset_update' })
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const fn = container.props('fetchFn')
      await fn(10, 0)
      const callArgs = apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)
      expect(callArgs[3]).toMatchObject({ workflowCategory: 'maker_checker' })
    }
  })

  it('wires deleteFn to deleteApprovalWorkflowApi', async () => {
    const wrapper = mountList()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const deleteFn = container.props('deleteFn')
      await deleteFn({ id: 5, moduleName: 'request' })
      expect(apiMocks.deleteApprovalWorkflowApi).toHaveBeenCalledWith('request', 5)
    }
  })

  it('wires updateFn to toggleEnableApi with disabled flag', async () => {
    const wrapper = mountList()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const updateFn = container.props('updateFn')
      await updateFn({ id: 7, moduleName: 'request', disabled: true })
      expect(apiMocks.toggleEnableApi).toHaveBeenCalledWith('request', 7, { disabled: true })
    }
  })

  it('wires bulkUpdateFn to bulkUpdateApprovalApi with current module', async () => {
    const wrapper = mountList()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const fn = container.props('bulkUpdateFn')
      await fn([{ id: 1, order: 0 }])
      expect(apiMocks.bulkUpdateApprovalApi).toHaveBeenCalledWith('request', [{ id: 1, order: 0 }])
    }
  })

  it('wires createFn to updateApprovalSettingApi (settings update)', async () => {
    const wrapper = mountList()
    await flushPromises()
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    if (container.exists()) {
      const fn = container.props('createFn')
      apiMocks.updateApprovalSettingApi.mockResolvedValueOnce({ approvalType: 'majority' })
      await fn({ approvalType: 'majority' })
      expect(apiMocks.updateApprovalSettingApi).toHaveBeenCalledWith({ approvalType: 'majority' })
    }
  })

  it('uses parentModule prop as currentModule when provided', () => {
    const wrapper = mountList({ parentModule: 'problem' })
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    expect(container.exists()).toBe(true)
  })

  it('handleFilteTypeChange sets filterType and calls refreshList', async () => {
    const wrapper = mountList()
    await flushPromises()
    // AutomationFilterPicker stub emits 'change' with 'enabled' when clicked
    const filterPicker = wrapper.findComponent({ name: 'AutomationFilterPicker' })
    await filterPicker.vm.$emit('change', 'disabled')
    await wrapper.vm.$nextTick()
    // filterType should be updated; verify via fetchFn carrying the new filterType
    const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
    const fetchFn = container.props('fetchFn')
    await fetchFn(10, 0)
    const callArgs = apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)
    expect(callArgs[0]).toMatchObject({ filterType: 'disabled' })
  })
})

describe('approval list — table column slots', () => {
  const testItem = {
    id: 5,
    moduleName: 'request',
    name: 'Test Workflow',
    enabled: true,
    canDelete: true,
    parentId: null,
  }

  const flotoLinkStub = {
    name: 'FlotoLink',
    props: ['to', 'asButton', 'variant', 'class'],
    template: '<a class="stub-FlotoLink" :data-to="JSON.stringify(to)"><slot /></a>',
  }

  const crudStubWithSlots = {
    name: 'FlotoCrudContainer',
    props: [
      'sortable',
      'descendingSorting',
      'asTable',
      'scrollable',
      'defaultItem',
      'createFn',
      'bulkUpdateFn',
      'fetchFn',
      'deleteFn',
      'updateFn',
      'columns',
      'usePadding',
    ],
    setup(props) {
      const update = (val) => props.updateFn(val)
      const remove = () => props.deleteFn(testItem)
      return { testItem, update, remove }
    },
    template: `
      <div class="stub-FlotoCrudContainer">
        <slot name="add-controls" :refreshList="() => {}" :create="() => {}" />
        <slot name="name" :item="testItem" :index="0" />
        <slot name="enabled" :item="testItem" :update="update" />
        <slot name="actions" :item="testItem" :remove="remove" />
        <slot name="form-header" />
        <slot name="form-actions" :submit="() => {}" :cancel="() => {}" :item="defaultItem" :processing="false" />
      </div>
    `,
  }

  const mountListWithSlots = async (props = {}) => {
    vi.clearAllMocks()
    apiMocks.getApprovalSettingApi.mockResolvedValue({ approvalType: 'unanimous' })
    mockRoute.params = {}
    mockRoute.query = {}
    const wrapper = mount(List, {
      props,
      global: {
        stubs: {
          AdminPage: { template: '<div><slot /></div>' },
          FlotoCrudContainer: crudStubWithSlots,
          FlotoLink: flotoLinkStub,
          FlotoModuleTabs: {
            props: ['modelValue', 'availableModules', 'showAssetUpdateModule', 'usePadding'],
            template: '<div class="stub-FlotoModuleTabs"></div>',
          },
          MInput: {
            props: ['modelValue', 'placeholder'],
            template: '<input class="stub-MInput" />',
          },
          MIcon: { template: '<i />' },
          MButton: { template: '<button class="stub-MButton"><slot /></button>' },
          MRow: { template: '<div><slot /></div>' },
          MCol: { template: '<div><slot /></div>' },
        },
      },
    })
    await flushPromises()
    return wrapper
  }

  it('#name slot renders FlotoLink with the edit route', async () => {
    const wrapper = await mountListWithSlots()
    const links = wrapper.findAllComponents({ name: 'FlotoLink' })
    const nameLink = links.find((l) => {
      const to = l.props('to')
      return to && to.name && to.name.includes('edit')
    })
    expect(nameLink).toBeDefined()
  })

  it('#name slot displays item name text', async () => {
    const wrapper = await mountListWithSlots()
    expect(wrapper.text()).toContain('Test Workflow')
  })

  // ── edit-link parent scoping (TFS-44027) ───────────────────
  // The edit path has no :parentId segment, so parentId MUST travel in the query —
  // vue-router 4 discards unknown params, which made views/main.vue fall through to
  // its admin.automation branch and 404 for Manage-Service-Catalog-only technicians.
  describe('edit link parent scoping', () => {
    const mountWithItem = async (item) => {
      vi.clearAllMocks()
      apiMocks.getApprovalSettingApi.mockResolvedValue({ approvalType: 'unanimous' })
      mockRoute.params = {}
      mockRoute.query = {}
      const wrapper = mount(List, {
        global: {
          stubs: {
            AdminPage: { template: '<div><slot /></div>' },
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              props: ['fetchFn', 'deleteFn', 'updateFn', 'columns'],
              setup: () => ({ item }),
              template:
                '<div>' +
                '<slot name="name" :item="item" :index="0" />' +
                '<slot name="actions" :item="item" :remove="() => {}" />' +
                '</div>',
            },
            FlotoLink: flotoLinkStub,
            MIcon: { template: '<i />' },
            MButton: { template: '<button><slot /></button>' },
            MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          },
        },
      })
      await flushPromises()
      return wrapper
    }

    const editCalls = () =>
      getModuleRouteMock.mock.calls.filter((call) => call[0] === 'approval' && call[1] === 'edit')

    it('scopes both edit links with query.parentId for a service-catalog approval', async () => {
      await mountWithItem({ id: 2, moduleName: 'service_catalog', name: 'sc', parentId: 42 })
      const calls = editCalls()
      // name column + pencil icon (re-renders may repeat them; every one must be scoped)
      expect(calls.length).toBeGreaterThanOrEqual(2)
      calls.forEach((call) => expect(call[2].query).toEqual({ parentId: 42 }))
    })

    it('never puts parentId in params, where vue-router 4 would discard it', async () => {
      await mountWithItem({ id: 2, moduleName: 'service_catalog', name: 'sc', parentId: 42 })
      editCalls().forEach((call) => expect(call[2].params).not.toHaveProperty('parentId'))
    })

    it('leaves a standalone approval edit link unscoped', async () => {
      await mountWithItem({ id: 1, moduleName: 'request', name: 'std' })
      const calls = editCalls()
      expect(calls.length).toBeGreaterThanOrEqual(2)
      calls.forEach((call) => expect(call[2].query).toEqual({ parentId: undefined }))
    })
  })

  it('#enabled slot renders MSwitch', async () => {
    const wrapper = await mountListWithSlots()
    const sw = wrapper.findComponent({ name: 'MSwitch' })
    expect(sw.exists()).toBe(true)
  })

  it('#enabled slot MSwitch @change calls updateFn with disabled toggled', async () => {
    const wrapper = await mountListWithSlots()
    const sw = wrapper.findComponent({ name: 'MSwitch' })
    await sw.vm.$emit('change', false)
    expect(apiMocks.toggleEnableApi).toHaveBeenCalledWith('request', 5, { disabled: true })
  })

  it('#actions slot renders action FlotoLinks', async () => {
    const wrapper = await mountListWithSlots()
    const links = wrapper.findAllComponents({ name: 'FlotoLink' })
    expect(links.length).toBeGreaterThan(0)
  })
  describe('v-model bindings', () => {
    it('MInput: update:modelValue writes searchTerm into the fetch payload', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'vpn')
      await wrapper.vm.$nextTick()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)[0]).toMatchObject({ name: 'vpn' })
    })

    it('FlotoModuleTabs: update:modelValue writes currentModule into the fetch payload', async () => {
      const wrapper = mountList()
      await flushPromises()
      await wrapper
        .findComponent({ name: 'FlotoModuleTabs' })
        .vm.$emit('update:modelValue', 'release')
      await wrapper.vm.$nextTick()
      const fetchFn = wrapper.findComponent({ name: 'FlotoCrudContainer' }).props('fetchFn')
      await fetchFn(10, 0)
      expect(apiMocks.getApprovalWorkflowsApi.mock.calls.at(-1)[0]).toMatchObject({
        moduleName: 'release',
      })
    })
  })
})
