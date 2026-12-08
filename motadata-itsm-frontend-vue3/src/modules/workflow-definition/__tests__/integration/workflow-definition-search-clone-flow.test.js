/**
 * Integration: the search/filter/tab controls on the list, and the clone journey
 * (list "duplicate" -> create?cloningId -> prefilled form).
 *
 * As in the CRUD flow file, only `@/api` is mocked — the real qualification builders
 * run, so these assertions pin the actual wire payload the backend receives.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockApi = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))
const routerSpies = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }))
const currentRoute = vi.hoisted(() => ({ params: {}, query: {}, meta: {} }))

vi.mock('@/api', () => ({ default: mockApi }))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))
vi.mock('vue-router', () => ({
  useRouter: () => routerSpies,
  useRoute: () => currentRoute,
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, name, opts) => ({
      name: name ? `admin.workflow-definition.${name}` : 'admin.workflow-definition',
      ...(opts || {}),
    }),
  }),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return { useLicenseComputed: () => ({ availableModules: ref(['cmdb']) }) }
})
vi.mock('@/filters/datetime', () => ({ default: (v) => v }))

import WorkflowList from '../../views/list.vue'
import CreateWorkflowDefinition from '../../views/create.vue'

let crudProps = {}
let refreshCalls = 0
const crudStub = {
  props: ['fetchFn', 'deleteFn', 'updateFn', 'bulkUpdateFn', 'columns'],
  template: '<div class="crud"><slot name="add-controls" :refresh-list="refresh" /></div>',
  created() {
    crudProps = this.$props
  },
  methods: {
    refresh() {
      refreshCalls++
    },
  },
}

const formStub = {
  name: 'WorkflowDefinitionForm',
  props: ['defaultValue', 'processing', 'backRoute', 'disabled', 'parentId'],
  emits: ['submit'],
  template: '<div class="form" />',
}

const listStubs = {
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: crudStub,
  FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
  FlotoDeleteBtn: { template: '<button />' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MInput: { template: '<input />', props: ['modelValue'] },
  MIcon: { template: '<i />' },
  MAffix: { template: '<div><slot /></div>' },
  MTab: { template: '<div><slot /></div>', props: ['activeKey'] },
  MTabPane: { template: '<div />', props: ['tab'] },
  AutomationFilterPicker: { template: '<div />' },
  ConfigureDiscoveryDrawer: { template: '<div />' },
}

const mountList = () => shallowMount(WorkflowList, { global: { stubs: listStubs } })
const mountCreate = () =>
  shallowMount(CreateWorkflowDefinition, {
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
        WorkflowDefinitionForm: formStub,
      },
    },
  })

/** The `quals` array the list actually sends for the current control state. */
const sentQuals = () => mockApi.post.mock.calls[0][1].qualDetails.quals

const relationalQual = (key, operator, valueType, value) => ({
  type: 'RelationalQualificationRest',
  leftOperand: { type: 'DbOperandRest', key },
  operator,
  rightOperand: { type: 'ValueOperandRest', value: { type: valueType, value } },
})

beforeEach(() => {
  vi.clearAllMocks()
  crudProps = {}
  refreshCalls = 0
  currentRoute.params = {}
  currentRoute.query = {}
  mockApi.get.mockResolvedValue({})
  mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
})

