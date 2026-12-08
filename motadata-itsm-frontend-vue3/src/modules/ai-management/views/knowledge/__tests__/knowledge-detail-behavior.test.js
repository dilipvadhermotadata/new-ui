import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  route: { params: { id: '7' } },
  push: vi.fn(),
  getModuleRoute: vi.fn((...a) => ({ name: 'r', args: a })),
  pageComputed: {},
  pageMethods: {},
  transform: vi.fn(),
  getFolder: vi.fn(),
  getSets: vi.fn(),
  update: vi.fn(),
  del: vi.fn(),
  items: [],
  removeItem: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRoute: () => mocks.route,
  useRouter: () => ({ push: mocks.push }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mocks.getModuleRoute }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => mocks.pageComputed,
  usePageMethods: () => mocks.pageMethods,
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: mocks.transform,
  isArchivedQualExist: vi.fn(),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiFolderApi: mocks.getFolder,
  getAiKnowledgeSetsApi: mocks.getSets,
  bulkRestoreApi: vi.fn(),
  updateAiKnowledgeSetApi: mocks.update,
  deleteAiKnowledgeSetApi: mocks.del,
}))

import KnowledgeDetail from '../knowledge-detail.vue'

const MOD = 'ai_knowledgeset'

// Renders the slots the page fills so the toolbar, list and alert are real DOM.
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn', 'page', 'moduleName'],
  emits: ['items-received'],
  setup(props, { slots, expose }) {
    const refreshList = vi.fn()
    CrudStub.refreshList = refreshList
    expose({})
    return () =>
      h('div', [
        slots['add-controls']?.({ refreshList }),
        slots['before-list']?.(),
        slots['bulk-actions']?.({ selected: [] }),
        slots['list-items']?.({
          items: mocks.items,
          removeItem: mocks.removeItem,
          update: vi.fn(),
          activateItem: vi.fn(),
          messageSize: 'lg',
        }),
      ])
  },
}
const named = (name, props = [], emits = []) => ({
  name,
  props,
  emits,
  template: '<div :class="name"><slot /></div>',
  data: () => ({ name }),
})
const BtnStub = {
  name: 'MButton',
  template: '<button class="btn" @click="$emit(\'click\')"><slot /></button>',
  emits: ['click'],
}
const PickerStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'options'],
  emits: ['update:modelValue'],
  template: '<div><slot name="trigger" :toggle="() => {}" /></div>',
}
const AlertStub = {
  name: 'MAlert',
  template: '<div class="alert"><slot /><slot name="close-btn" /></div>',
}
const slotStub = { template: '<div><slot /></div>' }

let wrapper
const mountIt = async () => {
  wrapper = shallowMount(KnowledgeDetail, {
    global: {
      stubs: {
        AdminPage: slotStub,
        FlotoCrudContainer: CrudStub,
        FlotoFixedView: slotStub,
        FlotoScrollView: slotStub,
        MRow: slotStub,
        MCol: slotStub,
        MAlert: AlertStub,
        MButton: BtnStub,
        FlotoDropdownPicker: PickerStub,
        'router-link': { props: ['to'], template: '<a class="back"><slot /></a>' },
        CollectionCard: named('CollectionCard', ['collection', 'isArchived']),
        CollectionTableRow: named('CollectionTableRow'),
        CreateCollectionDrawer: named('CreateCollectionDrawer', ['visible', 'folderId', 'item']),
        MoveToFolderModal: named('MoveToFolderModal', ['visible', 'collection']),
        BulkActions: named('BulkActions', ['mode', 'moduleName']),
        ListTable: named('ListTable', ['columns', 'view']),
        FlotoNoData: named('FlotoNoData'),
        FlotoSearchBar: named('FlotoSearchBar'),
      },
    },
  })
  await flushPromises()
  return wrapper
}
const vmState = () => wrapper.vm.$.setupState
const refresh = () => CrudStub.refreshList

