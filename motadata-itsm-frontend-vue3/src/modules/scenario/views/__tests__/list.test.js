import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouteState = { query: {}, params: {} }

vi.mock('vue-router', () => ({
  useRoute: () => ({ query: mockRouteState.query, params: mockRouteState.params }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { mockGetModuleRoute } = vi.hoisted(() => ({
  mockGetModuleRoute: vi.fn((module, route, args) => ({
    name: `${module}.${route}`,
    params: args?.params || {},
    query: args?.query || {},
  })),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

const mockGetScenariosApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDeleteScenarioApi = vi.fn().mockResolvedValue({})
const mockToggleEnableApi = vi.fn().mockResolvedValue({ id: 1, forList: true })

vi.mock('../../scenario-api', () => ({
  getScenariosApi: (...args) => mockGetScenariosApi(...args),
  deleteScenarioApi: (...args) => mockDeleteScenarioApi(...args),
  toggleEnableApi: (...args) => mockToggleEnableApi(...args),
}))

const extraStubs = {
  AdminPage: {
    name: 'AdminPage',
    template: '<div class="stub-AdminPage"><slot /></div>',
    props: ['removeScroll'],
  },
  FlotoCrudContainer: {
    name: 'FlotoCrudContainer',
    template: '<div class="stub-FlotoCrudContainer"></div>',
    props: ['fetchFn', 'deleteFn', 'updateFn', 'columns', 'asTable', 'scrollable', 'usePadding'],
  },
}

import ListView from '../list.vue'

describe('views/list.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    mockRouteState.query = {}
    mockRouteState.params = {}
  })

  const mountList = (props = {}) => shallowMount(ListView, { props, global: { stubs: extraStubs } })

  // ── Rendering ──────────────────────────────────────────────
  it('renders FlotoCrudContainer', () => {
    const wrapper = mountList()
    expect(wrapper.find('.stub-FlotoCrudContainer').exists()).toBe(true)
  })

  it('root element has flex-1 class when parentModule is set', () => {
    const wrapper = mountList({ parentModule: 'service_catalog' })
    expect(wrapper.element.className).toContain('flex-1')
  })

  it('root element does not have flex-1 class when no parentModule', () => {
    const wrapper = mountList()
    expect(wrapper.element.className || '').not.toContain('flex-1')
  })

  // ── tableColumns ───────────────────────────────────────────
  it('has 4 columns: name, description, enabled, actions', () => {
    const wrapper = mountList()
    const keys = wrapper.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'description', 'enabled', 'actions'])
  })

  // ── currentModule ──────────────────────────────────────────
  it('uses route.query.moduleName when available', () => {
    mockRouteState.query = { moduleName: 'change' }
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentModule).toBe('change')
  })

  it('uses route.params.moduleName when query is absent', () => {
    mockRouteState.params = { moduleName: 'problem' }
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentModule).toBe('problem')
  })

  it('falls back to REQUEST constant when no route data', () => {
    const wrapper = mountList()
    expect(wrapper.vm.$.setupState.currentModule).toBe('request')
  })

  it('uses parentModule prop over route when provided', () => {
    mockRouteState.query = { moduleName: 'change' }
    const wrapper = mountList({ parentModule: 'problem' })
    expect(wrapper.vm.$.setupState.currentModule).toBe('problem')
  })

  // ── getScenarios ───────────────────────────────────────────
  it('getScenarios calls getScenariosApi with currentModule and filter', async () => {
    mockRouteState.query = { moduleName: 'request' }
    const wrapper = mountList()
    await wrapper.vm.$.setupState.getScenarios(10, 0)
    expect(mockGetScenariosApi).toHaveBeenCalledWith(
      expect.objectContaining({ moduleName: 'request', filter: '' }),
      10,
      0
    )
  })

  it('getScenarios passes parentResourceId as parentId', async () => {
    const wrapper = mountList({ parentResourceId: 5 })
    await wrapper.vm.$.setupState.getScenarios(10, 0)
    expect(mockGetScenariosApi).toHaveBeenCalledWith(
      expect.objectContaining({ parentId: 5 }),
      10,
      0
    )
  })

  // ── deleteScenario ─────────────────────────────────────────
  it('deleteScenario calls deleteScenarioApi with moduleName and id', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.deleteScenario({ id: 7, moduleName: 'request' })
    expect(mockDeleteScenarioApi).toHaveBeenCalledWith('request', 7)
  })

  // ── updateScenario ─────────────────────────────────────────
  it('updateScenario calls toggleEnableApi with moduleName, id, and disabled flag', async () => {
    const wrapper = mountList()
    await wrapper.vm.$.setupState.updateScenario({ id: 3, moduleName: 'request', disabled: true })
    expect(mockToggleEnableApi).toHaveBeenCalledWith('request', 3, { disabled: true })
  })

  // ── edit-link parent scoping (TFS-44027) ───────────────────
  // The edit path has no :parentId segment, so parentId MUST travel in the query —
  // vue-router 4 discards unknown params, which made views/main.vue fall through to
  // its admin.automation branch and 404 for Manage-Service-Catalog-only technicians.
  describe('edit link parent scoping', () => {
    // The default stub renders no slots, so invoke the name slot to build the edit link.
    const slotStubs = {
      ...extraStubs,
      FlotoCrudContainer: {
        name: 'FlotoCrudContainer',
        template:
          '<div>' +
          '<slot name="name" :item="{ id: 1, name: \'std\', moduleName: \'request\' }" />' +
          '<slot name="name" :item="{ id: 2, name: \'sc\', moduleName: \'service_catalog\', parentId: 42 }" />' +
          '</div>',
      },
      FlotoLink: { template: '<a><slot /></a>' },
    }
    const editCallFor = (id) =>
      mockGetModuleRoute.mock.calls.find(
        (call) => call[0] === 'scenario' && call[1] === 'edit' && call[2]?.params?.id === id
      )

    beforeEach(() => shallowMount(ListView, { global: { stubs: slotStubs } }))

    it('scopes the edit link with query.parentId for a service-catalog scenario', () => {
      const call = editCallFor(2)
      expect(call).toBeDefined()
      expect(call[2].query).toEqual({ parentId: 42 })
    })

    it('never puts parentId in params, where vue-router 4 would discard it', () => {
      expect(editCallFor(2)[2].params).not.toHaveProperty('parentId')
    })

    it('leaves a standalone scenario edit link unscoped', () => {
      expect(editCallFor(1)[2].query).toEqual({ parentId: undefined })
    })
  })
})
