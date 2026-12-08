import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { h, ref, reactive, nextTick } from 'vue'
import { mount, flushPromises } from '@vue/test-utils'

const push = vi.hoisted(() => vi.fn())
const state = vi.hoisted(() => ({
  items: [],
  listing: [],
  pageData: {},
  refreshList: null,
  activateItem: null,
  remove: null,
  update: null,
}))
const pageMethods = vi.hoisted(() => ({}))
const preferences = vi.hoisted(() => ({ ref: null }))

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
    ai_agentPageData: () => state.pageData,
    ai_teamPageData: () => state.pageData,
  }),
  usePageMethods: () => pageMethods,
}))
vi.mock('@/state/preference/helpers', async () => {
  const { ref: vueRef } = await import('vue')
  preferences.ref = vueRef({})
  return {
    usePreferenceComputed: () => ({
      preferences: preferences.ref,
      defaultListingColumns: () => state.listing,
    }),
    usePreferenceMethods: () => ({}),
  }
})
vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildNameFilterQuery: vi.fn((term) => ({ name: term })),
}))
vi.mock('../../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'b', default: true, order: 2 },
    { key: 'a', default: true, order: 1 },
    { key: 'hidden', default: false },
  ],
}))
vi.mock('../../../ai-management-api', () => ({
  getAgentsListApi: vi.fn(),
  updateAiModelApi: vi.fn(() => Promise.resolve({})),
  deleteAiModelApi: vi.fn(() => Promise.resolve({})),
}))

import Constants from '@/constants'
import * as api from '../../../ai-management-api'
import AgentTab from '../agent-tab.vue'
import TeamTab from '../team-tab.vue'

