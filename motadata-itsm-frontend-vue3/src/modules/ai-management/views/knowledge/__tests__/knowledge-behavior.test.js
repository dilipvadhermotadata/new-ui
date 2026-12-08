import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const push = vi.hoisted(() => vi.fn())
const state = vi.hoisted(() => ({
  items: [],
  criterias: undefined,
  pageData: {},
  refreshList: null,
  removeItem: null,
  update: null,
}))
const pageMethods = vi.hoisted(() => ({}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (mod, name, opts) => ({ mod, name, ...opts }) }),
}))
vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRouter: () => ({ push }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({
    ai_knowledge_set_folderPageData: () => state.pageData,
    ai_knowledge_set_folderSearchCriterias: () => state.criterias,
  }),
  usePageMethods: () => pageMethods,
}))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn((mod, c) => (c ? { transformed: c } : null)),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiFoldersApi: vi.fn(),
  updateAiFolderApi: vi.fn(() => Promise.resolve({})),
  deleteAiFolderApi: vi.fn(() => Promise.resolve({})),
}))

import constants from '@/constants'
import * as api from '@/modules/ai-management/ai-management-api'
import Knowledge from '../knowledge.vue'

const MODULE = constants.AI_KNOWLEDGE_SET_FOLDER
const Crud = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'deleteFn', 'createFn', 'moduleName', 'page'],
  emits: ['items-received'],
  setup(props, { slots }) {
    state.refreshList = vi.fn()
    state.removeItem = vi.fn()
    state.update = vi.fn()
    return () =>
      h('div', [
        slots['add-controls']({ refreshList: state.refreshList }),
        slots['before-list'](),
        slots['bulk-actions']({ selected: [] }),
        slots['list-items']({
          items: state.items,
          removeItem: state.removeItem,
          update: state.update,
          messageSize: 'lg',
        }),
      ])
  },
}
const pass = (name) => ({
  name,
  render() {
    return h('div', { class: name }, this.$slots.default?.())
  },
})
const stubs = {
  AdminPage: pass('AdminPage'),
  FlotoCrudContainer: Crud,
  FlotoScrollView: pass('FlotoScrollView'),
  FlotoFixedView: pass('FlotoFixedView'),
  FlotoNoData: pass('FlotoNoData'),
  MRow: pass('MRow'),
  MCol: pass('MCol'),
  MIcon: {
    props: ['name'],
    render() {
      return h('i', { 'data-icon': this.name })
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h(
        'button',
        { class: 'm-btn', onClick: () => this.$emit('click') },
        this.$slots.default?.()
      )
    },
  },
  FlotoSearchBar: {
    name: 'FlotoSearchBar',
    props: ['moduleName', 'modelValue'],
    emits: ['change'],
    render: () => h('div', { class: 'search' }),
  },
  FlotoDropdownPicker: {
    name: 'FlotoDropdownPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    render() {
      return h('div', { class: 'picker' }, this.$slots.trigger?.({ toggle: () => {} }))
    },
  },
  BulkActions: {
    name: 'BulkActions',
    props: ['moduleName', 'mode'],
    emits: ['bulk-update-error'],
    render: () => h('div'),
  },
  ListTable: {
    name: 'ListTable',
    props: ['columns'],
    emits: ['item-click'],
    render() {
      return h(
        'div',
        { class: 'ListTable' },
        this.$slots.row?.({ item: { id: 8 }, update: () => {} })
      )
    },
  },
  KnowledgeCard: {
    name: 'KnowledgeCard',
    props: ['collection', 'isArchived'],
    emits: ['click', 'edit', 'delete', 'archive', 'restore'],
    render: () => h('div', { class: 'card' }),
  },
  KnowledgeTableRow: {
    name: 'KnowledgeTableRow',
    props: ['isArchived'],
    emits: ['edit', 'delete', 'archive', 'restore'],
    render: () => h('div', { class: 'row' }),
  },
  CreateFolderDrawer: {
    name: 'CreateFolderDrawer',
    props: ['visible', 'item'],
    emits: ['create', 'update', 'update:visible'],
    render: () => h('div', { class: 'drawer' }),
  },
}

