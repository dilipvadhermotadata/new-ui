import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

const h = vi.hoisted(() => ({
  api: {},
  router: { push: vi.fn() },
  user: { id: 1, isSuperAdmin: false, superAdminRole: false },
  licensed: ['customDashboard'],
  allowed: ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
  cxo: false,
  prefs: [],
  favs: [],
  defaultId: undefined,
  prefMethods: {},
  categories: {},
  users: [],
  groups: [],
  crud: { items: [], selectedItemIds: [] },
  refresh: vi.fn(),
  refreshList: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
  replaceAll: vi.fn(),
  toggleAll: vi.fn(),
  toggleItem: vi.fn(),
  auditOpen: vi.fn(),
  deferPlaceholder: false,
}))

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRouter: () => h.router,
  useRoute: () => ({ params: {}, query: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${Object.values(p).join(',')}` : k),
    tc: (k) => k,
    __t: (k) => k,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, r, a) => ({ name: r ? `${m}.${r}` : m, ...(a || {}) }),
  }),
}))
vi.mock('@constants', () => ({ default: { DASHBOARD: 'dashboard' } }))
vi.mock('@/utils/auth', () => ({ isCxoTechnician: () => h.cxo }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago:${v}` }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: h.licensed } }),
}))
vi.mock('@/state/auth/helpers', async () => {
  const { computed } = await import('vue')
  return { useAuthComputed: () => ({ user: computed(() => h.user) }) }
})
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: h.allowed },
    dashboardPreferenceForUser: { value: h.prefs },
    favouriteItems: { value: () => h.favs },
  }),
  usePreferenceMethods: () => h.prefMethods,
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => h.api,
}))
vi.mock('../../composables/useDashboardApi', () => ({ useDashboardApi: () => h.api }))
vi.mock('../../composables/useDefaultDashboard', async () => {
  const { computed } = await import('vue')
  return { useDefaultDashboard: () => ({ defaultDashboardId: computed(() => h.defaultId) }) }
})
vi.mock('../../composables/useDashboardCategories', () => ({
  useDashboardCategories: () => h.categories,
}))
vi.mock('@/modules/users/users-api', () => ({ getUsersApi: vi.fn() }))
vi.mock('@/modules/user-groups/user-groups-api', () => ({ getTechnicianGroupsApi: vi.fn() }))
vi.mock('@/data/user', () => ({ transformTechnicianPickerOptions: (u) => u }))
vi.mock('@/data/user-group', () => ({ transformTechnicianGroupPickerOptions: (g) => g }))

vi.mock('../create-dashboard-drawer.vue', () => ({
  default: {
    name: 'CreateDashboardDrawer',
    props: ['cxoUsers', 'defaultData', 'open'],
    emits: ['refresh', 'update:open'],
    template: '<div class="create-drawer" />',
  },
}))
vi.mock('@/modules/organization/components/admin-audit/admin-audit-drawer.vue', () => ({
  default: {
    name: 'AdminAuditDrawer',
    props: ['moduleName', 'resourceId', 'fetchFn'],
    setup(_, { expose }) {
      expose({ open: h.auditOpen })
    },
    template: '<div class="audit-drawer"><slot name="title" /></div>',
  },
}))
vi.mock('@/modules/reports/components/schedule/schedule-container.vue', () => ({
  default: {
    name: 'ScheduleContainer',
    props: ['fetchFn', 'createFn', 'updateFn', 'deleteFn'],
    template: '<div class="schedule" />',
  },
}))
vi.mock('@components/sortable/virtual-sortable-list.vue', async () => {
  const { h: vh } = await import('vue')
  return {
    default: {
      name: 'VirtualSortableList',
      props: ['modelValue', 'disabled'],
      emits: ['update:modelValue'],
      setup(props, { slots }) {
        return () =>
          vh(
            'div',
            { class: 'sortable' },
            props.modelValue.map((item) => slots.item({ item }))
          )
      },
    },
  }
})
vi.mock('../../components/lazy-tooltip.vue', () => ({
  default: { name: 'LazyTooltip', template: '<span><slot name="trigger" /><slot /></span>' },
}))
vi.mock('../../components/deferred-mount.vue', async () => {
  const { h: vh } = await import('vue')
  return {
    default: {
      name: 'DeferredMount',
      setup(_, { slots }) {
        return () => vh('div', (h.deferPlaceholder ? slots.placeholder : slots.default)())
      },
    },
  }
})

