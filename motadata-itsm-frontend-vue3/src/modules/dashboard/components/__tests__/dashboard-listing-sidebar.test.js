import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

const m = vi.hoisted(() => ({
  defaultId: null,
  setDefault: null,
  favs: null,
  toggleFav: null,
  clone: null,
  remove: null,
  prefs: null,
  categories: {},
  loadCategories: null,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: (mod, name) => `${mod}/${name}` }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ dashboardPreferenceForUser: m.prefs }),
}))
vi.mock('../../composables/useDefaultDashboard', () => ({
  useDefaultDashboard: () => ({
    defaultDashboardId: m.defaultId,
    setDefaultDashboard: m.setDefault,
  }),
}))
vi.mock('../../composables/useDashboardFavourites', () => ({
  useDashboardFavourites: () => ({ favouriteIdSet: m.favs, toggleFavourite: m.toggleFav }),
}))
vi.mock('../../composables/useDashboardCategories', () => ({
  useDashboardCategories: () => ({
    categoryName: (id) => m.categories[id],
    load: m.loadCategories,
  }),
}))
vi.mock('../../composables/useDashboardApi', () => ({
  useDashboardApi: () => ({
    cloneDashboardApi: m.clone,
    dashboardRemoveSearchApi: m.remove,
  }),
}))

import Sidebar from '../dashboard-listing-sidebar.vue'

const board = (id, extra = {}) => ({ id, name: `Board ${id}`, ...extra })

const NavList = {
  name: 'FlotoNavList',
  props: ['groups', 'emptyMessage', 'itemKey', 'ariaLabel'],
  template:
    '<div><div v-for="g in groups" :key="g.key"><slot v-for="i in g.items" name="row" :item="i" /></div></div>',
}
const Row = {
  name: 'DashboardRow',
  props: {
    dashboard: Object,
    isDefault: Boolean,
    showAsPinned: Boolean,
    active: Boolean,
    canManage: Boolean,
    isFavourite: Boolean,
  },
  template: '<i />',
}
const Drawer = {
  name: 'CreateDashboardDrawer',
  props: ['open', 'mode', 'defaultData', 'cxoUsers'],
  template: '<i />',
}

const mountSidebar = (props = {}) =>
  shallowMountWithPlugins(Sidebar, {
    props: { dashboards: [], ...props },
    global: {
      stubs: {
        FlotoNavList: NavList,
        DashboardRow: Row,
        CreateDashboardDrawer: Drawer,
        MInput: { name: 'MInput', props: ['modelValue'], template: '<input />' },
        MTab: { name: 'MTab', props: ['activeKey'], template: '<div><slot /></div>' },
        MTabPane: { name: 'MTabPane', props: ['tab'], template: '<i />' },
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { name: 'MButton', template: '<button><slot /></button>' },
        FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
      },
    },
  })

const groupKeys = (w) =>
  w
    .findComponent(NavList)
    .props('groups')
    .map((g) => g.key)
const groupItems = (w, key) =>
  w
    .findComponent(NavList)
    .props('groups')
    .find((g) => g.key === key)
    ?.items.map((i) => i.id)

