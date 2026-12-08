import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o?.count ? `${k}:${o.count}` : k), tc: (k) => k }),
}))

const ctl = vi.hoisted(() => ({
  panels: null,
  activeTabId: null,
  minimized: null,
  maximized: null,
  width: null,
  route: null,
  guard: null,
  currentRoute: null,
  listNames: ['ticket'],
  resolve: () => undefined,
  listRoute: undefined,
  shortcuts: null,
  fns: {},
}))

vi.mock('@/composables/keyboard/shortcuts.js', () => ({
  useScopedShortcuts: (_scope, handlers) => {
    ctl.shortcuts = handlers
  },
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: (...a) => ctl.fns.info(...a) }),
}))
vi.mock('vue-router', async () => {
  const { reactive, ref } = await import('vue')
  ctl.route = reactive({ name: 'ticket', path: '/t/request', params: {}, query: {} })
  ctl.currentRoute = ref({ name: 'ticket', params: {}, query: {}, matched: [] })
  return {
    useRoute: () => ctl.route,
    useRouter: () => ({
      beforeEach: (g) => {
        ctl.guard = g
        return ctl.fns.removeGuard
      },
      replace: (...a) => ctl.fns.replace(...a),
      currentRoute: ctl.currentRoute,
    }),
  }
})
vi.mock('@/composables/useOpenPanels', async () => {
  const { ref } = await import('vue')
  ctl.panels = ref([])
  ctl.activeTabId = ref(null)
  return {
    panelPortalForRoute: () => 'technician',
    setActivePanelPortal: () => {},
    MAX_OPEN_PANELS: 15,
    isApprovalPanel: (p) => p?.moduleName === 'my-approval',
    APPROVAL_PANEL_ICON: 'approval-icon',
    useOpenPanels: () => ({
      openPanels: ctl.panels,
      activeTabId: ctl.activeTabId,
      closePanel: (...a) => ctl.fns.closePanel(...a),
      setActiveTab: (...a) => ctl.fns.setActiveTab(...a),
      closeAll: (...a) => ctl.fns.closeAll(...a),
      openPanel: (...a) => ctl.fns.openPanel(...a),
      setPendingPanelTab: (...a) => ctl.fns.setPending(...a),
      panelKey: (id, m) => `${m}:${id}`,
    }),
  }
})
vi.mock('@/modules/ticket/composables/useSplitPane', async () => {
  const { ref } = await import('vue')
  ctl.minimized = ref(false)
  ctl.maximized = ref(false)
  ctl.width = ref(600)
  return {
    useSplitPane: () => ({
      panelWidth: ctl.width,
      panelMinimized: ctl.minimized,
      panelMaximized: ctl.maximized,
      startResize: (...a) => ctl.fns.startResize(...a),
      reset: (...a) => ctl.fns.reset(...a),
    }),
  }
})
vi.mock('@/composables/panel-modules-registry', () => ({
  resolvePanelRoute: (to) => ctl.resolve(to),
  resolveListRoute: () => ctl.listRoute,
  isPanelListRoute: (name) => ctl.listNames.includes(name),
  panelDetailRoute: (p) => ({ name: 'detail', params: { id: p.id } }),
}))
const { HandleStub, PaneStub } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    HandleStub: defineComponent({
      name: 'ResizeHandle',
      emits: ['resize-start'],
      setup: () => () => h('div', { class: 'handle' }),
    }),
    PaneStub: defineComponent({
      name: 'DetailPane',
      props: ['panel'],
      setup: () => () => h('div', { class: 'pane' }),
    }),
  }
})
vi.mock('../detail-pane.vue', () => ({ __esModule: true, default: PaneStub }))
vi.mock('@/components/resize-handle.vue', () => ({ __esModule: true, default: HandleStub }))

import DetailSplitView from '../index.vue'

const PANELS = [
  { id: 1, moduleName: 'request', name: 'INC-1', subject: 'Printer' },
  { id: 2, moduleName: 'my-approval', name: 'APR-2' },
  { id: 3, moduleName: 'report', name: 'Weekly report' },
  { id: 4, moduleName: 'task' },
]
const DETAIL = {
  name: 'request.view',
  params: { id: '1' },
  query: { activeTab: 'notes' },
  matched: [{}],
}