import { getUsersApi } from '@/modules/users/users-api'
import { getTechnicianGroupsApi } from '@/modules/user-groups/user-groups-api'
import ManageDashboard from '../manage-dashboard.vue'
import VirtualSortableList from '@components/sortable/virtual-sortable-list.vue'
import LazyTooltip from '../../components/lazy-tooltip.vue'
import DeferredMount from '../../components/deferred-mount.vue'
import AdminAuditDrawer from '@/modules/organization/components/admin-audit/admin-audit-drawer.vue'

const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'updateFn'],
  setup(_, { slots, expose }) {
    expose({ refresh: h.refresh })
    return () =>
      vh('div', [
        slots['add-controls']?.({ refreshList: h.refreshList }),
        slots['bulk-action-section']?.({
          selectedItemIds: h.crud.selectedItemIds,
          toggleSelectAll: h.toggleAll,
          refreshList: h.refreshList,
          items: h.crud.items,
        }),
        slots['list-items']?.({
          items: h.crud.items,
          selectedItemIds: h.crud.selectedItemIds,
          toggleSelectItem: h.toggleItem,
          toggleSelectAll: h.toggleAll,
          update: h.update,
          remove: h.remove,
          replaceAllItems: h.replaceAll,
        }),
        slots.default?.(),
      ])
  },
}
import { h as vh } from 'vue'

const stubs = {
  VirtualSortableList,
  LazyTooltip,
  DeferredMount,
  AdminAuditDrawer,
  FlotoCrudContainer: CrudStub,
  FlotoPageHeader: { template: '<div><slot name="after-title" /></div>' },
  FlotoFixedView: { template: '<div><slot /></div>' },
  FlotoNoData: { template: '<div class="no-data" />' },
  FlotoSearchBar: { name: 'FlotoSearchBar', emits: ['change'], template: '<div />' },
  FlotoAnchorLink: {
    emits: ['click'],
    template: '<a class="fav" @click="$emit(\'click\', $event)"><slot /></a>',
  },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a class="edit-link"><slot /></a>' },
  FlotoDeleteBtn: {
    emits: ['confirm'],
    template: '<button class="delete-btn" @click="$emit(\'confirm\')" />',
  },
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    template: '<div class="drawer"><slot name="title" /><slot /></div>',
  },
  FlotoConfirmModal: {
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    template: '<div class="confirm"><slot name="message" /></div>',
  },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTab: {
    name: 'MTab',
    props: ['activeKey'],
    emits: ['update:activeKey', 'change'],
    template: '<div><slot /></div>',
  },
  MTabPane: { props: ['tab'], template: '<span class="tab-label">{{ tab }}</span>' },
  MButton: {
    props: ['disabled'],
    emits: ['click'],
    template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
  },
  MCheckbox: {
    emits: ['change'],
    template: '<input type="checkbox" @change="$emit(\'change\')" />',
  },
  MSwitch: {
    props: ['disabled', 'checked'],
    emits: ['change'],
    template: '<button class="sw" :disabled="disabled" @click="$emit(\'change\', !checked)" />',
  },
  MIcon: { props: ['name', 'type'], template: '<i :data-name="name" :data-type="type" />' },
  MTag: { template: '<span class="tag"><slot /></span>' },
}

const row = (o = {}) => ({
  id: 10,
  name: 'Ops',
  enabled: true,
  canEdit: true,
  canDelete: true,
  archived: false,
  createdById: 1,
  userIds: [],
  groupIds: [],
  ...o,
})

const mounted = []
const mount = () => {
  const w = shallowMountWithPlugins(ManageDashboard, { global: { stubs } })
  mounted.push(w)
  return w
}
const crudProps = (w) => w.findComponent({ name: 'FlotoCrudContainer' }).props()
const icons = (w) => w.findAll('i').map((i) => i.attributes('data-name'))
const btnWithIcon = (w, name) =>
  w.findAll('button').find((b) => b.find(`i[data-name="${name}"]`).exists())
const labels = (w) => w.findAll('.tab-label').map((l) => l.text())