describe('knowledge.vue behavior', () => {
  let wrapper
  const mountIt = async () => {
    wrapper = mount(Knowledge, { global: { stubs } })
    await flushPromises()
    return wrapper
  }
  const crud = () => wrapper.findComponent({ name: 'FlotoCrudContainer' })
  const picker = () => wrapper.findComponent({ name: 'FlotoDropdownPicker' })
  const drawer = () => wrapper.findComponent({ name: 'CreateFolderDrawer' })
  const btn = (text) => wrapper.findAll('button.m-btn').find((b) => b.text().includes(text))
  const toggleView = () =>
    wrapper
      .findAll('button.m-btn')
      .find((b) => b.find('[data-icon="listView"],[data-icon="card-view"]').exists())

  beforeEach(() => {
    vi.clearAllMocks()
    state.items = [{ id: 1 }, { id: 2 }]
    state.criterias = undefined
    state.pageData = {}
    for (const k of Object.keys(pageMethods)) delete pageMethods[k]
    api.getAiFoldersApi.mockResolvedValue({ items: [] })
  })
  afterEach(() => wrapper?.unmount())

  describe('fetching', () => {
    it('uses an empty qualification when there is no search and "All" is selected', async () => {
      await mountIt()
      await crud().props('fetchFn')(10, 0)
      expect(api.getAiFoldersApi).toHaveBeenCalledWith({}, 10, 0)
    })

    it('sends the transformed search criteria for "All"', async () => {
      state.criterias = [{ field: 'name' }]
      await mountIt()
      await crud().props('fetchFn')(10, 0)
      expect(api.getAiFoldersApi).toHaveBeenCalledWith({ transformed: [{ field: 'name' }] }, 10, 0)
    })

    it('sends only the removed=true qualification for the Archive filter, ignoring search', async () => {
      state.criterias = [{ field: 'name' }]
      await mountIt()
      picker().vm.$emit('update:modelValue', 'archive')
      await nextTick()
      await crud().props('fetchFn')(10, 0)
      const [qual] = api.getAiFoldersApi.mock.calls[0]
      expect(qual.type).toBe('FlatQualificationRest')
      expect(JSON.stringify(qual.quals)).toContain('removed')
    })

    it('reports the page number via the page setter and returns the data', async () => {
      const setter = vi.fn()
      pageMethods[`${MODULE}SetPageData`] = setter
      await mountIt()
      const data = await crud().props('fetchFn')(10, 30)
      expect(setter).toHaveBeenCalledWith({ current: 4, filter: 'all' })
      expect(data).toEqual({ items: [] })
    })

    it('propagates an API failure', async () => {
      api.getAiFoldersApi.mockRejectedValue(new Error('down'))
      await mountIt()
      await expect(crud().props('fetchFn')(10, 0)).rejects.toThrow('down')
    })

    it('restores the stored page', async () => {
      state.pageData = { current: 3 }
      await mountIt()
      expect(crud().props('page')).toBe(3)
    })

    it('awaits the module page fetch on mount when the store has one', async () => {
      const cap = MODULE.charAt(0).toUpperCase() + MODULE.slice(1)
      const fetchPage = vi.fn(() => Promise.resolve())
      pageMethods[`fetch${cap}Page`] = fetchPage
      await mountIt()
      expect(fetchPage).toHaveBeenCalledTimes(1)
    })
  })

  describe('crud callbacks', () => {
    it('updates a folder through the API', async () => {
      await mountIt()
      await crud().props('updateFn')({ id: 4, name: 'x' })
      expect(api.updateAiFolderApi).toHaveBeenCalledWith(4, { id: 4, name: 'x' })
    })

    it('deletes a folder without cascading', async () => {
      await mountIt()
      await crud().props('deleteFn')({ id: 4 })
      expect(api.deleteAiFolderApi).toHaveBeenCalledWith(4, false)
    })

    it('create resolves with the data because the drawer owns creation', async () => {
      await mountIt()
      await expect(crud().props('createFn')({ a: 1 })).resolves.toEqual({ a: 1 })
    })

    it('records item ids through the setter when present', async () => {
      const setIds = vi.fn()
      pageMethods[`${MODULE}SetListIds`] = setIds
      await mountIt()
      crud().vm.$emit('items-received', [{ id: 1 }, { id: 2 }])
      expect(setIds).toHaveBeenCalledWith([1, 2])
    })

    it('tolerates a missing ids setter', async () => {
      await mountIt()
      expect(() => crud().vm.$emit('items-received', [{ id: 1 }])).not.toThrow()
    })
  })

  describe('filter', () => {
    it('shows the selected filter label and refreshes on change', async () => {
      await mountIt()
      expect(picker().text()).toContain('All')
      picker().vm.$emit('update:modelValue', 'archive')
      await nextTick()
      expect(state.refreshList).toHaveBeenCalledTimes(1)
      expect(picker().text()).toContain('Archive')
    })

    it('passes archive mode to bulk actions only for the archive filter', async () => {
      await mountIt()
      const bulk = () => wrapper.findComponent({ name: 'BulkActions' })
      expect(bulk().props('mode')).toBeUndefined()
      expect(bulk().props('moduleName')).toBe(MODULE)
      picker().vm.$emit('update:modelValue', 'archive')
      await nextTick()
      expect(bulk().props('mode')).toBe('archive')
      picker().vm.$emit('update:modelValue', 'all')
      await nextTick()
      expect(bulk().props('mode')).toBeUndefined()
    })

    it('flags cards as archived under the archive filter', async () => {
      await mountIt()
      expect(wrapper.findComponent({ name: 'KnowledgeCard' }).props('isArchived')).toBe(false)
      picker().vm.$emit('update:modelValue', 'archive')
      await nextTick()
      expect(wrapper.findComponent({ name: 'KnowledgeCard' }).props('isArchived')).toBe(true)
    })

    it('accepts a full option object as well as a key', async () => {
      await mountIt()
      picker().vm.$emit('update:modelValue', picker().props('options')[1])
      await nextTick()
      expect(picker().text()).toContain('Archive')
    })

    it('search bar change triggers a refresh', async () => {
      await mountIt()
      const bar = wrapper.findComponent({ name: 'FlotoSearchBar' })
      expect(bar.props('moduleName')).toBe(MODULE)
      bar.vm.$emit('change')
      expect(state.refreshList).toHaveBeenCalledTimes(1)
    })
  })

  describe('views', () => {
    it('renders a card per collection in grid view', async () => {
      await mountIt()
      expect(wrapper.findAllComponents({ name: 'KnowledgeCard' })).toHaveLength(2)
      expect(wrapper.find('.ListTable').exists()).toBe(false)
    })

    it('shows the empty state in grid view with no collections', async () => {
      state.items = []
      await mountIt()
      expect(wrapper.find('.FlotoNoData').exists()).toBe(true)
    })

    it('toggles to list view with the four columns and back', async () => {
      await mountIt()
      await toggleView().trigger('click')
      expect(wrapper.findAllComponents({ name: 'KnowledgeCard' })).toHaveLength(0)
      expect(
        wrapper
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['name', 'description', 'aiKnowledgeSetCount', 'actions'])
      await toggleView().trigger('click')
      expect(wrapper.findAllComponents({ name: 'KnowledgeCard' })).toHaveLength(2)
    })

    it('does not show the grid empty state in list view', async () => {
      state.items = []
      await mountIt()
      await toggleView().trigger('click')
      expect(wrapper.find('.FlotoNoData').exists()).toBe(false)
    })
  })

  describe('collection actions', () => {
    it.each([
      ['card', async () => wrapper.findComponent({ name: 'KnowledgeCard' })],
      [
        'row',
        async () => {
          await toggleView().trigger('click')
          return wrapper.findComponent({ name: 'KnowledgeTableRow' })
        },
      ],
    ])('%s edit opens the drawer with that folder', async (_n, getTarget) => {
      await mountIt()
      const target = await getTarget()
      target.vm.$emit('edit', { id: 1, name: 'F' })
      await nextTick()
      expect(drawer().props('item')).toEqual({ id: 1, name: 'F' })
    })

    it.each(['delete', 'archive', 'restore'])('card %s refreshes the list', async (evt) => {
      await mountIt()
      wrapper.findComponent({ name: 'KnowledgeCard' }).vm.$emit(evt)
      expect(state.refreshList).toHaveBeenCalledTimes(1)
    })

    it.each(['delete', 'archive', 'restore'])('row %s refreshes the list', async (evt) => {
      await mountIt()
      await toggleView().trigger('click')
      wrapper.findComponent({ name: 'KnowledgeTableRow' }).vm.$emit(evt)
      expect(state.refreshList).toHaveBeenCalledTimes(1)
    })

    it('clicking a card routes to the collection detail', async () => {
      await mountIt()
      wrapper.findComponent({ name: 'KnowledgeCard' }).vm.$emit('click', { id: 2 })
      expect(push).toHaveBeenCalledWith({
        mod: 'ai-knowledge',
        name: 'knowledge-detail',
        params: { id: 2 },
      })
    })

    it('clicking a table item routes to the collection detail', async () => {
      await mountIt()
      await toggleView().trigger('click')
      wrapper.findComponent({ name: 'ListTable' }).vm.$emit('item-click', { id: 6 })
      expect(push.mock.calls[0][0].params).toEqual({ id: 6 })
    })
  })

  describe('create/edit drawer', () => {
    it('is closed until Create Folder is clicked, then opens with no item', async () => {
      await mountIt()
      expect(drawer().exists()).toBe(false)
      await btn('create_folder').trigger('click')
      expect(drawer().props()).toMatchObject({ visible: true, item: null })
    })

    it('create-after-edit clears the previously edited folder', async () => {
      await mountIt()
      wrapper.findComponent({ name: 'KnowledgeCard' }).vm.$emit('edit', { id: 1 })
      await nextTick()
      await btn('create_folder').trigger('click')
      expect(drawer().props('item')).toBeNull()
    })

    it.each(['create', 'update'])('refreshes the list after the drawer emits %s', async (evt) => {
      await mountIt()
      await btn('create_folder').trigger('click')
      drawer().vm.$emit(evt)
      expect(state.refreshList).toHaveBeenCalledTimes(1)
    })

    it('unmounts the drawer when it requests to close', async () => {
      await mountIt()
      await btn('create_folder').trigger('click')
      drawer().vm.$emit('update:visible', false)
      await nextTick()
      expect(drawer().exists()).toBe(false)
    })
  })
})