let wrappers = []
const mountView = () => {
  const wrapper = mount(DetailSplitView, {
    global: {
      stubs: {
        teleport: true,
        MTooltip: defineComponent({
          setup:
            (_, { slots }) =>
            () =>
              h('div', [slots.trigger?.(), slots.default?.()]),
        }),
        MPopover: defineComponent({
          setup:
            (_, { slots }) =>
            () =>
              h('div', [slots.trigger?.(), slots.content?.({ hide: ctl.fns.hide })]),
        }),
      },
    },
  })
  wrappers.push(wrapper)
  return wrapper
}
const clickIcon = async (w, name) => {
  w.find(`.dsv-win-controls [name="${name}"]`).element.closest('.stub-MButton').click()
  await nextTick()
}

beforeEach(() => {
  vi.clearAllMocks()
  ctl.fns = {
    info: vi.fn(),
    closePanel: vi.fn(),
    setActiveTab: vi.fn(),
    closeAll: vi.fn(),
    openPanel: vi.fn(() => true),
    setPending: vi.fn(),
    startResize: vi.fn(),
    reset: vi.fn(),
    replace: vi.fn(),
    removeGuard: vi.fn(),
    hide: vi.fn(),
  }
  ctl.panels.value = PANELS
  ctl.activeTabId.value = 'request:1'
  ctl.minimized.value = false
  ctl.maximized.value = false
  ctl.width.value = 600
  ctl.route.name = 'ticket'
  ctl.route.path = '/t/request'
  ctl.listNames = ['ticket']
  ctl.resolve = () => undefined
  ctl.listRoute = undefined
  ctl.currentRoute.value = { name: 'ticket', params: {}, query: {}, matched: [] }
})
afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
})

describe('when the panel shows', () => {
  it('shows tabs only with open panels on a panel list route', () => {
    expect(mountView().findAll('.dsv-tab')).toHaveLength(4)
    ctl.panels.value = []
    expect(mountView().find('.dsv-detail-col').exists()).toBe(false)
  })

  it('stays hidden but keeps its panels off list routes', () => {
    ctl.route.name = 'dashboard'
    const w = mountView()
    expect(w.find('.dsv-detail-col').exists()).toBe(false)
    expect(ctl.panels.value).toHaveLength(4)
  })

  it('minimized shows only the rail with the open count and restores on click', async () => {
    ctl.minimized.value = true
    const w = mountView()
    expect(w.find('.dsv-detail-col').exists()).toBe(false)
    expect(w.find('.dsv-rail-count').text()).toBe('4')
    await w.find('.dsv-rail-tab').trigger('click')
    expect(ctl.minimized.value).toBe(false)
  })

  it('renders the active record in the pane', () => {
    const w = mountView()
    expect(w.findComponent({ name: 'DetailPane' }).props('panel')).toMatchObject({ id: 1 })
    ctl.activeTabId.value = 'nothing'
    const none = mountView()
    expect(none.findComponent({ name: 'DetailPane' }).exists()).toBe(false)
  })

  it('width follows the drag, and maximize drops the inline width', async () => {
    const w = mountView()
    expect(w.find('.dsv-detail-col').attributes('style')).toContain('width: 600px')
    ctl.maximized.value = true
    await nextTick()
    expect(w.find('.dsv-detail-col').classes()).toContain('dsv-detail-maximized')
    expect(w.find('.dsv-detail-col').attributes('style') || '').not.toContain('width')
  })
})

describe('tabs', () => {
  it('shows names, subjects, approval icon, and a loader for unnamed panels', () => {
    const w = mountView()
    const tabs = w.findAll('.dsv-tab')
    expect(tabs[0].text()).toContain('Printer')
    expect(tabs[1].find('[name="approval-icon"]').exists()).toBe(true)
    expect(tabs[2].find('.dsv-tab-id').classes()).toContain('truncate')
    expect(tabs[0].find('.dsv-tab-id').classes()).not.toContain('truncate')
    expect(tabs[3].find('.dsv-tab-id-loader').exists()).toBe(true)
    expect(tabs[0].classes()).toContain('dsv-tab--active')
  })

  it('click activates a tab and the close icon closes without activating', async () => {
    const w = mountView()
    await w.findAll('.dsv-tab')[2].trigger('click')
    expect(ctl.fns.setActiveTab).toHaveBeenCalledWith(3, 'report')
    ctl.fns.setActiveTab.mockClear()
    await w.findAll('.dsv-tab-close')[1].trigger('click')
    expect(ctl.fns.closePanel).toHaveBeenCalledWith(2, 'my-approval')
    expect(ctl.fns.setActiveTab).not.toHaveBeenCalled()
  })
})