beforeEach(() => {
  vi.clearAllMocks()
  h.user = { id: 1, isSuperAdmin: false, superAdminRole: false }
  h.licensed = ['customDashboard']
  h.allowed = ['dashboard.create', 'dashboard.update', 'dashboard.delete']
  h.cxo = false
  h.prefs = []
  h.favs = []
  h.defaultId = undefined
  h.deferPlaceholder = false
  h.crud = { items: [], selectedItemIds: [] }
  h.categories = { categoryName: (id) => ({ 5: 'Ops cat' })[id], load: vi.fn() }
  h.prefMethods = {
    updatePreference: vi.fn().mockResolvedValue({}),
    updateModulePreference: vi.fn().mockResolvedValue({}),
    fetchPreferences: vi.fn().mockResolvedValue({}),
  }
  h.api = {
    getManagedDashboardApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
    copyManagedDashboardApi: vi.fn().mockResolvedValue({ id: 99 }),
    dashboardRemoveSearchApi: vi.fn().mockResolvedValue({ ok: 1 }),
    restoreDashboardsApi: vi.fn().mockResolvedValue({}),
    deleteDashboardForeverApi: vi.fn().mockResolvedValue({}),
    getDashboardHistoryApi: vi.fn(),
    getDashboardSchedulesApi: vi.fn(),
    createDashboardScheduleApi: vi.fn(),
    updateDashboardScheduleApi: vi.fn(),
    deleteDashboardScheduleApi: vi.fn(),
  }
  getUsersApi.mockResolvedValue({ items: [{ id: 7, name: 'Asha' }] })
  getTechnicianGroupsApi.mockResolvedValue({ items: [{ key: 3, text: 'NOC' }] })
})

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
})

describe('ManageDashboard list fetching and tabs', () => {
  it('lists live boards by default and refreshes the archive badge silently', async () => {
    const w = mount()
    const criteria = { quals: [{ paramName: 'name' }], type: 'FlatQualificationRest' }
    w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
    await crudProps(w).fetchFn(25, 50)
    const calls = h.api.getManagedDashboardApi.mock.calls
    expect(calls).toContainEqual([{ archived: false }, 25, 50, criteria])
    expect(calls).toContainEqual([{ archived: true }, undefined, 0, undefined, { notify: false }])
    expect(h.refreshList).toHaveBeenCalled()
  })

  it.each([
    ['mine', [10]],
    ['shared', [11]],
    ['all', [10, 11]],
  ])('%s tab keeps only the matching owner', async (key, ids) => {
    h.api.getManagedDashboardApi.mockResolvedValue({
      items: [row({ id: 10, createdById: 1 }), row({ id: 11, createdById: 2 })],
    })
    const w = mount()
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', key)
    const { items } = await crudProps(w).fetchFn(10, 0)
    expect(items.map((i) => i.id)).toEqual(ids)
  })

  it('changing tab refetches the list', async () => {
    const w = mount()
    w.findComponent({ name: 'MTab' }).vm.$emit('change')
    expect(h.refreshList).toHaveBeenCalled()
  })

  it('shows live and archived counts on their tabs once fetched', async () => {
    h.api.getManagedDashboardApi.mockImplementation((q) =>
      Promise.resolve({
        items: q.archived
          ? [row({ id: 20, archived: true }), row({ id: 21, archived: true })]
          : [row()],
      })
    )
    const w = mount()
    expect(labels(w)).toEqual(['all', 'created_by_me', 'shared_with_me', 'archive'])
    await crudProps(w).fetchFn(10, 0)
    await flushPromises()
    expect(labels(w)).toEqual(['all (1)', 'created_by_me', 'shared_with_me', 'archive (2)'])
  })

  it('falls back to a zero archive badge when the archive probe fails', async () => {
    h.api.getManagedDashboardApi.mockImplementation((q) =>
      q.archived ? Promise.reject(new Error('unsupported')) : Promise.resolve({ items: [] })
    )
    const w = mount()
    await crudProps(w).fetchFn(10, 0)
    await flushPromises()
    expect(labels(w).at(-1)).toBe('archive (0)')
  })

  it('propagates a list failure to the container', async () => {
    h.api.getManagedDashboardApi.mockRejectedValue(new Error('boom'))
    const w = mount()
    await expect(crudProps(w).fetchFn(10, 0)).rejects.toThrow('boom')
  })

  it('shows the empty state instead of the sortable list when nothing is returned', () => {
    const w = mount()
    expect(w.find('.no-data').exists()).toBe(true)
    expect(w.find('.sortable').exists()).toBe(false)
  })

  it('disables drag reordering while a search or tab filter is active', async () => {
    h.crud.items = [row()]
    const w = mount()
    expect(w.findComponent({ name: 'VirtualSortableList' }).props('disabled')).toBe(false)
    w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', {
      quals: [{ paramName: 'name' }],
      type: 'FlatQualificationRest',
    })
    await flushPromises()
    expect(w.findComponent({ name: 'VirtualSortableList' }).props('disabled')).toBe(true)
    expect(icons(w)).not.toContain('grip-vertical')
  })
})

