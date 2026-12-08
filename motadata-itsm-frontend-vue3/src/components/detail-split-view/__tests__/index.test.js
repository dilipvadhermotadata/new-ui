import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const panels = ref([])
const activeTabId = ref(null)
const panelMinimized = ref(false)
const panelMaximized = ref(false)
const mockSetActiveTab = vi.fn()
const mockClosePanel = vi.fn()
const mockOpenPanel = vi.fn(() => true)
const mockInfoNotification = vi.fn()
const mockHide = vi.fn()
const mockSetActivePanelPortal = vi.fn()
const mockUseSplitPane = vi.fn(() => ({
  panelWidth: ref(600),
  panelMinimized,
  panelMaximized,
  startResize: vi.fn(),
  reset: vi.fn(),
}))
let landingRoute = null
let routeGuard = null
let resolvedPanel

vi.mock('@/composables/keyboard/shortcuts.js', () => ({ useScopedShortcuts: vi.fn() }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: mockInfoNotification }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRoute: () => ({ name: 'ticket', path: '/t/request', params: {}, query: {} }),
  useRouter: () => ({
    beforeEach: (guard) => {
      routeGuard = guard
      return () => {}
    },
    replace: vi.fn(),
    currentRoute: {
      value: landingRoute || { name: 'ticket', params: {}, query: {}, matched: [] },
    },
  }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  panelPortalForRoute: (route) =>
    route?.meta?.layout === 'SupportPortalLayout' ? 'support-portal' : 'technician',
  setActivePanelPortal: (...args) => mockSetActivePanelPortal(...args),
  MAX_OPEN_PANELS: 15,
  isApprovalPanel: (panel) => panel?.moduleName === 'my-approval',
  APPROVAL_PANEL_ICON: 'my-approval',
  useOpenPanels: () => ({
    openPanels: panels,
    activeTabId,
    closePanel: mockClosePanel,
    setActiveTab: mockSetActiveTab,
    closeAll: vi.fn(),
    openPanel: mockOpenPanel,
    setPendingPanelTab: vi.fn(),
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
  }),
}))
vi.mock('@/modules/ticket/composables/useSplitPane', () => ({
  useSplitPane: (...args) => mockUseSplitPane(...args),
}))
vi.mock('@/composables/panel-modules-registry', () => ({
  resolvePanelRoute: () => resolvedPanel,
  resolveListRoute: () => undefined,
  isPanelListRoute: () => true,
  panelDetailRoute: (panel) => ({ name: 'ticket.view', params: { id: panel.id } }),
}))
vi.mock('../detail-pane.vue', () => ({
  default: { name: 'DetailPane', props: ['panel'], template: '<div class="stub-pane" />' },
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))

import DetailSplitView from '../index.vue'
import HoverCard from '@/components/hover-card.vue'
import PanelTabTooltip from '../panel-tab-tooltip.vue'
import PanelListItem from '../panel-list-item.vue'

const PANELS = [
  { id: 1, moduleName: 'request', name: 'INC-1', subject: 'Printer down' },
  { id: 5, moduleName: 'task', name: 'TA-5', subject: 'Swap toner' },
]

// Slot-rendering stubs: the harness's globals render default slots only, and
// both popovers put their trigger and content in named slots.
const MPopover = {
  props: ['trigger', 'placement'],
  template:
    '<div class="stub-popover"><slot name="trigger" /><slot name="content" :hide="() => {}" /></div>',
}

function mountView() {
  return mount(DetailSplitView, {
    global: {
      stubs: {
        teleport: true,
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MPopover,
      },
    },
  })
}

describe('DetailSplitView — tab hover cards', () => {
  beforeEach(() => {
    panels.value = PANELS
    activeTabId.value = 'request:1'
    panelMinimized.value = false
    panelMaximized.value = false
    mockSetActiveTab.mockClear()
    mockClosePanel.mockClear()
    mockHide.mockClear()
  })

  it('wraps every open tab in a shared HoverCard below the tab strip', () => {
    const cards = mountView().findAllComponents(HoverCard)
    expect(cards).toHaveLength(2)
    cards.forEach((card) => {
      expect(card.props('placement')).toBe('bottom')
      expect(card.props('mouseEnterDelay')).toBe(0.4)
      expect(card.props('flush')).toBe(false)
    })
  })

  it('passes each tab its panel as the card content', () => {
    const tooltips = mountView().findAllComponents(PanelTabTooltip)
    expect(tooltips.map((t) => t.props('panel').name)).toEqual(['INC-1', 'TA-5'])
  })

  it('collapses to one "Open items" tab with a count, listing every record in its hover menu', () => {
    panelMinimized.value = true
    const w = mountView()
    expect(w.findAllComponents(HoverCard)).toHaveLength(0)
    expect(w.find('.dsv-rail-count').text()).toBe('2')
    expect(w.find('.dsv-rail-label').text()).toBe('open_items')
    const rows = w.findAllComponents(PanelListItem)
    expect(rows.map((r) => r.props('panel').name)).toEqual(['INC-1', 'TA-5'])
    expect(rows[0].props('active')).toBe(true)
    expect(rows[0].props('pill')).toBe(true)
  })

  it('restores the panel to the record picked from the rail menu', async () => {
    panelMinimized.value = true
    const w = mountView()
    await w.findAllComponents(PanelListItem)[1].trigger('click')
    expect(panelMinimized.value).toBe(false)
    expect(mockSetActiveTab).toHaveBeenCalledWith(5, 'task')
  })

  it('shows every tab and no More button while the strip is unmeasured', () => {
    const w = mountView()
    expect(w.findAll('.dsv-tab')).toHaveLength(2)
    expect(w.find('.dsv-more').exists()).toBe(false)
  })

  it('renders no hover cards when no panel is open', () => {
    panels.value = []
    expect(mountView().findAllComponents(HoverCard)).toHaveLength(0)
  })

  // Re-clicking the record that is already the active tab leaves activeTabId
  // unchanged, so only the route guard can bring the panel back.
  it('restores a minimized panel when its active record is opened again from the list', () => {
    resolvedPanel = { moduleName: 'request', routeName: 'request.view' }
    panelMinimized.value = true
    mountView()
    routeGuard({ params: { id: '1' }, query: {} }, { name: 'ticket', matched: [{}] })
    expect(panelMinimized.value).toBe(false)
    resolvedPanel = undefined
  })

  it('tells the user and swallows the navigation when the panel cap is hit', () => {
    resolvedPanel = { moduleName: 'request', routeName: 'request.view' }
    mountView()
    mockOpenPanel.mockReturnValueOnce(false)
    mockInfoNotification.mockClear()
    const verdict = routeGuard(
      { params: { id: '99' }, query: {} },
      { name: 'ticket', matched: [{}] }
    )
    expect(verdict).toBe(false)
    expect(mockInfoNotification).toHaveBeenCalledWith(
      expect.objectContaining({ description: 'max_open_panels_reached' })
    )
    resolvedPanel = undefined
    panelMaximized.value = false
    panelMinimized.value = false
  })

  // A technician following a requester-portal link is switching workspaces: the
  // portal layout mounts its own split view and lands the record there.
  it('lets a detail route of the other portal navigate instead of opening it here', () => {
    resolvedPanel = { moduleName: 'request', routeName: 'support-portal.view-request' }
    mountView()
    // The cold-load branch opens the landing route on mount; only the guard matters here.
    mockOpenPanel.mockClear()
    const verdict = routeGuard(
      { params: { id: '1' }, query: {}, meta: { layout: 'SupportPortalLayout' } },
      { name: 'ticket', matched: [{}] }
    )
    expect(verdict).toBeUndefined()
    expect(mockOpenPanel).not.toHaveBeenCalled()
    resolvedPanel = undefined
    panelMaximized.value = false
    panelMinimized.value = false
  })

  it('scopes the panel store and the pane view to the portal of its route', () => {
    mockSetActivePanelPortal.mockClear()
    mockUseSplitPane.mockClear()
    mountView()
    expect(mockSetActivePanelPortal).toHaveBeenCalledWith('technician')
    expect(mockUseSplitPane).toHaveBeenCalledWith(undefined, 'technician')
  })

  describe('cold-load landing record', () => {
    beforeEach(() => {
      resolvedPanel = { moduleName: 'request', routeName: 'request.view' }
      landingRoute = { name: 'request.view', params: { id: '7' }, query: {}, matched: [] }
      mockOpenPanel.mockClear()
      mockInfoNotification.mockClear()
    })
    afterEach(() => {
      resolvedPanel = undefined
      landingRoute = null
      panelMaximized.value = false
      panelMinimized.value = false
    })

    it('opens the landing record full-screen and un-minimized', () => {
      panelMinimized.value = true
      mountView()
      expect(mockOpenPanel).toHaveBeenCalledWith(7, 'request', undefined, 'request.view')
      expect(panelMaximized.value).toBe(true)
      expect(panelMinimized.value).toBe(false)
      expect(mockInfoNotification).not.toHaveBeenCalled()
    })

    // A deep link past the cap must not maximize a pane that has nothing new in it.
    it('leaves the pane view alone and tells the user when the record is refused', () => {
      panelMinimized.value = true
      mockOpenPanel.mockReturnValueOnce(false)
      mountView()
      expect(panelMaximized.value).toBe(false)
      expect(panelMinimized.value).toBe(true)
      expect(mockInfoNotification).toHaveBeenCalledWith(
        expect.objectContaining({ description: 'max_open_panels_reached' })
      )
    })
  })
})

describe('DetailSplitView — tab actions and overflow', () => {
  const OVERFLOW_PANELS = [1, 2, 3, 4, 5].map((id) => ({
    id,
    moduleName: 'request',
    name: `INC-${id}`,
    subject: `Subject ${id}`,
  }))
  const observers = []
  let stripWidth = 0
  let widthDescriptor

  const OverflowPopover = {
    props: ['getPopupContainer'],
    emits: ['show', 'hide'],
    setup: () => ({ hide: mockHide }),
    template: `<div class="stub-popover">
      <span class="stub-open" @click="$emit('show')" /><span class="stub-close" @click="$emit('hide')" />
      <slot name="trigger" /><slot name="content" :hide="hide" /></div>`,
  }

  // The strip ref is set during mount; its watcher (measure + observe) flushes on the next tick.
  const mountOverflow = async () => {
    const w = mount(DetailSplitView, {
      global: {
        stubs: {
          teleport: true,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MPopover: OverflowPopover,
        },
      },
    })
    await w.vm.$nextTick()
    return w
  }

  beforeEach(() => {
    panels.value = OVERFLOW_PANELS
    activeTabId.value = 'request:1'
    panelMinimized.value = false
    panelMaximized.value = false
    mockSetActiveTab.mockClear()
    mockClosePanel.mockClear()
    mockHide.mockClear()
    observers.length = 0
    stripWidth = 400
    widthDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get: () => stripWidth,
    })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb) {
          this.cb = cb
          this.disconnect = vi.fn()
          this.observe = vi.fn()
          observers.push(this)
        }
      }
    )
  })

  afterEach(() => {
    if (widthDescriptor)
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', widthDescriptor)
    else delete HTMLElement.prototype.clientWidth
    vi.unstubAllGlobals()
  })

  it('activates a tab and closes one without activating it', async () => {
    const w = await mountOverflow()
    await w.findAll('.dsv-tab')[0].trigger('click')
    expect(mockSetActiveTab).toHaveBeenCalledWith(1, 'request')
    mockSetActiveTab.mockClear()
    await w.find('.dsv-tab-close').trigger('click')
    expect(mockClosePanel).toHaveBeenCalledWith(1, 'request')
    expect(mockSetActiveTab).not.toHaveBeenCalled()
  })

  it('folds tabs that do not fit behind a More button listing the rest', async () => {
    const w = await mountOverflow()
    expect(w.findAll('.dsv-tab')).toHaveLength(1)
    expect(w.find('.dsv-more').text()).toContain('more_count')
    const rows = w.findAllComponents(PanelListItem)
    expect(rows.map((r) => r.props('panel').name)).toEqual(['INC-2', 'INC-3', 'INC-4', 'INC-5'])
    expect(rows.every((r) => r.props('closable'))).toBe(true)
  })

  it('shows the approval icon only on an approval tab', () => {
    panels.value = [
      { id: 1, moduleName: 'request', name: 'INC-5', subject: 'Facing error' },
      { id: 9, moduleName: 'my-approval', name: 'INC-5', subject: 'Facing error' },
    ]
    const tabs = mountView().findAll('.dsv-tab')
    expect(tabs[0].find('.dsv-tab-approval').exists()).toBe(false)
    expect(tabs[1].find('.dsv-tab-approval').exists()).toBe(true)
  })

  it('lets a subject-less name truncate instead of overflowing the tab', () => {
    panels.value = [
      { id: 1, moduleName: 'request', name: 'INC-5', subject: 'Facing error' },
      { id: 2, moduleName: 'reports', name: 'Average Response Time By Group', subject: null },
    ]
    const tabs = mountView().findAll('.dsv-tab')
    expect(tabs[0].find('.dsv-tab-id').classes()).not.toContain('truncate')
    expect(tabs[1].find('.dsv-tab-id').classes()).toContain('truncate')
    expect(tabs[1].find('.dsv-tab-subject').exists()).toBe(false)
  })

  it('moves an overflowed active tab into the visible strip', async () => {
    activeTabId.value = 'request:4'
    const w = await mountOverflow()
    expect(w.find('.dsv-tab--active .dsv-tab-id').text()).toBe('INC-4')
    expect(w.findAllComponents(PanelListItem).map((r) => r.props('panel').name)).toContain('INC-1')
  })

  it('picks a record from the More menu, activating it and closing the menu', async () => {
    const w = await mountOverflow()
    await w.findAllComponents(PanelListItem)[1].trigger('click')
    expect(mockSetActiveTab).toHaveBeenCalledWith(3, 'request')
    expect(mockHide).toHaveBeenCalledTimes(1)
  })

  it('closes a record straight from the More menu', async () => {
    const w = await mountOverflow()
    await w.findAllComponents(PanelListItem)[0].find('.dsv-item-close').trigger('click')
    expect(mockClosePanel).toHaveBeenCalledWith(2, 'request')
    expect(mockSetActiveTab).not.toHaveBeenCalled()
  })

  it('tracks the menu open state on the More chevron', async () => {
    const w = await mountOverflow()
    expect(w.find('.dsv-more').html()).not.toContain('rotate')
    await w.find('.stub-open').trigger('click')
    expect(w.find('.dsv-more').html()).toContain('rotate="180"')
    await w.find('.stub-close').trigger('click')
    expect(w.find('.dsv-more').html()).not.toContain('rotate="180"')
  })

  it('re-measures the strip when it is resized', async () => {
    const w = await mountOverflow()
    expect(observers.length).toBeGreaterThan(0)
    stripWidth = 5 * 170
    observers[observers.length - 1].cb()
    await w.vm.$nextTick()
    expect(w.findAll('.dsv-tab')).toHaveLength(5)
    expect(w.find('.dsv-more').exists()).toBe(false)
  })

  it('hosts the More menu inside the detail panel so it stacks with it', async () => {
    const w = await mountOverflow()
    const container = w.findComponent(OverflowPopover).props('getPopupContainer')()
    expect(container.classList.contains('dsv-detail-col')).toBe(true)
  })

  it('measures once and observes nothing where ResizeObserver is unavailable', async () => {
    vi.stubGlobal('ResizeObserver', undefined)
    stripWidth = 0
    const w = await mountOverflow()
    expect(observers).toHaveLength(0)
    expect(w.findAll('.dsv-tab')).toHaveLength(5)
    expect(w.find('.dsv-more').exists()).toBe(false)
  })

  it('disconnects the observer on unmount', async () => {
    const w = await mountOverflow()
    w.unmount()
    expect(observers[observers.length - 1].disconnect).toHaveBeenCalled()
  })

  it('restores the panel when the rail tab is clicked', async () => {
    panelMinimized.value = true
    const w = await mountOverflow()
    await w.find('.dsv-rail-tab').trigger('click')
    expect(panelMinimized.value).toBe(false)
  })
})
