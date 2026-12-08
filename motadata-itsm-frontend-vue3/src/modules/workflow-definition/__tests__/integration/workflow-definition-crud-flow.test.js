/**
 * Integration: list -> create -> edit -> delete, driven through the REAL api layer.
 * Only `@/api` (the HTTP boundary) is mocked, so the real workflow-definition-api,
 * the real @/data/workflow-definition transforms and the real qualification builders
 * all run. The per-view unit tests stub the api module out, so this file is the only
 * place the view <-> transform wiring is actually exercised.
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
import EditWorkflow from '../../views/edit.vue'

/** Captures the crud-container props so the flow can drive fetch/delete/update itself. */
let crudProps = {}
const crudStub = {
  props: ['fetchFn', 'deleteFn', 'updateFn', 'bulkUpdateFn', 'columns'],
  template: '<div class="crud"><slot name="add-controls" :refresh-list="() => {}" /></div>',
  created() {
    crudProps = this.$props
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

const formStubs = {
  FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
  WorkflowDefinitionForm: formStub,
}

const mountList = () => shallowMount(WorkflowList, { global: { stubs: listStubs } })
const mountCreate = () => shallowMount(CreateWorkflowDefinition, { global: { stubs: formStubs } })
const mountEdit = () => shallowMount(EditWorkflow, { global: { stubs: formStubs } })

/** A raw server payload, in server field names (disabled/updatebleOob/updatedTime). */
const serverListItem = (over = {}) => ({
  id: 7,
  name: 'Ping Sweep',
  description: 'ICMP discovery',
  type: 'discovery',
  disabled: false,
  deleteableOob: true,
  updatebleOob: true,
  discoveryPatternType: 'infrastructure',
  createdTime: 1700000000000,
  updatedTime: 1700000009999,
  ...over,
})

beforeEach(() => {
  vi.clearAllMocks()
  crudProps = {}
  currentRoute.params = {}
  currentRoute.query = {}
  mockApi.get.mockResolvedValue({})
  mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
  mockApi.patch.mockResolvedValue({})
  mockApi.delete.mockResolvedValue({})
})

describe('workflow-definition CRUD flow', () => {
  describe('list -> fetch', () => {
    it('searches byqual and maps the server payload through the real list transform', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [serverListItem()],
        totalCount: 1,
      })
      mountList()

      const result = await crudProps.fetchFn(25, 50)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/workflow-definition/search/byqual',
        { qualDetails: expect.objectContaining({ type: 'FlatQualificationRest' }) },
        { params: { offset: 50, size: 25 }, notify: false }
      )
      expect(result.total).toBe(1)
      expect(result.items).toHaveLength(1)
      // server `disabled: false` becomes view-facing `enabled: true`
      expect(result.items[0]).toMatchObject({
        id: 7,
        name: 'Ping Sweep',
        enabled: true,
        canEdit: true,
        canDelete: true,
        createdAt: 1700000000000,
        updatedAt: 1700000009999,
      })
      expect(result.items[0].disabled).toBeUndefined()
    })

    it('inverts a disabled server row to enabled: false', async () => {
      mockApi.post.mockResolvedValueOnce({
        objectList: [serverListItem({ disabled: true })],
        totalCount: 1,
      })
      mountList()

      const { items } = await crudProps.fetchFn(1000, 0)

      expect(items[0].enabled).toBe(false)
    })

    it('defaults offset to 0 and size to 1000 when the container passes nothing', async () => {
      mountList()

      await crudProps.fetchFn(undefined, undefined)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/workflow-definition/search/byqual',
        expect.any(Object),
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('returns an empty list when the server omits objectList', async () => {
      mockApi.post.mockResolvedValueOnce({ totalCount: 0 })
      mountList()

      const result = await crudProps.fetchFn(1000, 0)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('create', () => {
    it('posts the real server-shaped payload and returns to the list on success', async () => {
      mockApi.post.mockResolvedValueOnce({ id: 99 })
      const wrapper = mountCreate()
      await flushPromises()

      const form = wrapper.findComponent(formStub)
      form.vm.$emit('submit', {
        name: 'New Pattern',
        type: 'discovery',
        description: 'desc',
        discoveryPatternType: 'application',
        tasksDetails: [{ id: 1 }],
        qualifications: { groups: [], operators: [], qualType: 'batchQual' },
      })
      await flushPromises()

      const [url, payload] = mockApi.post.mock.calls[0]
      expect(url).toBe('/workflow-definition')
      expect(payload).toMatchObject({
        name: 'New Pattern',
        type: 'discovery',
        description: 'desc',
        // only carried for type === discovery
        discoveryPatternType: 'application',
        tasksDetails: [{ id: 1 }],
      })
      expect(payload).toHaveProperty('qualifierQualification')
      expect(routerSpies.push).toHaveBeenCalledWith({ name: 'admin.workflow-definition' })
    })

    it('drops discoveryPatternType for a classification pattern', async () => {
      mockApi.post.mockResolvedValueOnce({ id: 100 })
      const wrapper = mountCreate()
      await flushPromises()

      wrapper.findComponent(formStub).vm.$emit('submit', {
        name: 'Classify',
        type: 'classification',
        discoveryPatternType: 'infrastructure',
      })
      await flushPromises()

      expect(mockApi.post.mock.calls[0][1]).not.toHaveProperty('discoveryPatternType')
    })

    it('clears processing and stays on the page when the create call fails', async () => {
      mockApi.post.mockRejectedValueOnce(new Error('500'))
      const wrapper = mountCreate()
      await flushPromises()

      const form = wrapper.findComponent(formStub)
      form.vm.$emit('submit', { name: 'Doomed', type: 'classification' })
      await flushPromises()

      expect(routerSpies.push).not.toHaveBeenCalled()
      expect(wrapper.findComponent(formStub).props('processing')).toBe(false)
    })

    it('starts from a classification/infrastructure draft that the user can edit', async () => {
      const wrapper = mountCreate()
      await flushPromises()

      expect(wrapper.findComponent(formStub).props('defaultValue')).toMatchObject({
        type: 'classification',
        discoveryPatternType: 'infrastructure',
        canEdit: true,
        qualifications: { groups: [], operators: [] },
      })
    })
  })

  describe('edit', () => {
    it('loads the record through the real detail transform and hands it to the form', async () => {
      currentRoute.params = { id: '42' }
      mockApi.get.mockResolvedValueOnce({
        id: 42,
        name: 'Existing',
        type: 'discovery',
        description: 'd',
        tasksDetails: [],
        qualifierQualification: null,
        updatebleOob: true,
        discoveryPatternType: 'application',
      })
      const wrapper = mountEdit()
      await flushPromises()

      expect(mockApi.get).toHaveBeenCalledWith('/workflow-definition/42')
      const form = wrapper.findComponent(formStub)
      expect(form.props('defaultValue')).toMatchObject({
        id: 42,
        name: 'Existing',
        canEdit: true,
        discoveryPatternType: 'application',
      })
      // a null server qualification becomes an empty batchQual, not null
      expect(form.props('defaultValue').qualifications).toEqual({
        groups: [],
        operators: [],
        qualType: 'batchQual',
      })
      expect(form.props('disabled')).toBe(false)
    })

    it('disables the form for a record the server marks non-updatable', async () => {
      currentRoute.params = { id: '43' }
      mockApi.get.mockResolvedValueOnce({ id: 43, name: 'OOB', updatebleOob: false })
      const wrapper = mountEdit()
      await flushPromises()

      expect(wrapper.findComponent(formStub).props('disabled')).toBe(true)
    })

    it('patches the record and returns to the list on save', async () => {
      currentRoute.params = { id: '42' }
      mockApi.get.mockResolvedValueOnce({ id: 42, name: 'Existing', updatebleOob: true })
      const wrapper = mountEdit()
      await flushPromises()

      wrapper.findComponent(formStub).vm.$emit('submit', {
        id: 42,
        name: 'Renamed',
        type: 'classification',
      })
      await flushPromises()

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/workflow-definition/42',
        expect.objectContaining({ name: 'Renamed', type: 'classification' }),
        expect.any(Object)
      )
      expect(routerSpies.push).toHaveBeenCalledWith({ name: 'admin.workflow-definition' })
    })

    it('redirects to 404 when the record cannot be loaded', async () => {
      currentRoute.params = { id: '404' }
      mockApi.get.mockRejectedValueOnce(new Error('not found'))
      const wrapper = mountEdit()
      await flushPromises()

      expect(routerSpies.replace).toHaveBeenCalledWith({ name: '404' })
      expect(wrapper.findComponent(formStub).exists()).toBe(false)
    })

    it('clears processing and stays on the page when the save fails', async () => {
      currentRoute.params = { id: '42' }
      mockApi.get.mockResolvedValueOnce({ id: 42, name: 'Existing', updatebleOob: true })
      mockApi.patch.mockRejectedValueOnce(new Error('500'))
      const wrapper = mountEdit()
      await flushPromises()

      wrapper.findComponent(formStub).vm.$emit('submit', { id: 42, name: 'X' })
      await flushPromises()

      expect(routerSpies.push).not.toHaveBeenCalled()
      expect(wrapper.findComponent(formStub).props('processing')).toBe(false)
    })
  })

  describe('list -> row actions', () => {
    it('deletes by id', async () => {
      mountList()

      await crudProps.deleteFn({ id: 7, name: 'Ping Sweep' })

      expect(mockApi.delete).toHaveBeenCalledWith('/workflow-definition/7', expect.any(Object))
    })

    it('toggles enable by patching disabled and re-transforming the returned row', async () => {
      mockApi.patch.mockResolvedValueOnce(serverListItem({ disabled: true }))
      mountList()

      const updated = await crudProps.updateFn({ id: 7, disabled: true })

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/workflow-definition/7',
        { disabled: true },
        expect.any(Object)
      )
      expect(updated.enabled).toBe(false)
    })

    it('bulk-updates ordering as an id-keyed objOrder map', async () => {
      mountList()

      await crudProps.bulkUpdateFn([
        { id: 3, order: 1 },
        { id: 9, order: 2 },
      ])

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/workflow-definition/bulk/update',
        { 3: { objOrder: 1 }, 9: { objOrder: 2 } },
        expect.any(Object)
      )
    })
  })
})