describe('ManageDashboard create button gating', () => {
  it.each([
    [
      'licensed and allowed',
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      false,
      true,
    ],
    [
      'not licensed',
      [],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      false,
      false,
    ],
    ['no manage permission', ['customDashboard'], [], false, false],
    [
      'CXO technician',
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      true,
      false,
    ],
  ])('%s', (_, licensed, allowed, cxo, shown) => {
    h.licensed = licensed
    h.allowed = allowed
    h.cxo = cxo
    const w = mount()
    expect(w.findAllComponents({ name: 'CreateDashboardDrawer' }).length).toBe(shown ? 1 : 0)
  })

  it('refreshes the list after a board is created', () => {
    const w = mount()
    w.findComponent({ name: 'CreateDashboardDrawer' }).vm.$emit('refresh')
    expect(h.refresh).toHaveBeenCalled()
  })

  it('hands CXO-only technicians to the create drawer', async () => {
    const w = mount()
    await flushPromises()
    expect(getUsersApi).toHaveBeenCalledWith(
      'technician',
      { onlyCxoUser: true },
      {},
      undefined,
      undefined
    )
    expect(w.findComponent({ name: 'CreateDashboardDrawer' }).props('cxoUsers')).toEqual([
      { id: 7, name: 'Asha' },
    ])
  })

  it('tolerates user and group replies without items', async () => {
    getUsersApi.mockResolvedValue({})
    getTechnicianGroupsApi.mockResolvedValue({})
    const w = mount()
    await flushPromises()
    expect(w.findComponent({ name: 'CreateDashboardDrawer' }).props('cxoUsers')).toEqual([])
  })
})

describe('ManageDashboard row cells', () => {
  it('renders category, access names, status, relative time and default marker', async () => {
    h.defaultId = 10
    h.crud.items = [
      row({ categoryId: 5, userIds: [7], groupIds: [3, 99], updatedTime: 1234 }),
      row({ id: 11, dashboardAccessLevel: 'public' }),
      row({ id: 12 }),
    ]
    const w = mount()
    await flushPromises()
    const rows = w.findAll('.sortable > div')
    expect(rows[0].text()).toContain('Ops cat')
    expect(rows[0].findAll('.tag').map((t) => t.text())).toEqual(['Ops cat', 'Asha', '+1'])
    expect(rows[0].text()).toContain('ago:1234')
    expect(rows[0].find('i[data-name="house"]').exists()).toBe(true)
    expect(rows[1].text()).toContain('all_technicians')
    expect(rows[1].find('i[data-name="house"]').exists()).toBe(false)
    expect(rows[2].text().match(/—/g).length).toBe(3)
  })

  it('stars favourites and toggles them through the module preference', async () => {
    h.favs = [10]
    h.crud.items = [row(), row({ id: 11 })]
    const w = mount()
    const [fav, other] = w.findAll('.fav')
    expect(fav.find('i').attributes('data-type')).toBe('fas')
    expect(other.find('i').attributes('data-type')).toBe('fal')
    await fav.trigger('click')
    await other.trigger('click')
    expect(h.prefMethods.updateModulePreference.mock.calls.map((c) => c[0])).toEqual([
      { moduleName: 'dashboard', favouriteItems: [] },
      { moduleName: 'dashboard', favouriteItems: [10, 11] },
    ])
    await flushPromises()
    expect(h.prefMethods.fetchPreferences).toHaveBeenCalledTimes(2)
  })

  it('persists the enable toggle with existing preference fields kept', async () => {
    h.prefs = [{ dashboardId: 11, defaultLanding: true }]
    h.crud.items = [row(), row({ id: 11, enabled: false })]
    const w = mount()
    await w.findAll('.sw')[0].trigger('click')
    await flushPromises()
    expect(h.prefMethods.updatePreference).toHaveBeenCalledWith({
      dashboardPreferenceForUser: [
        { dashboardId: 10, objOrder: 1, disabled: true },
        { dashboardId: 11, objOrder: 2, disabled: true, defaultLanding: true },
      ],
    })
    expect(h.update).toHaveBeenCalledWith(expect.objectContaining({ id: 10, enabled: false }))
  })

  it('does not call the row update when persisting the preference fails', async () => {
    h.prefMethods.updatePreference.mockRejectedValue(new Error('x'))
    h.crud.items = [row()]
    const w = mount()
    const vm = w.vm
    await expect(
      vm.updateManageDashboardList({ ...row(), enabled: false }, h.crud.items, h.update)
    ).rejects.toThrow('x')
    expect(h.update).not.toHaveBeenCalled()
  })

  it.each([
    ['unlicensed', { licensed: [] }, 'all'],
    ['archive tab', {}, 'archive'],
  ])('disables the status switch when %s', (_, over, tab) => {
    if (over.licensed) h.licensed = over.licensed
    h.crud.items = [row()]
    const w = mount()
    if (tab === 'archive') w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', tab)
    return flushPromises().then(() => {
      expect(w.find('.sw').attributes('disabled')).toBeDefined()
    })
  })
})

