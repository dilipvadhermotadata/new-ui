import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

const state = vi.hoisted(() => ({
  i18nHasKey: true,
}))

const allowed = ref(['dashboard.create', 'dashboard.update', 'dashboard.delete'])
const defaultId = ref(null)
const fullscreen = ref(false)
const togglePresent = vi.fn()
const setDefaultDashboard = vi.fn().mockResolvedValue({})
const api = {
  getDashboardHistoryApi: vi.fn().mockResolvedValue('hist'),
  getDashboardSchedulesApi: vi.fn().mockResolvedValue('sched'),
  createDashboardScheduleApi: vi.fn().mockResolvedValue({}),
  updateDashboardScheduleApi: vi.fn().mockResolvedValue({}),
  deleteDashboardScheduleApi: vi.fn().mockResolvedValue({}),
  dashboardRemoveSearchApi: vi.fn().mockResolvedValue({}),
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    te: () => state.i18nHasKey,
  }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: allowed }),
}))
vi.mock('../../composables/useDashboardApi', () => ({ useDashboardApi: () => api }))
vi.mock('../../composables/useDefaultDashboard', () => ({
  useDefaultDashboard: () => ({ defaultDashboardId: defaultId, setDefaultDashboard }),
}))
vi.mock('../../composables/useTileFullscreen', () => ({
  useTileFullscreen: () => ({ isFullscreen: fullscreen, toggle: togglePresent }),
}))

import ActionMenu from '../action-menu.vue'

const stubs = {
  FlotoActionMenuWrapper: {
    name: 'FlotoActionMenuWrapper',
    template: '<div><slot /></div>',
    methods: { updateMenuItems: vi.fn() },
  },
  MDropdown: {
    name: 'MDropdown',
    template: '<div><slot name="menu" /></div>',
    emits: ['show', 'openChange'],
  },
  MMenu: { template: '<div><slot /></div>' },
  MMenuItem: {
    name: 'MMenuItem',
    template: '<div :id="$attrs.id" @click="$emit(\'click\')"><slot /></div>',
    emits: ['click'],
  },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    template: '<div><slot /></div>',
    emits: ['confirm'],
  },
  FlotoDrawer: {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    template: '<div><slot /></div>',
  },
  ScheduleContainer: {
    name: 'ScheduleContainer',
    props: ['moduleName', 'fetchFn', 'createFn', 'updateFn', 'deleteFn', 'report'],
    template: '<i />',
  },
  AdminAuditDrawer: {
    name: 'AdminAuditDrawer',
    props: ['moduleName', 'resourceId', 'fetchFn', 'hiddenColumns'],
    template: '<i />',
    methods: { open: vi.fn() },
  },
  DashboardLayoutDrawer: {
    name: 'DashboardLayoutDrawer',
    props: ['open', 'dashboardId'],
    template: '<i />',
  },
  CreateDashboardDrawer: {
    name: 'CreateDashboardDrawer',
    props: ['open', 'mode', 'defaultData', 'cxoUsers'],
    emits: ['saved'],
    template: '<i />',
  },
}

let wrapper
const mount = (dashboard = { id: 1, name: 'Sales', canEdit: true, canDelete: true }) => {
  wrapper = shallowMountWithPlugins(ActionMenu, { props: { dashboard }, global: { stubs } })
  return wrapper
}
const ids = () =>
  wrapper
    .findAll('[id$="-dashboard"], #version-history, #layout-settings')
    .map((n) => n.attributes('id'))

