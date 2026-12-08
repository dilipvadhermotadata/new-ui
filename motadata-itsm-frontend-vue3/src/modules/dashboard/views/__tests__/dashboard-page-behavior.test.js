import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref, reactive } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

const h = vi.hoisted(() => ({
  api: {},
  route: { params: {}, query: {} },
  router: { push: vi.fn(), replace: vi.fn() },
  groups: { addTiles: vi.fn(), createGroup: vi.fn() },
  defaultId: { value: null },
  setBoardOverride: vi.fn(),
  modules: { value: ['dashboard.create', 'dashboard.update', 'dashboard.delete'] },
  licensed: { value: ['customDashboard'] },
  fetchPreferences: vi.fn(),
  prefix: 'dashboard',
}))

vi.mock('vue-router', async (importOriginal) => ({
  ...(await importOriginal()),
  useRouter: () => h.router,
  useRoute: () => h.route,
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${p.name}` : k),
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (m, r, a) => ({ name: r ? `${m}.${r}` : m, ...(a || {}) }),
    getCurrentModule: () => ({ getRoutePrefix: () => h.prefix }),
  }),
}))
vi.mock('@/utils/auth', () => ({ isCxoTechnician: () => false }))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gen') }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: h.licensed,
    trialExpiresAt: { value: null },
    isTrial: { value: false },
    isLicenseExpiring: { value: false },
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: {} } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { selfServiceSetting: { value: false } } },
    myAllowedModules: h.modules,
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({ fetchPreferences: h.fetchPreferences }),
}))
vi.mock('@/state/auth/api', () => ({
  getUserProfileApi: vi.fn().mockResolvedValue({}),
  updateUserProfileApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/organization/announcement-api', () => ({
  getTenentAnnouncementNotificationApi: vi.fn().mockResolvedValue([]),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => h.api,
}))
vi.mock('@/modules/dashboard/composables/useDashboardGroups', () => ({
  useDashboardGroups: () => h.groups,
  sectionsPayload: vi.fn((id, layout) => ({ dashlets: layout, sections: ['sec'] })),
  cancelScheduledGroupsSave: vi.fn(),
}))
vi.mock('@/modules/dashboard/composables/useDashboardLayoutSettings', () => ({
  useDashboardLayoutSettings: () => ({ setBoardOverride: h.setBoardOverride }),
}))
vi.mock('@/modules/dashboard/composables/useDefaultDashboard', () => ({
  useDefaultDashboard: () => ({ defaultDashboardId: h.defaultId }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (v) => `enc_${v}` }))
vi.mock('@/data/attachment', () => ({ attachmentFileGenerationApi: vi.fn() }))

import { cancelScheduledGroupsSave } from '@/modules/dashboard/composables/useDashboardGroups'
import { attachmentFileGenerationApi } from '@/data/attachment'
import Dashboard from '../dashboard.vue'

const board = (over = {}) => ({ id: 2, name: 'B', dashlets: [], canEdit: true, ...over })

const resetApi = () => {
  h.api = {
    getDashboardApi: vi.fn((id) => Promise.resolve(board({ id }))),
    getDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    getManagedDashboardListApi: vi.fn().mockResolvedValue([{ id: 1 }, { id: 2 }]),
    updateDashboardDashlets: vi.fn((id, dashlets) => Promise.resolve({ dashlets })),
    updateDashboardPreferenceApi: vi.fn().mockResolvedValue({}),
    exportDashboardApi: vi.fn().mockResolvedValue({}),
  }
}

let wrapper
const mount = async () => {
  wrapper = shallowMountWithPlugins(Dashboard, {
    global: {
      stubs: {
        ScrollableExport: { template: '<div><slot :convert-to-image="() => {}" /></div>' },
        DashboardView: { template: '<div />', props: ['dashboard', 'disabled', 'title'] },
        FlotoNoData: { template: '<div class="no-data"><slot name="message" /></div>' },
        FlotoLoadError: { template: '<div class="load-error" />' },
      },
    },
  })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  vi.clearAllMocks()
  resetApi()
  h.route = reactive({ params: {}, query: {} })
  h.router = { push: vi.fn().mockResolvedValue(), replace: vi.fn() }
  h.defaultId = ref(null)
  h.modules = ref(['dashboard.create', 'dashboard.update', 'dashboard.delete'])
  h.licensed = ref(['customDashboard'])
  h.prefix = 'dashboard'
})
afterEach(() => wrapper?.unmount())

describe('which dashboard loads', () => {
  it.each([
    ['route id wins over everything', { route: 5, def: 1 }, [{ id: 1 }, { id: 2 }], 5],
    ['default dashboard when it is in the list', { def: 2 }, [{ id: 1 }, { id: 2 }], 2],
    ['first available when default is not in the list', { def: 99 }, [{ id: 7 }, { id: 8 }], 7],
    ['first available when there is no default', {}, [{ id: 7 }, { id: 8 }], 7],
    ['disabled boards are skipped', {}, [{ id: 7, disabled: true }, { id: 8 }], 8],
  ])('%s', async (_n, { route, def }, list, expected) => {
    if (route) h.route.params.previouslySelectedDashboard = route
    h.defaultId.value = def ?? null
    h.api.getManagedDashboardListApi.mockResolvedValue(list)
    await mount()
    expect(h.api.getDashboardApi).toHaveBeenCalledWith(expected)
    expect(wrapper.vm.currentSelectedDashboard).toBe(expected)
  })

  it.each([
    ['list is empty', []],
    ['every board is disabled', [{ id: 1, disabled: true }]],
  ])('shows the empty state and loads nothing when %s', async (_n, list) => {
    h.api.getManagedDashboardListApi.mockResolvedValue(list)
    await mount()
    expect(h.api.getDashboardApi).not.toHaveBeenCalled()
    expect(wrapper.find('.no-data').exists()).toBe(true)
    expect(wrapper.vm.loading).toBe(false)
  })

  it('stops loading without an error banner when the list call fails', async () => {
    h.api.getManagedDashboardListApi.mockRejectedValue(new Error('x'))
    await mount()
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.find('.load-error').exists()).toBe(false)
  })

  it('shows the reload error when the board call fails', async () => {
    h.api.getDashboardApi.mockRejectedValue(new Error('x'))
    await mount()
    expect(wrapper.find('.load-error').exists()).toBe(true)
  })

  it('does nothing for an empty id', async () => {
    await mount()
    h.api.getDashboardApi.mockClear()
    wrapper.vm.getDashboard(null)
    expect(h.api.getDashboardApi).not.toHaveBeenCalled()
  })

  it('follows a route param change', async () => {
    await mount()
    h.route.params.previouslySelectedDashboard = 9
    await flushPromises()
    expect(wrapper.vm.currentSelectedDashboard).toBe(9)
  })
})

describe('loaded dashboard preferences', () => {
  it.each([
    [
      'custom range keeps dates',
      { timeType: 'custom', startDate: 1, endDate: 2 },
      { startDate: 1, endDate: 2 },
    ],
    [
      'non-custom drops dates',
      { timeType: 'week', startDate: 1, endDate: 2 },
      { timeType: 'week' },
    ],
  ])('%s', async (_n, pref, expected) => {
    h.api.getDashboardPreferenceApi.mockResolvedValue(pref)
    await mount()
    expect(wrapper.vm.dashboard).toMatchObject(expected)
    if (pref.timeType !== 'custom') expect(wrapper.vm.dashboard.startDate).toBeUndefined()
  })

  it('hands the layout settings to the board override', async () => {
    h.api.getDashboardPreferenceApi.mockResolvedValue({ layoutSettings: { a: 1 } })
    await mount()
    expect(h.setBoardOverride).toHaveBeenCalledWith(1, { a: 1 })
  })

  it.each([
    [
      'cannot edit',
      { canEdit: false },
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      'dashboard',
      true,
    ],
    ['has no write permission but can edit', { canEdit: true }, [], 'dashboard', false],
    [
      'is on another module',
      { canEdit: false },
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      'asset',
      false,
    ],
    [
      'can edit and manage',
      { canEdit: true },
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      'dashboard',
      false,
    ],
  ])('redirect to landing when user %s', async (_n, b, mods, prefix, redirects) => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1, ...b }))
    h.modules.value = mods
    h.prefix = prefix
    await mount()
    expect(h.router.push).toHaveBeenCalledTimes(redirects ? 1 : 0)
  })

  it('opens the widget library for a freshly created empty board only', async () => {
    h.api.getManagedDashboardListApi.mockResolvedValue([{ id: 2 }])
    await mount()
    wrapper.vm.handleCreated({ id: 2 })
    await flushPromises()
    expect(wrapper.vm.showAddWidget).toBe(true)
    expect(wrapper.vm.addWidgetsOnLoadId).toBeNull()
  })

  it('does not open the library when the created board already has tiles', async () => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 2, dashlets: [{ id: 1, type: 'kpi' }] }))
    h.api.getManagedDashboardListApi.mockResolvedValue([{ id: 2 }])
    await mount()
    wrapper.vm.handleCreated({ id: 2 })
    await flushPromises()
    expect(wrapper.vm.showAddWidget).toBe(false)
  })

  const setup = (o) => encodeURIComponent(btoa(JSON.stringify(o)))
  it.each([
    ['customize flag', setup({ defaultData: { customize: true } }), true],
    ['no customize flag', setup({ defaultData: {} }), false],
    ['garbage payload', '%%%', false],
  ])('_setup query: %s', async (_n, q, replaces) => {
    h.route.query._setup = q
    await mount()
    expect(h.router.replace).toHaveBeenCalledTimes(replaces ? 1 : 0)
    if (replaces) {
      expect(h.router.replace.mock.calls[0][0]).toMatchObject({
        name: 'dashboard.edit',
        params: { id: 1 },
      })
    }
  })
})

describe('refresh flows', () => {
  it('clone/refresh with an id selects that board', async () => {
    await mount()
    h.api.getDashboardApi.mockClear()
    wrapper.vm.handleActionRefresh(2)
    await flushPromises()
    expect(h.api.getDashboardApi).toHaveBeenCalledWith(2)
  })

  it('archive lands on the default board', async () => {
    h.defaultId.value = 2
    await mount()
    h.api.getDashboardApi.mockClear()
    wrapper.vm.handleArchived()
    await flushPromises()
    expect(h.api.getDashboardApi).toHaveBeenCalledWith(2)
  })

  it('creating a board remembers its id for the widget library', async () => {
    await mount()
    wrapper.vm.handleCreated({ id: 2 })
    expect(wrapper.vm.addWidgetsOnLoadId).toBe(2)
  })
})

describe('layout saves', () => {
  const layout = [{ i: 'a', y: 0 }]

  it('refuses to save when the user cannot edit the layout', async () => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1, canEdit: false }))
    await mount()
    wrapper.vm.handleLayoutUpdated(layout)
    expect(h.api.updateDashboardDashlets).not.toHaveBeenCalled()
  })

  it('refuses to save when the layout is locked', async () => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1, layoutLock: true }))
    await mount()
    wrapper.vm.handleLayoutUpdated(layout)
    expect(h.api.updateDashboardDashlets).not.toHaveBeenCalled()
  })

  it.each([
    ['full save sends sections and cancels the queued group save', {}, ['sec'], true],
    ['tilesOnly leaves sections and the queue alone', { tilesOnly: true }, undefined, false],
  ])('%s', async (_n, opts, sections, cancels) => {
    await mount()
    await wrapper.vm.handleLayoutUpdated(layout, opts)
    expect(h.api.updateDashboardDashlets).toHaveBeenCalledWith(1, layout, 1, sections)
    expect(vi.mocked(cancelScheduledGroupsSave)).toHaveBeenCalledTimes(cancels ? 1 : 0)
    expect(wrapper.vm.dashboard.dashlets).toEqual(layout)
  })

  it('reloads the board from the server when the save is refused', async () => {
    await mount()
    h.api.updateDashboardDashlets.mockRejectedValue(new Error('locked'))
    h.api.getDashboardApi.mockClear()
    await wrapper.vm.handleLayoutUpdated(layout)
    expect(h.api.getDashboardApi).toHaveBeenCalledWith(1)
  })
})

describe('add / edit widgets', () => {
  const existing = [{ id: 10, type: 'widget', y: 4, i: 'x' }]
  beforeEach(() => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1, dashlets: existing }))
  })

  it('places each added item on a new row below the last, with kpi sizing', async () => {
    await mount()
    await wrapper.vm.handleAddDashlets({
      items: [
        { id: 1, type: 'kpi' },
        { id: 2, type: 'free_text', variant: 'header', content: 'c', name: 'n' },
        { id: 3, type: 'shortcut', shortCutType: 'ticket' },
        { id: 4 },
      ],
    })
    const [, sent] = h.api.updateDashboardDashlets.mock.calls[0]
    expect(sent.slice(1)).toEqual([
      { id: 1, i: 'gen', type: 'kpi', x: 0, y: 5, w: 1, h: 1 },
      {
        id: 2,
        i: 'gen',
        type: 'free_text',
        x: 0,
        y: 6,
        w: 1,
        h: 1,
        content: 'c',
        variant: 'header',
        name: 'n',
      },
      { id: 3, i: 'gen', type: 'shortcut', x: 0, y: 7, w: 3, h: 3, shortCutType: 'ticket' },
      { id: 4, i: 'gen', type: undefined, x: 0, y: 8, w: 3, h: 3 },
    ])
  })

  it('starts at row 0 on an empty board and ignores an empty selection', async () => {
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1 }))
    await mount()
    expect(wrapper.vm.handleAddDashlets({ items: [] })).toBeUndefined()
    await wrapper.vm.handleAddDashlets({ items: [{ id: 1, type: 'widget' }] })
    expect(h.api.updateDashboardDashlets.mock.calls[0][1][0]).toMatchObject({ y: 0 })
  })

  it('adds into a group when the drawer was opened from one', async () => {
    await mount()
    wrapper.vm.openAddWidget('g1')
    await wrapper.vm.handleAddDashlets({ items: [{ id: 1, type: 'widget' }] })
    expect(h.groups.addTiles).toHaveBeenCalledWith('g1', ['gen'])
    expect(h.api.updateDashboardDashlets.mock.calls[0][3]).toEqual(['sec'])
  })

  it('keeps tiles-only saves for the ungrouped add', async () => {
    await mount()
    wrapper.vm.openAddWidget()
    await wrapper.vm.handleAddDashlets({ items: [{ id: 1, type: 'widget' }] })
    expect(h.groups.addTiles).not.toHaveBeenCalled()
    expect(h.api.updateDashboardDashlets.mock.calls[0][3]).toBeUndefined()
  })

  it.each([
    ['not requested', { type: 'widget', item: { id: 1 }, addToDashboard: false }, false],
    ['no item id', { type: 'widget', item: {}, addToDashboard: true }, false],
    ['requested', { type: 'widget', item: { id: 1 }, addToDashboard: true }, true],
  ])('created widget add-to-dashboard: %s', async (_n, payload, saves) => {
    await mount()
    wrapper.vm.handleWidgetCreated(payload)
    await flushPromises()
    expect(h.api.updateDashboardDashlets).toHaveBeenCalledTimes(saves ? 1 : 0)
  })

  it('saved free_text updates the matching tile in place', async () => {
    h.api.getDashboardApi.mockResolvedValue(
      board({
        id: 1,
        dashlets: [
          { id: 5, type: 'free_text', content: 'old' },
          { id: 6, type: 'free_text', content: 'keep' },
        ],
      })
    )
    await mount()
    await wrapper.vm.handleWidgetSaved({
      type: 'free_text',
      item: { id: 5, content: 'new', variant: 'v', name: 'N' },
    })
    const sent = h.api.updateDashboardDashlets.mock.calls[0][1]
    expect(sent[0]).toMatchObject({ content: 'new', variant: 'v', name: 'N' })
    expect(sent[1].content).toBe('keep')
  })

  it('saved non-text widget re-reads the board', async () => {
    await mount()
    h.api.getDashboardApi.mockClear()
    wrapper.vm.handleWidgetSaved({ type: 'widget', item: { id: 1 } })
    expect(h.api.getDashboardApi).toHaveBeenCalledWith(1)
    expect(h.api.updateDashboardDashlets).not.toHaveBeenCalled()
  })

  it('lists already placed tiles so the library can grey them out', async () => {
    await mount()
    expect(wrapper.vm.placedKeys).toEqual(['widget:10'])
  })

  it.each([
    ['group tab creates an empty group', { tab: 'group' }, 'group'],
    ['other tab opens the create form', { tab: 'kpi', visulizationType: 'bar' }, 'form'],
  ])('%s', async (_n, sel, kind) => {
    await mount()
    wrapper.vm.openAddWidget()
    wrapper.vm.handleWidgetTypeSelected(sel)
    if (kind === 'group') {
      expect(h.groups.createGroup).toHaveBeenCalled()
      expect(wrapper.vm.showCreateWidget).toBe(false)
    } else {
      expect(wrapper.vm.showAddWidget).toBe(false)
      expect(wrapper.vm.showCreateWidget).toBe(true)
      expect(wrapper.vm.createType).toBe('kpi')
      expect(wrapper.vm.createVisualization).toBe('bar')
    }
  })

  it('editing a dashlet opens the form on it with its own type', async () => {
    await mount()
    const item = { id: 3, type: 'shortcut' }
    wrapper.vm.handleEditDashlet(item)
    expect(wrapper.vm.editItem).toEqual(item)
    expect(wrapper.vm.createType).toBe('shortcut')
    expect(wrapper.vm.showCreateWidget).toBe(true)
  })

  it('duplicating opens a create form pre-filled as a copy', async () => {
    await mount()
    wrapper.vm.handleDuplicateDashlet({ id: 3, type: 'widget', name: 'Src', canEdit: false })
    expect(wrapper.vm.editItem).toMatchObject({
      id: undefined,
      canEdit: true,
      canDelete: true,
      name: 'copy_of_name:Src',
    })
  })
})

describe('filters, export and security prompt', () => {
  it.each([
    ['carries the board objOrder', [{ id: 1, objOrder: 3 }], { t: 1, objOrder: 3 }],
    ['omits objOrder when absent', [{ id: 1 }], { t: 1 }],
  ])('filter change %s', async (_n, list, payload) => {
    h.api.getManagedDashboardListApi.mockResolvedValue(list)
    await mount()
    wrapper.vm.handleFiltersChanged({ t: 1 })
    await flushPromises()
    expect(h.api.updateDashboardPreferenceApi).toHaveBeenCalledWith(1, payload)
    expect(h.fetchPreferences).toHaveBeenCalled()
  })

  it.each([
    ['enabled with its own password', { enabled: true, protectedPassword: 'p' }, 'enc_p'],
    ['enabled using the tenant password', { enabled: true }, 'enc_'],
    ['disabled sends none', { enabled: false, protectedPassword: 'p' }, ''],
  ])('export password: %s', async (_n, data, password) => {
    await mount()
    await wrapper.vm.handleExportDashboard(data, { startDate: 1, endDate: 2 })
    expect(h.api.exportDashboardApi).toHaveBeenCalledWith(1, {
      emailSubject: expect.any(String),
      emailDescription: expect.any(String),
      ...data,
      startDate: 1,
      endDate: 2,
      protectedPassword: password,
    })
  })

  it('pdf download targets the board with the encoded password', async () => {
    await mount()
    wrapper.vm.handleDownloadPdf(
      { enabled: true, protectedPassword: 'p' },
      { startDate: 1, endDate: 2 }
    )
    expect(attachmentFileGenerationApi).toHaveBeenCalledWith(
      `/analytics/download/dashboard/print/1?startDate=1&endDate=2&attachmentPassword=${btoa('enc_p')}`,
      'B.pdf'
    )
  })
})

describe('permissions', () => {
  it.each([
    [
      'manager',
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      {},
      true,
    ],
    ['not licensed', [], ['dashboard.create', 'dashboard.update', 'dashboard.delete'], {}, false],
    ['no write permission on an editable board', ['customDashboard'], [], {}, true],
    [
      'board not editable',
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      { canEdit: false },
      false,
    ],
    [
      'layout locked',
      ['customDashboard'],
      ['dashboard.create', 'dashboard.update', 'dashboard.delete'],
      { layoutLock: true },
      false,
    ],
  ])('canEditLayout for %s', async (_n, lic, mods, b, expected) => {
    h.licensed.value = lic
    h.modules.value = mods
    h.api.getDashboardApi.mockResolvedValue(board({ id: 1, ...b }))
    await mount()
    expect(wrapper.vm.canEditLayout).toBe(expected)
  })
})