describe('ManageDashboard row actions by permission', () => {
  const live = [
    // licensed, manage, canEdit, canDelete, superAdmin, expected icons, delete shown
    [true, true, true, true, false, ['calendar', 'copy', 'history', 'pencil'], true],
    [true, true, false, false, false, ['calendar', 'copy', 'history'], false],
    [true, true, false, true, true, ['calendar', 'copy', 'history', 'pencil'], true],
    [true, false, true, true, false, ['calendar', 'pencil'], true],
    [false, true, true, true, false, ['calendar', 'history'], false],
  ]
  const actionIcons = ['calendar', 'copy', 'history', 'pencil', 'archive-restore']
  const rowIcons = (w) => icons(w).filter((n) => actionIcons.includes(n))

  it.each(live)(
    'live tab licensed=%s manage=%s canEdit=%s canDelete=%s super=%s',
    (licensed, manage, canEdit, canDelete, superAdmin, expected, del) => {
      h.licensed = licensed ? ['customDashboard'] : []
      h.allowed = manage ? ['dashboard.create', 'dashboard.update', 'dashboard.delete'] : []
      h.user.isSuperAdmin = superAdmin
      h.crud.items = [row({ canEdit, canDelete })]
      const w = mount()
      expect(rowIcons(w)).toEqual(expected)
      expect(w.find('.delete-btn').exists()).toBe(del)
    }
  )

  it.each(live)(
    'placeholder icons match the real controls (%s %s %s %s %s)',
    (licensed, manage, canEdit, canDelete, superAdmin) => {
      h.licensed = licensed ? ['customDashboard'] : []
      h.allowed = manage ? ['dashboard.create', 'dashboard.update', 'dashboard.delete'] : []
      h.user.isSuperAdmin = superAdmin
      h.crud.items = [row({ canEdit, canDelete })]
      const real = mount()
      const realIcons = [
        ...rowIcons(real),
        ...(real.find('.delete-btn').exists() ? ['trash-alt'] : []),
      ]
      h.deferPlaceholder = true
      const placeholder = mount()
      expect(icons(placeholder).filter((n) => [...actionIcons, 'trash-alt'].includes(n))).toEqual(
        realIcons
      )
    }
  )

  it.each([
    [true, true, true, ['archive-restore'], true],
    [true, true, false, [], false],
    [true, false, true, ['archive-restore'], true],
    [false, true, true, [], false],
  ])(
    'archive tab licensed=%s manage=%s canDelete=%s',
    async (licensed, manage, canDelete, expected, del) => {
      h.licensed = licensed ? ['customDashboard'] : []
      h.allowed = manage ? ['dashboard.create', 'dashboard.update', 'dashboard.delete'] : []
      h.crud.items = [row({ canDelete, archived: true })]
      const run = async (placeholder) => {
        h.deferPlaceholder = placeholder
        const w = mount()
        w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'archive')
        await flushPromises()
        return w
      }
      const real = await run(false)
      expect(icons(real).filter((n) => n === 'archive-restore')).toEqual(expected)
      expect(real.find('.delete-btn').exists()).toBe(del)
      const ph = await run(true)
      expect(icons(ph).filter((n) => ['archive-restore', 'trash-alt'].includes(n))).toEqual([
        ...expected,
        ...(del ? ['trash-alt'] : []),
      ])
    }
  )

  it('duplicates a board then opens the copy in the editor', async () => {
    h.crud.items = [row()]
    const w = mount()
    await btnWithIcon(w, 'copy').trigger('click')
    await flushPromises()
    expect(h.api.copyManagedDashboardApi).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }))
    expect(h.router.push).toHaveBeenCalledWith({
      name: 'dashboard.edit',
      params: { id: 99 },
      query: { showManagedDashboard: true },
    })
  })

  it('does not navigate when duplicating fails', async () => {
    h.api.copyManagedDashboardApi.mockRejectedValue(new Error('x'))
    const w = mount()
    await expect(w.vm.copyManagedDashboard(row())).rejects.toThrow('x')
    expect(h.router.push).not.toHaveBeenCalled()
  })

  it('links the pencil to the managed editor of the board', () => {
    h.crud.items = [row({ id: 42 })]
    const w = mount()
    expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      name: 'dashboard.edit',
      params: { id: 42 },
      query: { showManagedDashboard: true },
    })
  })

  it('lets a super admin edit a locked board in the drawer', async () => {
    h.user.isSuperAdmin = true
    h.crud.items = [row({ canEdit: false })]
    const w = mount()
    expect(w.findAllComponents({ name: 'CreateDashboardDrawer' }).length).toBe(1)
    await btnWithIcon(w, 'pencil').trigger('click')
    const drawers = w.findAllComponents({ name: 'CreateDashboardDrawer' })
    expect(drawers.length).toBe(2)
    expect(drawers[1].props('defaultData')).toMatchObject({ id: 10 })
    expect(drawers[1].props('open')).toBe(true)
    drawers[1].vm.$emit('update:open', false)
    await flushPromises()
    expect(w.findAllComponents({ name: 'CreateDashboardDrawer' })[1].props('open')).toBe(false)
  })

  it('hides the locked-board edit from regular users', () => {
    h.crud.items = [row({ canEdit: false })]
    const w = mount()
    expect(icons(w)).not.toContain('pencil')
  })

  it('opens the history drawer for the chosen board', async () => {
    h.crud.items = [row({ name: 'Ops' })]
    const w = mount()
    await btnWithIcon(w, 'history').trigger('click')
    await flushPromises()
    const drawer = w.findComponent({ name: 'AdminAuditDrawer' })
    expect(drawer.props('resourceId')).toBe(10)
    expect(drawer.text()).toBe('history_title_with_name:Ops')
    expect(h.auditOpen).toHaveBeenCalled()
  })

  it('never mounts the history drawer without manage permission', () => {
    h.allowed = []
    const w = mount()
    w.vm.openHistory(row())
    expect(w.findComponent({ name: 'AdminAuditDrawer' }).exists()).toBe(false)
  })

  it('forwards history filters to the history API', async () => {
    const w = mount()
    await w.vm.fetchDashboardHistory({ q: 1 }, 5, 10)
    expect(h.api.getDashboardHistoryApi).toHaveBeenCalledWith({ q: 1 }, 5, 10)
  })
})