describe('knowledge-detail behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.route.params = { id: '7' }
    mocks.pageComputed = {}
    mocks.pageMethods = {}
    mocks.items = []
    mocks.transform.mockReturnValue(undefined)
    mocks.getFolder.mockResolvedValue({ name: 'Folder A' })
    mocks.getSets.mockResolvedValue({ items: [] })
    mocks.update.mockResolvedValue({})
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  describe('folder header', () => {
    it('shows the folder name in the breadcrumb and links back to all folders', async () => {
      await mountIt()
      expect(mocks.getFolder).toHaveBeenCalledWith(7)
      expect(wrapper.text()).toContain('Folder A')
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('ai-knowledge')
    })

    it('keeps an empty title and logs when the folder cannot be loaded', async () => {
      mocks.getFolder.mockRejectedValue(new Error('404'))
      await mountIt()
      expect(console.error).toHaveBeenCalled()
      expect(vmState().folderTitle).toBe('')
    })

    it('runs the module page fetch hook when the page store provides one', async () => {
      const fetchPage = vi.fn().mockResolvedValue()
      mocks.pageMethods = { [`fetch${MOD[0].toUpperCase()}${MOD.slice(1)}Page`]: fetchPage }
      await mountIt()
      expect(fetchPage).toHaveBeenCalled()
    })
  })

  describe('view and list rendering', () => {
    const items = [{ id: 1 }, { id: 2 }]

    it('grid view renders one card per collection and none of the table', async () => {
      mocks.items = items
      await mountIt()
      expect(wrapper.findAllComponents({ name: 'CollectionCard' })).toHaveLength(2)
      expect(wrapper.findComponent({ name: 'ListTable' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(false)
    })

    it('grid view with no collections shows the empty state', async () => {
      await mountIt()
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
    })

    it('toggle switches to the table (with its columns) and back', async () => {
      mocks.items = items
      await mountIt()
      const toggle = wrapper.findAll('.btn')[1]
      await toggle.trigger('click')
      const table = wrapper.findComponent({ name: 'ListTable' })
      expect(table.exists()).toBe(true)
      expect(table.props('columns').map((c) => c.key)).toEqual([
        'title',
        'description',
        'totalKb',
        'totalWebsite',
        'totalFile',
        'enabled',
        'actions',
      ])
      expect(wrapper.findComponent({ name: 'CollectionCard' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(false)
      await toggle.trigger('click')
      expect(wrapper.findAllComponents({ name: 'CollectionCard' })).toHaveLength(2)
    })

    it('cards forward the archived flag', async () => {
      mocks.items = items
      await mountIt()
      vmState().handleFilterChange('archive', refresh())
      await flushPromises()
      expect(wrapper.findComponent({ name: 'CollectionCard' }).props('isArchived')).toBe(true)
    })
  })

  describe('filters', () => {
    it.each([
      ['archive by value', 'archive', 'archive', true],
      ['all by value', 'all', undefined, false],
      ['object filter', { value: 'archive', systemName: 'Archive' }, 'archive', true],
      ['unknown value', 'nope', undefined, false],
    ])('%s', async (_l, input, mode, archived) => {
      await mountIt()
      vmState().handleFilterChange(input, refresh())
      expect(vmState().bulkActionsMode).toBe(mode)
      expect(vmState().isArchived).toBe(archived)
      expect(refresh()).toHaveBeenCalled()
      await flushPromises()
      expect(wrapper.findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
    })

    it('works without a refresh callback', async () => {
      await mountIt()
      expect(() => vmState().handleFilterChange('archive')).not.toThrow()
    })

    it('picking a filter in the dropdown refreshes the list', async () => {
      await mountIt()
      wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'archive')
      expect(vmState().selectedFilter.value).toBe('archive')
      expect(refresh()).toHaveBeenCalled()
    })
  })

  describe('fetching', () => {
    it('requests the folder with the search criteria, page offset, and records the page', async () => {
      const setPage = vi.fn()
      mocks.pageMethods = { [`${MOD}SetPageData`]: setPage }
      mocks.pageComputed = { [`${MOD}SearchCriterias`]: () => [{ c: 1 }] }
      mocks.transform.mockReturnValue({ q: 'x' })
      mocks.getSets.mockResolvedValue({ items: [1] })
      await mountIt()
      const data = await wrapper.findComponent(CrudStub).props('fetchFn')(25, 50)
      expect(mocks.transform).toHaveBeenCalledWith(MOD, [{ c: 1 }])
      expect(mocks.getSets).toHaveBeenCalledWith(7, { q: 'x' }, 25, 50)
      expect(setPage).toHaveBeenCalledWith({ current: 3 })
      expect(data).toEqual({ items: [1] })
    })

    it('falls back to empty criteria when the transform yields nothing', async () => {
      await mountIt()
      await wrapper.findComponent(CrudStub).props('fetchFn')(10, 0)
      expect(mocks.getSets).toHaveBeenCalledWith(7, {}, 10, 0)
    })

    it('uses the archive qualification instead of search criteria on the archive filter', async () => {
      mocks.transform.mockReturnValue({ q: 'x' })
      await mountIt()
      vmState().handleFilterChange('archive', refresh())
      await wrapper.findComponent(CrudStub).props('fetchFn')(10, 0)
      const qual = mocks.getSets.mock.calls.at(-1)[1]
      expect(qual.type).toBe('FlatQualificationRest')
      expect(qual.quals).toHaveLength(1)
    })

    it('lets search criteria through when the filter has no qualification object', async () => {
      mocks.transform.mockReturnValue({ q: 'x' })
      await mountIt()
      vmState().selectedFilter = { value: 'weird' }
      await wrapper.findComponent(CrudStub).props('fetchFn')(10, 0)
      expect(mocks.getSets.mock.calls.at(-1)[1]).toEqual({ q: 'x' })
    })

    it('propagates fetch failure to the container', async () => {
      mocks.getSets.mockRejectedValue(new Error('down'))
      await mountIt()
      await expect(wrapper.findComponent(CrudStub).props('fetchFn')(10, 0)).rejects.toThrow('down')
    })

    it('opens on the restored page', async () => {
      mocks.pageComputed = { [`${MOD}PageData`]: () => ({ current: 4 }) }
      await mountIt()
      expect(wrapper.findComponent(CrudStub).props('page')).toBe(4)
    })

    it('stores received item ids when a setter exists, and ignores them otherwise', async () => {
      const setIds = vi.fn()
      mocks.pageMethods = { [`${MOD}SetListIds`]: setIds }
      await mountIt()
      wrapper.findComponent(CrudStub).vm.$emit('items-received', [{ id: 3 }, { id: 9 }])
      expect(setIds).toHaveBeenCalledWith([3, 9])
      wrapper.unmount()
      mocks.pageMethods = {}
      await mountIt()
      expect(() =>
        wrapper.findComponent(CrudStub).vm.$emit('items-received', [{ id: 1 }])
      ).not.toThrow()
    })
  })

  describe('CRUD callbacks', () => {
    it('update and delete go to the knowledge-set API (delete is not permanent)', async () => {
      await mountIt()
      const crud = wrapper.findComponent(CrudStub)
      await crud.props('updateFn')({ id: 4, title: 'T' })
      expect(mocks.update).toHaveBeenCalledWith(4, { id: 4, title: 'T' })
      await crud.props('deleteFn')({ id: 4 })
      expect(mocks.del).toHaveBeenCalledWith(4, false)
      await expect(crud.props('createFn')({ a: 1 })).resolves.toEqual({ a: 1 })
    })
  })

  describe('toolbar actions', () => {
    it('Create opens the drawer for a new collection in this folder', async () => {
      await mountIt()
      vmState().currentCollection = { id: 1 }
      await wrapper.findAll('.btn')[2].trigger('click')
      const d = wrapper.findComponent({ name: 'CreateCollectionDrawer' })
      expect(d.props('visible')).toBe(true)
      expect(d.props('item')).toBeNull()
      expect(d.props('folderId')).toBe(7)
    })

    it('edit passes the collection to the drawer', async () => {
      mocks.items = [{ id: 1 }]
      await mountIt()
      wrapper.findComponent({ name: 'CollectionCard' }).vm.$emit('edit', { id: 1, title: 'x' })
      await flushPromises()
      const d = wrapper.findComponent({ name: 'CreateCollectionDrawer' })
      expect(d.props('item')).toEqual({ id: 1, title: 'x' })
      expect(d.props('visible')).toBe(true)
    })

    it('card click navigates to the collection element in this folder', async () => {
      mocks.items = [{ id: 5 }]
      await mountIt()
      wrapper.findComponent({ name: 'CollectionCard' }).vm.$emit('click', { id: 5 })
      expect(mocks.getModuleRoute).toHaveBeenLastCalledWith('ai-knowledge', 'collection-element', {
        params: { folderId: 7, id: 5 },
      })
      expect(mocks.push).toHaveBeenCalledTimes(1)
    })

    it('move-to-folder opens the modal; success refreshes the list', async () => {
      mocks.items = [{ id: 5 }]
      await mountIt()
      wrapper.findComponent({ name: 'CollectionCard' }).vm.$emit('move-to-folder', { id: 5 })
      await flushPromises()
      const m = wrapper.findComponent({ name: 'MoveToFolderModal' })
      expect(m.props('visible')).toBe(true)
      expect(m.props('collection')).toEqual({ id: 5 })
      m.vm.$emit('success')
      expect(refresh()).toHaveBeenCalled()
    })

    it.each([
      ['create', 'create'],
      ['update', 'update'],
    ])('drawer %s event refreshes the list', async (_l, evt) => {
      await mountIt()
      wrapper.findComponent({ name: 'CreateCollectionDrawer' }).vm.$emit(evt)
      expect(refresh()).toHaveBeenCalled()
    })

    it.each(['delete', 'archive', 'restore'])('card %s refreshes the list', async (evt) => {
      mocks.items = [{ id: 5 }]
      await mountIt()
      wrapper.findComponent({ name: 'CollectionCard' }).vm.$emit(evt, { id: 5 })
      await flushPromises()
      expect(refresh()).toHaveBeenCalled()
    })
  })

  describe('status change', () => {
    it('persists the new enabled flag then refreshes', async () => {
      mocks.items = [{ id: 5 }]
      await mountIt()
      wrapper
        .findComponent({ name: 'CollectionCard' })
        .vm.$emit('status-change', { collection: { id: 5 }, status: false })
      await flushPromises()
      expect(mocks.update).toHaveBeenCalledWith(5, { enabled: false })
      expect(refresh()).toHaveBeenCalled()
    })

    it('does not refresh when the update fails', async () => {
      mocks.update.mockRejectedValue(new Error('x'))
      mocks.items = [{ id: 5 }]
      await mountIt()
      wrapper
        .findComponent({ name: 'CollectionCard' })
        .vm.$emit('status-change', { collection: { id: 5 }, status: true })
      await flushPromises()
      expect(console.error).toHaveBeenCalled()
      expect(refresh()).not.toHaveBeenCalled()
    })
  })

  describe('bulk update errors', () => {
    it('shows an alert with the count, and dismisses it', async () => {
      await mountIt()
      expect(wrapper.find('.alert').exists()).toBe(false)
      wrapper
        .findComponent({ name: 'BulkActions' })
        .vm.$emit('bulk-update-error', [{ e: 1 }, { e: 2 }])
      await flushPromises()
      expect(wrapper.find('.alert').text()).toContain('2')
      vmState().bulkUpdateErrors = null
      await flushPromises()
      expect(wrapper.find('.alert').exists()).toBe(false)
    })

    it('shows no alert for an empty error list', async () => {
      await mountIt()
      wrapper.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [])
      await flushPromises()
      expect(wrapper.find('.alert').exists()).toBe(false)
    })
  })
})