describe('dashboard ActionMenu behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    allowed.value = ['dashboard.create', 'dashboard.update', 'dashboard.delete']
    defaultId.value = null
    fullscreen.value = false
    state.i18nHasKey = true
  })
  afterEach(() => wrapper?.unmount())

  describe('menu items by permission and board variant', () => {
    it.each([
      [
        'manager on editable, non-default board',
        ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
        { id: 1, canEdit: true, canDelete: true },
        null,
        [
          'edit-dashboard',
          'clone-dashboard',
          'present-dashboard',
          'schedule-dashboard',
          'version-history',
          'default-dashboard',
          'layout-settings',
          'archive-dashboard',
        ],
      ],
      [
        'manager without edit right',
        ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
        { id: 1, canEdit: false, canDelete: true },
        null,
        [
          'clone-dashboard',
          'present-dashboard',
          'schedule-dashboard',
          'version-history',
          'default-dashboard',
          'layout-settings',
          'archive-dashboard',
        ],
      ],
      [
        'viewer without manage permission',
        [],
        { id: 1, canEdit: false, canDelete: false },
        null,
        ['present-dashboard', 'default-dashboard', 'layout-settings'],
      ],
      [
        'default board (via preference id) cannot be archived or re-defaulted',
        ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
        { id: 1, canEdit: true, canDelete: true },
        1,
        [
          'edit-dashboard',
          'clone-dashboard',
          'present-dashboard',
          'schedule-dashboard',
          'version-history',
          'layout-settings',
        ],
      ],
      [
        'default board flagged by the board itself',
        ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
        { id: 2, canEdit: true, defaultLanding: true },
        null,
        [
          'edit-dashboard',
          'clone-dashboard',
          'present-dashboard',
          'schedule-dashboard',
          'version-history',
          'layout-settings',
        ],
      ],
      [
        'predefined board (canDelete false) cannot be archived',
        ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
        { id: 3, canEdit: true, canDelete: false },
        null,
        [
          'edit-dashboard',
          'clone-dashboard',
          'present-dashboard',
          'schedule-dashboard',
          'version-history',
          'default-dashboard',
          'layout-settings',
        ],
      ],
    ])('%s', (_n, perms, dashboard, defId, expected) => {
      allowed.value = perms
      defaultId.value = defId
      mount(dashboard)
      expect(ids()).toEqual(expected)
    })

    it('treats a not-yet-loaded permission list as no manage rights', () => {
      allowed.value = undefined
      mount()
      expect(ids()).not.toContain('clone-dashboard')
    })
  })

  describe('present mode label', () => {
    it.each([
      [false, true, 'present_mode'],
      [true, true, 'exit_present_mode'],
      [false, false, 'full_screen'],
      [true, false, 'full_screen'],
    ])('fullscreen=%s, key known=%s -> %s', (fs, known, label) => {
      fullscreen.value = fs
      state.i18nHasKey = known
      mount()
      expect(wrapper.find('#present-dashboard').text()).toBe(label)
    })

    it('toggles present mode and closes the dropdown', async () => {
      mount()
      wrapper.vm.dropdownOpen = true
      await wrapper.find('#present-dashboard').trigger('click')
      expect(togglePresent).toHaveBeenCalled()
      expect(wrapper.vm.dropdownOpen).toBe(false)
    })
  })

  describe('menu actions', () => {
    it.each([
      ['edit-dashboard', 'edit'],
      ['clone-dashboard', 'clone'],
    ])('%s opens the form drawer in %s mode', async (id, mode) => {
      mount()
      await wrapper.find(`#${id}`).trigger('click')
      const drawer = wrapper.findComponent({ name: 'CreateDashboardDrawer' })
      expect(drawer.props('mode')).toBe(mode)
      expect(drawer.props('open')).toBe(true)
    })

    it('schedule opens the schedule drawer wired to this board', async () => {
      mount()
      expect(wrapper.findComponent({ name: 'ScheduleContainer' }).exists()).toBe(false)
      await wrapper.find('#schedule-dashboard').trigger('click')
      const sc = wrapper.findComponent({ name: 'ScheduleContainer' })
      expect(sc.exists()).toBe(true)
      await sc.props('fetchFn')({ q: 1 }, 10, 0)
      expect(api.getDashboardSchedulesApi).toHaveBeenCalledWith({ q: 1 }, 1, 10, 0)
      sc.props('createFn')({ a: 1 })
      expect(api.createDashboardScheduleApi).toHaveBeenCalledWith(1, { a: 1 })
      sc.props('updateFn')({ a: 2 })
      expect(api.updateDashboardScheduleApi).toHaveBeenCalledWith(1, { a: 2 })
      sc.props('deleteFn')({ id: 7 })
      expect(api.deleteDashboardScheduleApi).toHaveBeenCalledWith(1, 7)
    })

    it('closing the schedule drawer unmounts the container', async () => {
      mount()
      await wrapper.find('#schedule-dashboard').trigger('click')
      wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      await flushPromises()
      expect(wrapper.findComponent({ name: 'ScheduleContainer' }).exists()).toBe(false)
    })

    it('version history opens the audit drawer and fetches via the history api', async () => {
      mount()
      const audit = wrapper.findComponent({ name: 'AdminAuditDrawer' })
      const open = vi.spyOn(audit.vm, 'open')
      await wrapper.find('#version-history').trigger('click')
      expect(open).toHaveBeenCalled()
      await audit.props('fetchFn')({ f: 1 }, 5, 0)
      expect(api.getDashboardHistoryApi).toHaveBeenCalledWith({ f: 1 }, 5, 0)
      expect(audit.props('resourceId')).toBe(1)
    })

    it('layout settings opens the layout drawer for this board', async () => {
      mount()
      await wrapper.find('#layout-settings').trigger('click')
      const d = wrapper.findComponent({ name: 'DashboardLayoutDrawer' })
      expect(d.props('open')).toBe(true)
      expect(d.props('dashboardId')).toBe(1)
    })

    it('set as default sends this board id', async () => {
      mount()
      await wrapper.find('#default-dashboard').trigger('click')
      expect(setDefaultDashboard).toHaveBeenCalledWith(1)
    })

    it('confirming archive removes the board then emits archive', async () => {
      mount()
      wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(api.dashboardRemoveSearchApi).toHaveBeenCalledWith(1)
      expect(wrapper.emitted('archive')).toHaveLength(1)
    })
  })

  describe('dropdown plumbing and saved event', () => {
    it('show asks the wrapper to refresh its keyboard items', async () => {
      mount()
      const w = wrapper.findComponent({ name: 'FlotoActionMenuWrapper' })
      const spy = vi.spyOn(w.vm, 'updateMenuItems')
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('show')
      expect(spy).toHaveBeenCalled()
    })

    it('openChange drives the open flag', async () => {
      mount()
      const dd = wrapper.findComponent({ name: 'MDropdown' })
      dd.vm.$emit('openChange', true)
      await flushPromises()
      expect(wrapper.vm.dropdownOpen).toBe(true)
    })

    it.each([
      [{ id: 42 }, 42],
      [undefined, undefined],
    ])('saved(%o) emits refresh with %s', (payload, expected) => {
      mount()
      wrapper.findComponent({ name: 'CreateDashboardDrawer' }).vm.$emit('saved', payload)
      expect(wrapper.emitted('refresh')[0]).toEqual([expected])
    })

    it('mounts with no dashboard prop without throwing', () => {
      wrapper = shallowMountWithPlugins(ActionMenu, { global: { stubs } })
      expect(wrapper.find('#edit-dashboard').exists()).toBe(false)
    })
  })
})