describe('ManageDashboard schedule drawer', () => {
  it('opens for a board, scopes every schedule call to it, and closes on hide', async () => {
    h.crud.items = [row({ id: 10, name: 'Ops' })]
    const w = mount()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
    await btnWithIcon(w, 'calendar').trigger('click')
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    expect(w.find('.drawer').text()).toContain('schedule: Ops')

    const sc = w.findComponent({ name: 'ScheduleContainer' }).props()
    await sc.fetchFn({ f: 1 }, 5, 0)
    await sc.createFn({ n: 1 })
    await sc.updateFn({ n: 2 })
    await sc.deleteFn({ id: 8 })
    expect(h.api.getDashboardSchedulesApi).toHaveBeenCalledWith({ f: 1 }, 10, 5, 0)
    expect(h.api.createDashboardScheduleApi).toHaveBeenCalledWith(10, { n: 1 })
    expect(h.api.updateDashboardScheduleApi).toHaveBeenCalledWith(10, { n: 2 })
    expect(h.api.deleteDashboardScheduleApi).toHaveBeenCalledWith(10, 8)

    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })
})

describe('ManageDashboard archive, restore and delete', () => {
  it('archives a board and moves it from the live count to the archive count', async () => {
    h.api.getManagedDashboardApi.mockResolvedValue({ items: [row(), row({ id: 11 })] })
    const w = mount()
    await crudProps(w).fetchFn(10, 0)
    await flushPromises()
    const res = await crudProps(w).deleteFn(row())
    expect(res).toEqual({ ok: 1 })
    expect(h.api.dashboardRemoveSearchApi).toHaveBeenCalledWith(10)
    await flushPromises()
    expect(labels(w)[0]).toBe('all (1)')
    expect(labels(w)[3]).toBe('archive (1)')
  })

  it('leaves counts alone when archiving fails', async () => {
    h.api.dashboardRemoveSearchApi.mockRejectedValue(new Error('denied'))
    const w = mount()
    await expect(crudProps(w).deleteFn(row())).rejects.toThrow('denied')
    expect(labels(w)[0]).toBe('all')
  })

  it('permanently deleting from the archive only lowers the archive count', async () => {
    h.api.getManagedDashboardApi.mockResolvedValue({ items: [row({ archived: true })] })
    const w = mount()
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'archive')
    await crudProps(w).fetchFn(10, 0)
    await crudProps(w).deleteFn(row({ archived: true }))
    await flushPromises()
    expect(labels(w)[3]).toBe('archive (0)')
    expect(labels(w)[0]).toBe('all')
  })

  it('restores a single archived board and refreshes the list', async () => {
    h.crud.items = [row({ archived: true })]
    const w = mount()
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'archive')
    await flushPromises()
    await btnWithIcon(w, 'archive-restore').trigger('click')
    await flushPromises()
    expect(h.api.restoreDashboardsApi).toHaveBeenCalledWith([10])
    expect(h.refresh).toHaveBeenCalled()
  })

  it('confirming a row delete removes it through the container', async () => {
    h.crud.items = [row()]
    const w = mount()
    await w.find('.delete-btn').trigger('click')
    expect(h.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 10 }))
  })

  it('does not refresh when restoring fails', async () => {
    h.api.restoreDashboardsApi.mockRejectedValue(new Error('x'))
    const w = mount()
    await expect(w.vm.restoreDashboards([1], h.toggleAll)).rejects.toThrow('x')
    expect(h.refresh).not.toHaveBeenCalled()
    expect(h.toggleAll).not.toHaveBeenCalled()
  })
})