describe('DashboardListingSidebar', () => {
  beforeEach(() => {
    m.defaultId = ref(null)
    m.favs = ref(new Set())
    m.prefs = ref({})
    m.categories = {}
    m.setDefault = vi.fn().mockResolvedValue()
    m.toggleFav = vi.fn()
    m.clone = vi.fn().mockResolvedValue()
    m.remove = vi.fn().mockResolvedValue()
    m.loadCategories = vi.fn()
  })

  it('loads categories on setup and links to the manage page', () => {
    const w = mountSidebar()
    expect(m.loadCategories).toHaveBeenCalledTimes(1)
    expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toBe('dashboard/managedashboard')
    expect(w.findComponent(NavList).props('emptyMessage')).toBe('no_dashboard_found')
  })

  it.each([
    [true, 1],
    [false, 0],
  ])('canManage=%s shows %i create button', (canManage, count) => {
    const w = mountSidebar({ canManage })
    expect(w.findAll('button[aria-label="create_dashboard"]')).toHaveLength(count)
  })

  it.each([
    [true, 1],
    [false, 0],
  ])(
    'showCollapse=%s renders %i collapse button and emits collapse',
    async (showCollapse, count) => {
      const w = mountSidebar({ showCollapse })
      const btn = w.findAll('button[aria-label="collapse"]')
      expect(btn).toHaveLength(count)
      if (count) {
        await btn[0].trigger('click')
        expect(w.emitted('collapse')).toHaveLength(1)
      }
    }
  )

  describe('grouping', () => {
    it('hides disabled dashboards and puts uncategorised ones under other', () => {
      const w = mountSidebar({ dashboards: [board(1), board(2, { disabled: true })] })
      expect(groupKeys(w)).toEqual(['other'])
      expect(groupItems(w, 'other')).toEqual([1])
    })

    it('groups by category alphabetically, then the uncategorised rest', () => {
      m.categories = { 10: 'Zeta', 11: 'Alpha' }
      const w = mountSidebar({
        dashboards: [board(1, { categoryId: 10 }), board(2, { categoryId: 11 }), board(3)],
      })
      expect(groupKeys(w)).toEqual(['category:Alpha', 'category:Zeta', 'other'])
    })

    it('keeps a favourite in its category too, with unique nav keys', () => {
      m.categories = { 10: 'Ops' }
      m.favs.value = new Set([1])
      const w = mountSidebar({ dashboards: [board(1, { categoryId: 10 })] })
      expect(groupKeys(w)).toEqual(['favourite', 'category:Ops'])
      const navKeys = w
        .findComponent(NavList)
        .props('groups')
        .flatMap((g) => g.items.map((i) => i.navKey))
      expect(navKeys).toEqual(['favourite:1', 'category:Ops:1'])
    })

    it('lists the 5 most recently viewed first, newest on top, using row time or preference fallback', () => {
      m.prefs.value = [{ dashboardId: 7, lastViewedTime: 900 }]
      const dashboards = [
        board(1, { lastViewedTime: 100 }),
        board(2, { lastViewedTime: 500 }),
        board(3, { lastViewedTime: 300 }),
        board(4, { lastViewedTime: 200 }),
        board(5, { lastViewedTime: 400 }),
        board(6, { lastViewedTime: 50 }),
        board(7),
        board(8),
      ]
      const w = mountSidebar({ dashboards })
      expect(groupItems(w, 'recent')).toEqual([7, 2, 5, 3, 4])
    })

    it('ignores a non-array/empty preference without recent group', () => {
      const w = mountSidebar({ dashboards: [board(1)] })
      expect(groupKeys(w)).not.toContain('recent')
    })
  })

  describe('tabs and search', () => {
    const dashboards = [
      board(1, { name: 'Sales', deleteableOob: true, updatebleOob: true }),
      board(2, { name: 'Out of box', deleteableOob: false, updatebleOob: false }),
      board(3, { name: 'Shared one', deleteableOob: true, updatebleOob: false }),
    ]
    const ids = (w) =>
      w
        .findComponent(NavList)
        .props('groups')
        .flatMap((g) => g.items.map((i) => i.id))

    it.each([
      ['all', [1, 2, 3]],
      ['mine', [1]],
      ['shared', [3]],
      ['predefined', [2]],
    ])('tab %s shows %j', async (key, expected) => {
      const w = mountSidebar({ dashboards })
      await w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', key)
      expect(ids(w)).toEqual(expected)
    })

    it('renders the four tab panes', () => {
      const w = mountSidebar({ dashboards })
      expect(w.findAllComponents({ name: 'MTabPane' }).map((p) => p.props('tab'))).toEqual([
        'all',
        'created_by_me',
        'shared_with_me',
        'predefined',
      ])
    })

    it.each([
      ['  SALES ', [1]],
      ['zzz', []],
      ['', [1, 2, 3]],
    ])('search %j matches %j case-insensitively', async (q, expected) => {
      const w = mountSidebar({ dashboards })
      await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', q)
      expect(ids(w)).toEqual(expected)
    })
  })

  describe('default dashboard', () => {
    it('pins the default board above the list as active', () => {
      m.defaultId.value = 2
      const w = mountSidebar({ dashboards: [board(1), board(2)], modelValue: 2, canManage: true })
      const pinned = w.findAllComponents(Row).find((r) => r.props('showAsPinned'))
      expect(pinned.props()).toMatchObject({ isDefault: true, active: true, canManage: true })
      expect(pinned.props('dashboard').id).toBe(2)
    })

    it('has no pinned row when the default is filtered out or absent', () => {
      m.defaultId.value = 99
      const w = mountSidebar({ dashboards: [board(1)] })
      expect(w.findAllComponents(Row).some((r) => r.props('showAsPinned'))).toBe(false)
    })

    it('flags list rows for default, active and favourite state', () => {
      m.defaultId.value = 1
      m.favs.value = new Set([2])
      const w = mountSidebar({ dashboards: [board(1), board(2)], modelValue: 2 })
      const row2 = w
        .findAllComponents(Row)
        .find((r) => !r.props('showAsPinned') && r.props('dashboard').id === 2)
      expect(row2.props()).toMatchObject({ isDefault: false, active: true, isFavourite: true })
    })
  })

  describe('row events', () => {
    const rowOf = (w) => w.findAllComponents(Row)[0]

    it('select emits update:modelValue with the id', async () => {
      const w = mountSidebar({ dashboards: [board(5)] })
      await rowOf(w).vm.$emit('select', board(5))
      expect(w.emitted('update:modelValue')[0]).toEqual([5])
    })

    it('favourite toggles through the favourites composable', async () => {
      const w = mountSidebar({ dashboards: [board(5)] })
      await rowOf(w).vm.$emit('favourite', 5)
      expect(m.toggleFav).toHaveBeenCalledWith(5)
    })

    it('edit opens the drawer in edit mode with the board', async () => {
      const w = mountSidebar({ dashboards: [board(5)], cxoUsers: [1] })
      await rowOf(w).vm.$emit('action', { type: 'edit', dashboard: board(5) })
      const drawer = w.findComponent(Drawer)
      expect(drawer.props()).toMatchObject({ open: true, mode: 'edit', cxoUsers: [1] })
      expect(drawer.props('defaultData')).toEqual(board(5))
    })

    it('default marks the board as default', async () => {
      const w = mountSidebar({ dashboards: [board(5)] })
      await rowOf(w).vm.$emit('action', { type: 'default', dashboard: board(5) })
      expect(m.setDefault).toHaveBeenCalledWith(5)
    })

    it.each([
      ['clone', 'clone'],
      ['delete', 'remove'],
    ])('%s calls the API and then refreshes', async (type, api) => {
      const w = mountSidebar({ dashboards: [board(5)] })
      await rowOf(w).vm.$emit('action', { type, dashboard: board(5) })
      expect(m[api]).toHaveBeenCalledWith(5)
      await flushPromises()
      expect(w.emitted('refresh')).toHaveLength(1)
    })
  })

  describe('create flow', () => {
    const openCreate = async (w) => {
      await w.find('button[aria-label="create_dashboard"]').trigger('click')
      return w.findComponent(Drawer)
    }

    it('opens the drawer in create mode', async () => {
      const w = mountSidebar({ canManage: true })
      const drawer = await openCreate(w)
      expect(drawer.props()).toMatchObject({ open: true, mode: 'create' })
    })

    it('closing the drawer via v-model:open hides it', async () => {
      const w = mountSidebar({ canManage: true })
      const drawer = await openCreate(w)
      await drawer.vm.$emit('update:open', false)
      expect(w.findComponent(Drawer).props('open')).toBe(false)
    })

    it('saved in create mode emits created, selects the board and refreshes', async () => {
      const w = mountSidebar({ canManage: true })
      const drawer = await openCreate(w)
      await drawer.vm.$emit('saved', { id: 42 })
      expect(w.emitted('created')[0]).toEqual([42])
      expect(w.emitted('update:modelValue')[0]).toEqual([42])
      expect(w.emitted('refresh')).toHaveLength(1)
    })

    it('saved without an id only refreshes', async () => {
      const w = mountSidebar({ canManage: true })
      const drawer = await openCreate(w)
      await drawer.vm.$emit('saved', undefined)
      expect(w.emitted('created')).toBeUndefined()
      expect(w.emitted('update:modelValue')).toBeUndefined()
      expect(w.emitted('refresh')).toHaveLength(1)
    })

    it('saved in edit mode selects but does not emit created', async () => {
      const w = mountSidebar({ dashboards: [board(5)] })
      await w.findAllComponents(Row)[0].vm.$emit('action', { type: 'edit', dashboard: board(5) })
      await w.findComponent(Drawer).vm.$emit('saved', { id: 5 })
      expect(w.emitted('created')).toBeUndefined()
      expect(w.emitted('update:modelValue')[0]).toEqual([5])
      expect(w.emitted('refresh')).toHaveLength(1)
    })
  })
})