const Crud = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'updateFn', 'deleteFn', 'moduleName', 'resourceName', 'skeleton', 'page'],
  emits: ['items-received'],
  setup(props, { slots }) {
    state.refreshList = vi.fn()
    state.activateItem = vi.fn()
    state.remove = vi.fn()
    state.update = vi.fn()
    return () =>
      h('div', { class: 'crud' }, [
        slots['add-controls']({ refreshList: state.refreshList }),
        slots['before-list'](),
        slots['list-items']({
          items: state.items,
          activateItem: state.activateItem,
          remove: state.remove,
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
const rowSlotter = (name) => ({
  name,
  props: ['columns', 'items'],
  render() {
    return h('div', { class: name }, this.$slots.row?.({ item: { id: 5 }, remove: () => {} }))
  },
})
const stubs = {
  FlotoCrudContainer: Crud,
  FlotoScrollView: pass('FlotoScrollView'),
  FlotoFixedView: pass('FlotoFixedView'),
  FlotoNoData: pass('FlotoNoData'),
  FlotoCardSkeleton: pass('FlotoCardSkeleton'),
  FlotoTableSkeleton: pass('FlotoTableSkeleton'),
  MRow: pass('MRow'),
  MCol: pass('MCol'),
  MAlert: pass('MAlert'),
  MIcon: {
    props: ['name'],
    render() {
      return h('i', { 'data-icon': this.name })
    },
  },
  MTooltip: {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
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
  MInput: {
    name: 'MInput',
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue', 'enterKey'],
    render() {
      return h('input', {
        value: this.modelValue,
        onInput: (e) => this.$emit('update:modelValue', e.target.value),
        onKeyup: () => this.$emit('enterKey'),
      })
    },
  },
  AgentCard: {
    name: 'AgentCard',
    props: { agent: Object, isTeam: Boolean, moduleName: String },
    emits: ['edit', 'archive', 'restore', 'delete'],
    render: () => h('div', { class: 'agent-card' }),
  },
  ListTable: rowSlotter('ListTable'),
  TableRow: {
    name: 'TableRow',
    props: ['moduleName'],
    emits: ['archive', 'restore'],
    render: () => h('div', { class: 'row' }),
  },
}

const flush = async () => {
  await flushPromises()
  await nextTick()
}
const raf = () => {
  vi.advanceTimersByTime(40)
}

describe.each([
  ['AgentTab', AgentTab, Constants.AI_AGENT, 'ai_agent', { edit: 'edit', create: 'create' }],
  ['TeamTab', TeamTab, Constants.AI_TEAM, 'ai_team', { edit: 'edit-team', create: 'create-team' }],
])('%s behavior', (_n, Comp, moduleName, key, routes) => {
  let wrapper
  const mountTab = async () => {
    wrapper = mount(Comp, { global: { stubs } })
    await flush()
    return wrapper
  }
  const crud = () => wrapper.findComponent({ name: 'FlotoCrudContainer' })
  const isTeam = moduleName === Constants.AI_TEAM

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers({ toFake: ['requestAnimationFrame'] })
    state.items = [{ id: 1 }, { id: 2 }]
    state.listing = []
    state.pageData = {}
    preferences.ref.value = {}
    for (const k of Object.keys(pageMethods)) delete pageMethods[k]
    api.getAgentsListApi.mockResolvedValue({ items: [] })
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.useRealTimers()
  })

  describe('fetching', () => {
    it('sends an empty qualification when the search box is blank', async () => {
      await mountTab()
      await crud().props('fetchFn')(10, 0)
      expect(api.getAgentsListApi).toHaveBeenCalledWith(moduleName, {}, 10, 0)
    })

    it('sends a trimmed name filter after typing and pressing enter', async () => {
      await mountTab()
      await wrapper.find('input').setValue('  alpha ')
      await wrapper.find('input').trigger('keyup')
      expect(state.refreshList).toHaveBeenCalled()
      await crud().props('fetchFn')(10, 0)
      expect(api.getAgentsListApi).toHaveBeenCalledWith(
        moduleName,
        { flat: [{ name: 'alpha' }] },
        10,
        0
      )
    })

    it('treats a whitespace-only term as no filter', async () => {
      await mountTab()
      await wrapper.find('input').setValue('   ')
      await crud().props('fetchFn')(5, 0)
      expect(api.getAgentsListApi).toHaveBeenCalledWith(moduleName, {}, 5, 0)
    })

    it('stores the computed page number when a page setter exists', async () => {
      const setter = vi.fn()
      pageMethods[`${key}SetPageData`] = setter
      await mountTab()
      const data = await crud().props('fetchFn')(10, 20)
      expect(setter).toHaveBeenCalledWith({ current: 3 })
      expect(data).toEqual({ items: [] })
    })

    it('still resolves when no page setter exists', async () => {
      await mountTab()
      await expect(crud().props('fetchFn')(10, 0)).resolves.toEqual({ items: [] })
    })

    it('propagates a list API failure to the container', async () => {
      api.getAgentsListApi.mockRejectedValue(new Error('down'))
      await mountTab()
      await expect(crud().props('fetchFn')(10, 0)).rejects.toThrow('down')
    })

    it('opens on the restored page', async () => {
      state.pageData = { current: 4 }
      await mountTab()
      expect(crud().props('page')).toBe(4)
    })

    it('opens on page 1 when no page data is stored', async () => {
      await mountTab()
      expect(crud().props('page')).toBe(1)
    })
  })

  describe('crud callbacks', () => {
    it('deletes by id through the module-scoped API', async () => {
      await mountTab()
      await crud().props('deleteFn')({ id: 9 })
      expect(api.deleteAiModelApi).toHaveBeenCalledWith(moduleName, [9])
    })

    it('updates through the API', async () => {
      await mountTab()
      await crud().props('updateFn')({ id: 3, name: 'n' })
      expect(api.updateAiModelApi).toHaveBeenCalledTimes(1)
      const [id, data, opts] = api.updateAiModelApi.mock.calls[0]
      expect([id, data]).toEqual([3, { id: 3, name: 'n' }])
      expect(opts).toEqual(isTeam ? { moduleName, resourceKey: 'teams' } : undefined)
    })

    it('records received item ids through the page setter when present', async () => {
      const setIds = vi.fn()
      pageMethods[`${key}SetListIds`] = setIds
      await mountTab()
      crud().vm.$emit('items-received', [{ id: 1 }, { id: 2 }])
      expect(setIds).toHaveBeenCalledWith([1, 2])
    })

    it('ignores received items when no ids setter exists', async () => {
      await mountTab()
      expect(() => crud().vm.$emit('items-received', [{ id: 1 }])).not.toThrow()
    })
  })

  describe('mount lifecycle', () => {
    it('awaits the module page fetch when the store exposes one', async () => {
      const cap = key.charAt(0).toUpperCase() + key.slice(1)
      const fetchPage = vi.fn(() => Promise.resolve())
      pageMethods[`fetch${cap}Page`] = fetchPage
      await mountTab()
      expect(fetchPage).toHaveBeenCalledTimes(1)
    })
  })

  describe('view modes', () => {
    it('renders one card per item in grid view with the right team flag', async () => {
      await mountTab()
      const cards = wrapper.findAllComponents({ name: 'AgentCard' })
      expect(cards).toHaveLength(2)
      expect(cards[0].props('isTeam')).toBe(isTeam)
      expect(cards[0].props('moduleName')).toBe(moduleName)
      expect(crud().props('skeleton')).toBe('card')
    })

    it('shows the empty state in grid view when there are no items', async () => {
      state.items = []
      await mountTab()
      expect(wrapper.find('.FlotoNoData').exists()).toBe(true)
    })

    it('shows the skeleton while switching and then the table', async () => {
      await mountTab()
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      expect(wrapper.find('.FlotoTableSkeleton').exists()).toBe(true)
      expect(wrapper.find('.ListTable').exists()).toBe(false)
      raf()
      await nextTick()
      expect(wrapper.find('.FlotoTableSkeleton').exists()).toBe(false)
      expect(wrapper.find('.ListTable').exists()).toBe(true)
      expect(crud().props('skeleton')).toBe('table')
    })

    it('uses the card skeleton when switching back to grid', async () => {
      await mountTab()
      const toggle = () => wrapper.findAll('button.m-btn')[0].trigger('click')
      await toggle()
      raf()
      await nextTick()
      await toggle()
      expect(wrapper.find('.FlotoCardSkeleton').exists()).toBe(true)
      raf()
      await nextTick()
      expect(wrapper.findAllComponents({ name: 'AgentCard' })).toHaveLength(2)
    })

    it('toggle icon and tooltip reflect the next view', async () => {
      await mountTab()
      expect(wrapper.find('[data-icon="listView"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('list_view')
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      expect(wrapper.find('[data-icon="card-view"]').exists()).toBe(true)
      expect(wrapper.text()).toContain('card_view')
    })

    it('list view table row bubbles archive and restore to a list refresh', async () => {
      await mountTab()
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      raf()
      await nextTick()
      const row = wrapper.findComponent({ name: 'TableRow' })
      expect(row.props('moduleName')).toBe(moduleName)
      row.vm.$emit('archive')
      row.vm.$emit('restore')
      expect(state.refreshList).toHaveBeenCalledTimes(2)
    })
  })

  describe('card events', () => {
    it('edit activates the item and routes to the edit page', async () => {
      await mountTab()
      wrapper.findComponent({ name: 'AgentCard' }).vm.$emit('edit', { id: 1 })
      expect(state.activateItem).toHaveBeenCalledWith({ id: 1 })
      const dest = push.mock.calls[0][0]
      expect(dest).toMatchObject({ mod: 'ai-studio', name: routes.edit, params: { id: 1 } })
      if (isTeam) expect(dest.query).toEqual({ moduleName })
    })

    it.each(['archive', 'restore', 'delete'])('%s refreshes the list', async (evt) => {
      await mountTab()
      wrapper.findComponent({ name: 'AgentCard' }).vm.$emit(evt, { id: 1 })
      expect(state.refreshList).toHaveBeenCalledTimes(1)
    })
  })

  describe('columns', () => {
    it('falls back to default columns sorted by order', async () => {
      await mountTab()
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      raf()
      await nextTick()
      expect(
        wrapper
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['a', 'b'])
    })

    it('uses the saved listing order and drops unknown keys', async () => {
      state.listing = ['b', 'nope', 'a']
      await mountTab()
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      raf()
      await nextTick()
      expect(
        wrapper
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['b', 'a'])
    })

    it('recomputes columns when preferences change', async () => {
      await mountTab()
      state.listing = ['b']
      preferences.ref.value = { changed: true }
      await nextTick()
      await wrapper.findAll('button.m-btn')[0].trigger('click')
      raf()
      await nextTick()
      expect(
        wrapper
          .findComponent({ name: 'ListTable' })
          .props('columns')
          .map((c) => c.key)
      ).toEqual(['b'])
    })
  })
})
