import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// The global FlotoCrudContainer stub renders no slots, so the list rows and
// the refresh handle are unreachable from the existing view tests.

const api = vi.hoisted(() => ({
  getProjectTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createProjectTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeProjectTypeApi: vi.fn().mockResolvedValue({ ok: true }),
  updateProjectTypeApi: vi.fn().mockResolvedValue({ ok: true }),
  getRiskTypesApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  createRiskTypeApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeRiskTypeApi: vi.fn().mockResolvedValue({ ok: true }),
  updateRiskTypeApi: vi.fn().mockResolvedValue({ ok: true }),
}))
const fetchProjectTypes = vi.hoisted(() => vi.fn())
const fetchRiskTypes = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../project-management-api', () => api)
vi.mock('@/state/project-type/helpers', () => ({
  useProjectTypeMethods: () => ({ fetchProjectTypes }),
}))
vi.mock('@/state/project-risk-type/helpers', () => ({
  useProjectRiskTypeMethods: () => ({ fetchProjectRiskTypes: fetchRiskTypes }),
}))
vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: { name: 'SortableListItem', template: '<li><slot /></li>' },
}))
vi.mock('@/modules/organization/components/single-item.vue', () => ({
  default: {
    name: 'Item',
    props: ['item', 'useColor', 'type'],
    emits: ['update', 'remove'],
    template: '<div class="single-item" />',
  },
}))
vi.mock('@/modules/change-management/components/single-entry-form.vue', () => ({
  default: { name: 'AddForm', template: '<div class="add-form" />' },
}))

import ProjectTypeList from '../views/project-type-list.vue'
import RiskTypeList from '../views/risk-type-list.vue'

const refreshSpy = vi.fn()

// Renders the scoped slots the real container provides, unlike the global stub.
const FlotoCrudContainer = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn'],
  methods: { refresh: refreshSpy },
  template:
    '<div class="crud"><slot name="item" :item="item" :edit="update" :update="update" :remove="remove" /><slot name="form" :submit="update" :defaultItem="item" /></div>',
  data: () => ({ item: { id: 7, name: 'Internal' } }),
  setup() {
    return { update: vi.fn(), remove: vi.fn() }
  },
}

const stubs = {
  FlotoCrudContainer,
  // setup.js stubs AdminPage without a slot, which would hide the whole view
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  FlotoFixedView: { name: 'FlotoFixedView', template: '<div><slot /></div>' },
  FlotoPageHeader: { name: 'FlotoPageHeader', template: '<div><slot /></div>' },
  FlotoScrollView: { name: 'FlotoScrollView', template: '<div><slot /></div>' },
}

const mountList = (Comp) => mount(Comp, { global: { stubs } })
const st = (w) => w.vm.$.setupState

beforeEach(() => vi.clearAllMocks())

// The two lists are the same component shape over different endpoints, so
// they are driven through one table.
const CASES = [
  {
    label: 'ProjectTypeList',
    Comp: ProjectTypeList,
    get: 'getProjectTypesApi',
    create: 'createProjectTypeApi',
    remove: 'removeProjectTypeApi',
    update: 'updateProjectTypeApi',
    fetch: fetchProjectTypes,
    fns: {
      get: 'getProjectTypes',
      add: 'addProjectType',
      del: 'deleteProjectType',
      upd: 'updateProjectType',
    },
    type: 'project_type',
  },
  {
    label: 'RiskTypeList',
    Comp: RiskTypeList,
    get: 'getRiskTypesApi',
    create: 'createRiskTypeApi',
    remove: 'removeRiskTypeApi',
    update: 'updateRiskTypeApi',
    fetch: fetchRiskTypes,
    fns: { get: 'getRiskTypes', add: 'addRiskType', del: 'deleteRiskType', upd: 'updateRiskType' },
    type: 'project_risk',
  },
]

describe.each(CASES)('$label', (c) => {
  it('renders a row per item through the list slot', () => {
    const w = mountList(c.Comp)
    const item = w.findComponent({ name: 'Item' })
    expect(item.exists()).toBe(true)
    expect(item.props('item')).toEqual({ id: 7, name: 'Internal' })
    expect(item.props('type')).toBe(c.type)
    expect(item.props('useColor')).toBe(true)
  })

  it('renders the add form', () => {
    expect(mountList(c.Comp).find('.add-form').exists()).toBe(true)
  })

  it('pages the list through the api', async () => {
    const w = mountList(c.Comp)
    await st(w)[c.fns.get](25, 50)
    expect(api[c.get]).toHaveBeenCalledWith({}, 25, 50)
  })

  it('refreshes the shared store after a create', async () => {
    const w = mountList(c.Comp)
    await expect(st(w)[c.fns.add]({ name: 'New' })).resolves.toEqual({ id: 1 })
    expect(api[c.create]).toHaveBeenCalledWith({ name: 'New' })
    expect(c.fetch).toHaveBeenCalledWith({ force: true })
  })

  it('refreshes the shared store after an update', async () => {
    const w = mountList(c.Comp)
    await expect(st(w)[c.fns.upd]({ id: 7 })).resolves.toEqual({ ok: true })
    expect(api[c.update]).toHaveBeenCalledWith({ id: 7 })
    expect(c.fetch).toHaveBeenCalledWith({ force: true })
  })

  it('refreshes the shared store after a delete', async () => {
    const w = mountList(c.Comp)
    await expect(st(w)[c.fns.del]({ id: 7 })).resolves.toEqual({ ok: true })
    expect(api[c.remove]).toHaveBeenCalledWith({ id: 7 })
    expect(c.fetch).toHaveBeenCalledWith({ force: true })
  })

  it('leaves the store alone when the api rejects', async () => {
    const w = mountList(c.Comp)
    api[c.remove].mockRejectedValueOnce(new Error('boom'))
    await expect(st(w)[c.fns.del]({ id: 7 })).rejects.toThrow('boom')
    expect(c.fetch).not.toHaveBeenCalled()
  })

  it('refreshes the list through the container handle', () => {
    const w = mountList(c.Comp)
    st(w).refresh()
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('wires every crud handler into the container', () => {
    const w = mountList(c.Comp)
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud.props('fetchFn')).toBe(st(w)[c.fns.get])
    expect(crud.props('createFn')).toBe(st(w)[c.fns.add])
    expect(crud.props('updateFn')).toBe(st(w)[c.fns.upd])
    expect(crud.props('deleteFn')).toBe(st(w)[c.fns.del])
  })
})