describe('window controls', () => {
  it('minimize, maximize/restore and close-all', async () => {
    const w = mountView()
    await clickIcon(w, 'lucide-minus')
    expect(ctl.minimized.value).toBe(true)
    ctl.minimized.value = false
    await nextTick()
    await clickIcon(w, 'lucide-square')
    expect(ctl.maximized.value).toBe(true)
    await clickIcon(w, 'lucide-window-restore')
    expect(ctl.maximized.value).toBe(false)
    await clickIcon(w, 'lucide-x')
    expect(ctl.fns.closeAll).toHaveBeenCalled()
  })

  it('shortcuts toggle minimize and view size, and only claim keys while a panel shows', () => {
    mountView()
    const { minimize_restore_drawer: min, toggle_small_full_view: full } = ctl.shortcuts
    min.run()
    expect(ctl.minimized.value).toBe(true)
    full.run()
    expect(ctl.minimized.value).toBe(false)
    expect(ctl.maximized.value).toBe(false)
    full.run()
    expect(ctl.maximized.value).toBe(true)
    full.run()
    expect(ctl.maximized.value).toBe(false)
    expect(min.available()).toBe(true)
    ctl.route.name = 'dashboard'
    expect(full.available()).toBe(false)
  })
})

describe('dragging the edge', () => {
  it('a normal drag starts a resize', () => {
    const w = mountView()
    const e = { clientX: 500 }
    w.findComponent(HandleStub).vm.$emit('resize-start', e)
    expect(ctl.fns.startResize).toHaveBeenCalledWith(e)
  })

  it('dragging from maximized peels the panel back out under the cursor', () => {
    ctl.maximized.value = true
    const w = mountView()
    const e = { clientX: 300 }
    w.findComponent(HandleStub).vm.$emit('resize-start', e)
    expect(ctl.width.value).toBe(window.innerWidth - 300)
    expect(ctl.maximized.value).toBe(false)
    expect(ctl.fns.startResize).toHaveBeenCalledWith(e, true)
  })
})

describe('panel state watchers', () => {
  it('resets the pane state once the last panel closes', async () => {
    mountView()
    ctl.panels.value = []
    await nextTick()
    expect(ctl.fns.reset).toHaveBeenCalled()
  })

  it('does not reset while panels remain', async () => {
    mountView()
    ctl.panels.value = [PANELS[0]]
    await nextTick()
    expect(ctl.fns.reset).not.toHaveBeenCalled()
  })

  it('switching to a record brings a minimized panel back, clearing the tab does not', async () => {
    mountView()
    ctl.minimized.value = true
    ctl.activeTabId.value = 'task:4'
    await nextTick()
    expect(ctl.minimized.value).toBe(false)
    ctl.minimized.value = true
    ctl.activeTabId.value = null
    await nextTick()
    expect(ctl.minimized.value).toBe(true)
  })

  it('arriving at another list collapses open panels', async () => {
    mountView()
    ctl.route.path = '/t/problem'
    await nextTick()
    expect(ctl.minimized.value).toBe(true)
  })

  it.each([
    ['no panels are open', () => (ctl.panels.value = [])],
    ['the new route is not a panel list', () => (ctl.route.name = 'dashboard')],
  ])('does not collapse when %s', async (_n, setup) => {
    mountView()
    setup()
    ctl.route.path = '/elsewhere'
    await nextTick()
    expect(ctl.minimized.value).toBe(false)
  })

  it('filtering a list (query only) leaves the panel alone', async () => {
    mountView()
    ctl.route.query = { page: '2' }
    await nextTick()
    expect(ctl.minimized.value).toBe(false)
  })
})