describe('ManageDashboard bulk actions', () => {
  const bar = (w) => w.findAll('button').map((b) => b.text())

  it.each([
    [
      'nothing selected',
      [],
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
    ],
    ['unlicensed', [10], [], ['dashboard.create', 'dashboard.update', 'dashboard.delete']],
    ['no manage permission', [10], ['customDashboard'], []],
  ])('hides the bar when %s', (_, ids, licensed, allowed) => {
    h.licensed = licensed
    h.allowed = allowed
    h.crud = { items: [row()], selectedItemIds: ids }
    const w = mount()
    expect(w.text()).not.toContain('selected_count')
  })

  it('shows the selection count with disable, archive and clear', () => {
    h.crud = { items: [row()], selectedItemIds: [10] }
    const w = mount()
    expect(w.text()).toContain('selected_count:1')
    expect(bar(w)).toEqual(expect.arrayContaining(['disable_all', 'archive', 'clear']))
    expect(bar(w)).not.toContain('restore')
  })

  it('clear drops the selection', async () => {
    h.crud = { items: [row()], selectedItemIds: [10] }
    const w = mount()
    await w
      .findAll('button')
      .find((b) => b.text() === 'clear')
      .trigger('click')
    expect(h.toggleAll).toHaveBeenCalledWith(false, true)
  })

  it('disables the whole selection in one preference write, then refreshes', async () => {
    h.crud = {
      items: [row({ id: 10 }), row({ id: 11 }), row({ id: 12 })],
      selectedItemIds: [10, 12],
    }
    const w = mount()
    await w
      .findAll('button')
      .find((b) => b.text() === 'disable_all')
      .trigger('click')
    await flushPromises()
    expect(h.prefMethods.updatePreference).toHaveBeenCalledWith({
      dashboardPreferenceForUser: [
        { dashboardId: 10, objOrder: 1, disabled: true },
        { dashboardId: 11, objOrder: 2, disabled: false },
        { dashboardId: 12, objOrder: 3, disabled: true },
      ],
    })
    expect(h.toggleAll).toHaveBeenCalledWith(false, true)
    expect(h.refreshList).toHaveBeenCalled()
  })

  it('keeps the selection when disabling fails', async () => {
    h.prefMethods.updatePreference.mockRejectedValue(new Error('x'))
    const w = mount()
    await expect(w.vm.disableSelected([row()], [10], h.toggleAll, h.refreshList)).rejects.toThrow(
      'x'
    )
    expect(h.toggleAll).not.toHaveBeenCalled()
  })

  it('disables the bulk buttons when nothing selected can be disabled or archived', () => {
    h.crud = { items: [row({ enabled: false, canDelete: false })], selectedItemIds: [10] }
    const w = mount()
    const get = (txt) => w.findAll('button').find((b) => b.text() === txt)
    expect(get('disable_all').attributes('disabled')).toBeDefined()
    expect(get('archive').attributes('disabled')).toBeDefined()
  })

  it('archives only deletable selected boards after confirmation', async () => {
    h.crud = {
      items: [row({ id: 10 }), row({ id: 11, canDelete: false }), row({ id: 12 })],
      selectedItemIds: [10, 11],
    }
    const w = mount()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    await w
      .findAll('button')
      .find((b) => b.text() === 'archive')
      .trigger('click')
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(true)
    expect(w.find('.confirm').text()).toContain('confirm_archive_item')

    w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('confirm')
    await flushPromises()
    expect(h.api.dashboardRemoveSearchApi.mock.calls).toEqual([[10]])
    expect(h.toggleAll).toHaveBeenCalled()
    expect(h.refreshList).toHaveBeenCalled()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(false)
  })

  it('cancelling the archive confirmation calls nothing', async () => {
    h.crud = { items: [row()], selectedItemIds: [10] }
    const w = mount()
    await w
      .findAll('button')
      .find((b) => b.text() === 'archive')
      .trigger('click')
    w.findComponent({ name: 'FlotoConfirmModal' }).vm.$emit('cancel')
    await flushPromises()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    expect(h.api.dashboardRemoveSearchApi).not.toHaveBeenCalled()
  })

  it('closes the confirmation and keeps the selection when a bulk archive fails', async () => {
    h.api.dashboardRemoveSearchApi.mockRejectedValue(new Error('x'))
    h.crud = { items: [row()], selectedItemIds: [10] }
    const w = mount()
    await w
      .findAll('button')
      .find((b) => b.text() === 'archive')
      .trigger('click')
    await expect(w.vm.confirmBulkDelete()).rejects.toThrow('x')
    expect(h.toggleAll).not.toHaveBeenCalled()
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('open')).toBe(false)
    expect(w.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(false)
  })

  it('swaps to restore on the archive tab and restores the selection', async () => {
    h.crud = { items: [row({ archived: true })], selectedItemIds: [10] }
    const w = mount()
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'archive')
    await flushPromises()
    expect(bar(w)).not.toContain('disable_all')
    await w
      .findAll('button')
      .find((b) => b.text() === 'restore')
      .trigger('click')
    await flushPromises()
    expect(h.api.restoreDashboardsApi).toHaveBeenCalledWith([10])
    expect(h.toggleAll).toHaveBeenCalledWith(false, true)
    expect(h.refresh).toHaveBeenCalled()
  })
})

describe('ManageDashboard reordering', () => {
  it('shows the new order at once and saves it as preference order', async () => {
    h.prefs = [{ dashboardId: 11, defaultLanding: true }]
    h.crud.items = [row({ id: 10 }), row({ id: 11, enabled: false })]
    const w = mount()
    const reordered = [h.crud.items[1], h.crud.items[0]]
    w.findComponent({ name: 'VirtualSortableList' }).vm.$emit('update:modelValue', reordered)
    await flushPromises()
    expect(h.replaceAll).toHaveBeenCalledWith(reordered)
    expect(h.prefMethods.updatePreference).toHaveBeenCalledWith({
      dashboardPreferenceForUser: [
        { dashboardId: 11, objOrder: 1, disabled: true, defaultLanding: true },
        { dashboardId: 10, objOrder: 2, disabled: false },
      ],
    })
    expect(h.refresh).toHaveBeenCalled()
  })
})