describe('workflow-definition search & filter flow', () => {
  it('sends only the tab qualification when no search term or filter is set', async () => {
    mountList()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toEqual([
      relationalQual('type', 'equal', 'EnumValueRest', 'classification'),
    ])
  })

  it('adds a "name contains" qualification once the user types a search term', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.searchTerm = 'ping'
    await wrapper.vm.$nextTick()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toContainEqual(
      relationalQual('name', 'contains', 'StringValueRest', 'ping')
    )
  })

  it('maps the "enabled" filter to disabled = false', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.handleFilteTypeChange('enabled', () => {})
    await wrapper.vm.$nextTick()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toContainEqual(
      relationalQual('disabled', 'equal', 'BooleanValueRest', false)
    )
  })

  it('maps any non-"enabled" filter to disabled = true', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.handleFilteTypeChange('disabled', () => {})
    await wrapper.vm.$nextTick()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toContainEqual(
      relationalQual('disabled', 'equal', 'BooleanValueRest', true)
    )
  })

  it('refreshes the list when the filter changes', async () => {
    const wrapper = mountList()

    wrapper.vm.$.setupState.handleFilteTypeChange('enabled', () => refreshCalls++)

    expect(refreshCalls).toBe(1)
    expect(wrapper.vm.$.setupState.filterType).toBe('enabled')
  })

  it('switches the type qualification when the user moves to the discovery tab', async () => {
    const wrapper = mountList()
    wrapper.vm.$.setupState.currentTab = 'discovery'
    await wrapper.vm.$nextTick()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toContainEqual(
      relationalQual('type', 'equal', 'EnumValueRest', 'discovery')
    )
  })

  it('combines search, filter and tab into three qualifications', async () => {
    const wrapper = mountList()
    const { setupState } = wrapper.vm.$
    setupState.searchTerm = 'ping'
    setupState.currentTab = 'discovery'
    setupState.handleFilteTypeChange('enabled', () => {})
    await wrapper.vm.$nextTick()

    await crudProps.fetchFn(1000, 0)

    expect(sentQuals()).toEqual([
      relationalQual('name', 'contains', 'StringValueRest', 'ping'),
      relationalQual('disabled', 'equal', 'BooleanValueRest', false),
      relationalQual('type', 'equal', 'EnumValueRest', 'discovery'),
    ])
  })

  it('shows the discovery-type column only on the discovery tab', async () => {
    const wrapper = mountList()
    const keys = () => crudProps.columns.map((c) => c.key)

    expect(keys()).not.toContain('discoveryPatternType')

    wrapper.vm.$.setupState.currentTab = 'discovery'
    await wrapper.vm.$nextTick()

    expect(keys()).toContain('discoveryPatternType')
  })

  it('redirects into the create page when the list is opened with a _setup query', async () => {
    currentRoute.query = { _setup: 'true', moduleName: 'discovery' }
    mountList()

    await crudProps.fetchFn(1000, 0)

    expect(routerSpies.replace).toHaveBeenCalledWith({
      name: 'admin.workflow-definition.create',
      query: { _setup: 'true', moduleName: 'discovery' },
    })
  })

  it('still returns the fetched rows when the _setup redirect throws', async () => {
    currentRoute.query = { _setup: 'true' }
    routerSpies.replace.mockImplementationOnce(() => {
      throw new Error('no such route')
    })
    mockApi.post.mockResolvedValueOnce({
      objectList: [{ id: 1, name: 'Row', disabled: false }],
      totalCount: 1,
    })
    mountList()

    const result = await crudProps.fetchFn(1000, 0)

    expect(result.total).toBe(1)
    expect(result.items[0].name).toBe('Row')
  })
})

describe('workflow-definition clone flow', () => {
  it('loads the source pattern and offers it as a new, editable copy', async () => {
    currentRoute.query = { cloningId: '12' }
    mockApi.get.mockResolvedValueOnce({
      id: 12,
      name: 'Ping Sweep',
      type: 'discovery',
      description: 'ICMP',
      tasksDetails: [{ id: 5 }],
      qualifierQualification: null,
      updatebleOob: false,
      discoveryPatternType: 'application',
    })
    const wrapper = mountCreate()
    await flushPromises()

    expect(mockApi.get).toHaveBeenCalledWith('/workflow-definition/12')
    const defaults = wrapper.findComponent(formStub).props('defaultValue')
    // the clone is a new record: no id, and always editable regardless of the source
    expect(defaults.id).toBeUndefined()
    expect(defaults.canEdit).toBe(true)
    expect(defaults.name).toBe('copy_of Ping Sweep')
    expect(defaults.description).toBe('ICMP')
    expect(defaults.tasksDetails).toEqual([{ id: 5 }])
    expect(defaults.discoveryPatternType).toBe('application')
  })

  it('falls back to the infrastructure discovery type when the source has none', async () => {
    currentRoute.query = { cloningId: '13' }
    mockApi.get.mockResolvedValueOnce({
      id: 13,
      name: 'No Type',
      type: 'classification',
      discoveryPatternType: undefined,
    })
    const wrapper = mountCreate()
    await flushPromises()

    expect(wrapper.findComponent(formStub).props('defaultValue').discoveryPatternType).toBe(
      'infrastructure'
    )
  })

  it('remounts the form after the clone data arrives so it re-reads its defaults', async () => {
    currentRoute.query = { cloningId: '14' }
    mockApi.get.mockResolvedValueOnce({ id: 14, name: 'Src', type: 'classification' })
    const wrapper = mountCreate()
    await flushPromises()

    expect(wrapper.vm.$.setupState.renderCount).toBe(2)
  })

  it('does not fetch anything when opened without a cloningId', async () => {
    const wrapper = mountCreate()
    await flushPromises()

    expect(mockApi.get).not.toHaveBeenCalled()
    expect(wrapper.findComponent(formStub).props('defaultValue').name).toBeUndefined()
  })

  it('saves the clone as a brand-new record via POST, not PATCH', async () => {
    currentRoute.query = { cloningId: '12' }
    mockApi.get.mockResolvedValueOnce({ id: 12, name: 'Ping Sweep', type: 'classification' })
    mockApi.post.mockResolvedValueOnce({ id: 77 })
    const wrapper = mountCreate()
    await flushPromises()

    const defaults = wrapper.findComponent(formStub).props('defaultValue')
    wrapper.findComponent(formStub).vm.$emit('submit', defaults)
    await flushPromises()

    expect(mockApi.post).toHaveBeenCalledWith(
      '/workflow-definition',
      expect.objectContaining({ name: 'copy_of Ping Sweep' }),
      expect.any(Object)
    )
    expect(mockApi.patch).not.toHaveBeenCalled()
    expect(routerSpies.push).toHaveBeenCalledWith({ name: 'admin.workflow-definition' })
  })
})