describe('route guard', () => {
  const guard = (to = DETAIL, from = { name: 'ticket', matched: [{}] }) => ctl.guard(to, from)
  beforeEach(() => {
    ctl.resolve = () => ({ moduleName: 'request', routeName: 'request.view' })
    ctl.currentRoute.value = { name: 'ticket', params: {}, query: {}, matched: [] }
  })

  it('opens the record in the panel and cancels the navigation when already on a list', () => {
    mountView()
    ctl.minimized.value = true
    expect(guard()).toBe(false)
    expect(ctl.fns.openPanel).toHaveBeenCalledWith(1, 'request', undefined, 'request.view')
    expect(ctl.fns.setPending).toHaveBeenCalledWith(1, 'request', 'notes')
    expect(ctl.minimized.value).toBe(false)
  })

  it('ignores routes that are not panel details or have a bad id', () => {
    mountView()
    ctl.fns.openPanel.mockClear()
    ctl.resolve = () => undefined
    expect(guard()).toBeUndefined()
    ctl.resolve = () => ({ moduleName: 'request', routeName: 'r' })
    expect(guard({ ...DETAIL, params: { id: 'abc' } })).toBeUndefined()
    expect(ctl.fns.openPanel).not.toHaveBeenCalled()
  })

  it('redirects to the module list when arriving from a non-list page', () => {
    mountView()
    ctl.listRoute = { name: 'ticket' }
    expect(guard(DETAIL, { name: 'dashboard', matched: [{}] })).toEqual({ name: 'ticket' })
    expect(guard(DETAIL, { name: 'ticket', matched: [] })).toEqual({ name: 'ticket' })
  })

  it('cancels instead when there is no list to redirect to', () => {
    mountView()
    ctl.listRoute = undefined
    expect(guard(DETAIL, { name: 'dashboard', matched: [{}] })).toBe(false)
  })

  it('the redirect itself does not collapse the panel, but the next list switch does', async () => {
    mountView()
    ctl.listRoute = { name: 'ticket' }
    guard(DETAIL, { name: 'dashboard', matched: [{}] })
    ctl.route.path = '/t/problem'
    await nextTick()
    expect(ctl.minimized.value).toBe(false)
    ctl.route.path = '/t/change'
    await nextTick()
    expect(ctl.minimized.value).toBe(true)
  })

  it('removes the guard on unmount', () => {
    const w = mountView()
    w.unmount()
    wrappers = []
    expect(ctl.fns.removeGuard).toHaveBeenCalled()
  })
})

describe('landing on a detail URL', () => {
  const landing = {
    name: 'request.view',
    params: { id: '7' },
    query: { activeTab: 'work' },
    matched: [],
  }
  beforeEach(() => {
    ctl.resolve = () => ({ moduleName: 'request', routeName: 'request.view' })
    ctl.currentRoute.value = landing
  })

  it('opens the record full-screen and puts the list back underneath', async () => {
    ctl.listRoute = { name: 'ticket' }
    ctl.minimized.value = true
    mountView()
    expect(ctl.fns.openPanel).toHaveBeenCalledWith(7, 'request', undefined, 'request.view')
    expect(ctl.maximized.value).toBe(true)
    expect(ctl.minimized.value).toBe(false)
    expect(ctl.fns.setPending).toHaveBeenCalledWith(7, 'request', 'work')
    expect(ctl.fns.replace).toHaveBeenCalledWith({ name: 'ticket' })
    ctl.route.path = '/t/request'
    await nextTick()
    expect(ctl.minimized.value).toBe(false)
  })

  it('does not redirect when the module has no list', () => {
    mountView()
    expect(ctl.fns.replace).not.toHaveBeenCalled()
  })

  it('a refused record is not maximized and the user is told', () => {
    ctl.fns.openPanel = vi.fn(() => false)
    mountView()
    expect(ctl.maximized.value).toBe(false)
    expect(ctl.fns.info).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'max_open_panels_reached:15' })
    )
  })

  it('ordinary pages are left alone', () => {
    ctl.resolve = () => undefined
    mountView()
    expect(ctl.fns.openPanel).not.toHaveBeenCalled()
  })
})
