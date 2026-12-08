import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import myApprovalConfig from '@/modules/my-approval/config'
import {
  useOpenPanels,
  isApprovalPanel,
  APPROVAL_PANEL_ICON,
  PANEL_PORTALS,
  MAX_OPEN_PANELS,
  panelPortalForRoute,
  setActivePanelPortal,
  getActivePanelPortal,
} from '../useOpenPanels'

describe('useOpenPanels', () => {
  const {
    openPanels,
    activeTabId,
    openPanel,
    closePanel,
    setActiveTab,
    setPanelName,
    navigatePanel,
    closeAll,
  } = useOpenPanels()

  beforeEach(() => closeAll())

  it('opens a panel and makes it active', () => {
    openPanel(1, 'change', 'CHG-1')
    expect(openPanels.value).toEqual([
      { id: 1, moduleName: 'change', name: 'CHG-1', subject: null, meta: null, routeName: null },
    ])
    expect(activeTabId.value).toBe('change-1')
  })

  it('does not collide when a different module reuses the same numeric id', () => {
    // Resource ids are per-module sequences — CHG-1 and an Asset can both be id: 1.
    openPanel(1, 'change', 'CHG-1')
    openPanel(1, 'asset', 'Laptop-1')
    expect(openPanels.value).toHaveLength(2)
    expect(activeTabId.value).toBe('asset-1')
  })

  it('re-activates an already-open panel instead of duplicating it', () => {
    openPanel(1, 'change', 'CHG-1')
    openPanel(2, 'change', 'CHG-2')
    openPanel(1, 'change', 'CHG-1')
    expect(openPanels.value).toHaveLength(2)
    expect(activeTabId.value).toBe('change-1')
  })

  it('closes the matching panel by id + moduleName only', () => {
    openPanel(1, 'change', 'CHG-1')
    openPanel(1, 'asset', 'Laptop-1')
    closePanel(1, 'change')
    expect(openPanels.value).toEqual([
      { id: 1, moduleName: 'asset', name: 'Laptop-1', subject: null, meta: null, routeName: null },
    ])
  })

  it('falls back active tab correctly when the active panel is closed', () => {
    openPanel(1, 'change', 'CHG-1')
    openPanel(1, 'asset', 'Laptop-1')
    setActiveTab(1, 'asset')
    closePanel(1, 'asset')
    expect(activeTabId.value).toBe('change-1')
  })

  it('sets a name only for the matching id + moduleName', () => {
    openPanel(1, 'change')
    openPanel(1, 'asset')
    setPanelName(1, 'asset', 'Laptop-1')
    expect(openPanels.value.find((p) => p.moduleName === 'change').name).toBeNull()
    expect(openPanels.value.find((p) => p.moduleName === 'asset').name).toBe('Laptop-1')
  })

  it('captures the subject alongside the name', () => {
    openPanel(5, 'request')
    setPanelName(5, 'request', 'INC-5', 'Printer is down')
    const p = openPanels.value.find((x) => x.id === 5)
    expect(p.name).toBe('INC-5')
    expect(p.subject).toBe('Printer is down')
  })

  it('stores the hover-card meta a detail view publishes', () => {
    const meta = { assignee: 'Sarah Johnson', status: { label: 'Open', color: '#3d8bd0' } }
    openPanel(5, 'request')
    setPanelName(5, 'request', 'INC-5', 'Printer is down', meta)
    expect(openPanels.value.find((x) => x.id === 5).meta).toEqual(meta)
  })

  it('a label-only setPanelName keeps meta a richer view already published', () => {
    // detail.vue labels the tab the moment the record lands; detail-v2 fills the
    // card in after. Neither call may wipe the other's half.
    const meta = { assignee: 'Sarah Johnson' }
    openPanel(5, 'request')
    setPanelName(5, 'request', 'INC-5', 'Printer is down', meta)
    setPanelName(5, 'request', 'INC-5', 'Printer is down')
    expect(openPanels.value.find((x) => x.id === 5).meta).toEqual(meta)
  })

  it('passing meta: null clears it deliberately', () => {
    openPanel(5, 'request')
    setPanelName(5, 'request', 'INC-5', 'Printer is down', { assignee: 'Sarah Johnson' })
    setPanelName(5, 'request', 'INC-5', 'Printer is down', null)
    expect(openPanels.value.find((x) => x.id === 5).meta).toBeNull()
  })

  it('navigatePanel restores cached meta along with the label', () => {
    const meta = { priority: { label: 'High', color: '#dc2626' } }
    openPanel(1, 'request', 'INC-1')
    setPanelName(1, 'request', 'INC-1', 'First', meta)
    navigatePanel(1, 'request', 2)
    expect(openPanels.value[0].meta).toBeNull()
    navigatePanel(2, 'request', 1)
    expect(openPanels.value[0].meta).toEqual(meta)
  })

  it('navigatePanel replaces the active record in place and keeps the tab count', () => {
    openPanel(1, 'request', 'INC-1')
    navigatePanel(1, 'request', 2)
    expect(openPanels.value).toHaveLength(1)
    expect(openPanels.value[0].id).toBe(2)
    expect(activeTabId.value).toBe('request-2')
  })

  it('navigatePanel activates an already-open record instead of duplicating it', () => {
    openPanel(1, 'request', 'INC-1')
    openPanel(2, 'request', 'INC-2')
    setActiveTab(1, 'request')
    navigatePanel(1, 'request', 2)
    expect(openPanels.value).toHaveLength(2)
    expect(activeTabId.value).toBe('request-2')
  })

  it('navigatePanel restores a cached label so the tab does not sit loading', () => {
    // Load INC-1's label, walk to a fresh record, then back to INC-1.
    openPanel(1, 'request', 'INC-1')
    setPanelName(1, 'request', 'INC-1', 'First')
    navigatePanel(1, 'request', 2) // fresh — label unknown yet
    expect(openPanels.value[0].name).toBeNull()
    navigatePanel(2, 'request', 1) // back to cached INC-1
    expect(openPanels.value[0].name).toBe('INC-1')
    expect(openPanels.value[0].subject).toBe('First')
  })

  it('stores routeName and carries it through prev/next (typeParam sub-types)', () => {
    // A computer endpoint: moduleName is the configType, routeName is the shared
    // computer.view — so any sub-type resolves its component/init by route.
    openPanel(1, 'patch_computers', 'PC-1', 'computer.view')
    expect(openPanels.value[0].routeName).toBe('computer.view')
    navigatePanel(1, 'patch_computers', 2)
    expect(openPanels.value[0].routeName).toBe('computer.view')
  })
})

describe('approval panels', () => {
  it('exposes the my-approval icon name', () => {
    expect(APPROVAL_PANEL_ICON).toBe('my-approval')
  })

  describe('isApprovalPanel', () => {
    it('is true for a panel opened from my-approval', () => {
      expect(isApprovalPanel({ moduleName: myApprovalConfig.name, id: 1 })).toBe(true)
    })

    it('is false for a panel of another module', () => {
      expect(isApprovalPanel({ moduleName: 'request', id: 1 })).toBe(false)
    })

    it('is false for a panel without a moduleName', () => {
      expect(isApprovalPanel({ id: 1 })).toBe(false)
    })

    it.each([[null], [undefined]])('is false for %s', (panel) => {
      expect(isApprovalPanel(panel)).toBe(false)
    })
  })
})

describe('per-portal panel scope', () => {
  const { openPanels, activeTabId, openPanel, closeAll } = useOpenPanels()

  beforeEach(() => {
    setActivePanelPortal(PANEL_PORTALS.SUPPORT)
    closeAll()
    setActivePanelPortal(PANEL_PORTALS.TECHNICIAN)
    closeAll()
  })

  it('derives the portal from the route layout', () => {
    expect(panelPortalForRoute({ meta: { layout: 'SupportPortalLayout' } })).toBe(
      PANEL_PORTALS.SUPPORT
    )
    expect(panelPortalForRoute({ meta: { layout: 'Layout' } })).toBe(PANEL_PORTALS.TECHNICIAN)
    expect(panelPortalForRoute({ meta: {} })).toBe(PANEL_PORTALS.TECHNICIAN)
    expect(panelPortalForRoute(undefined)).toBe(PANEL_PORTALS.TECHNICIAN)
  })

  it('keeps the same record as a separate tab in each portal', () => {
    // REQ-1 opened by a technician, then by the requester: the portal view must
    // never reuse the technician tab (and its technician detail component).
    openPanel(1, 'request', 'REQ-1', 'ticket.view')
    setActivePanelPortal(PANEL_PORTALS.SUPPORT)
    expect(openPanels.value).toEqual([])
    expect(activeTabId.value).toBeNull()

    openPanel(1, 'request', 'REQ-1', 'support-portal.view-request')
    expect(openPanels.value).toHaveLength(1)
    expect(openPanels.value[0].routeName).toBe('support-portal.view-request')

    setActivePanelPortal(PANEL_PORTALS.TECHNICIAN)
    expect(openPanels.value[0].routeName).toBe('ticket.view')
    expect(activeTabId.value).toBe('request-1')
  })

  it('closeAll empties only the active portal', () => {
    openPanel(1, 'asset', 'Laptop-1')
    setActivePanelPortal(PANEL_PORTALS.SUPPORT)
    openPanel(2, 'request', 'REQ-2')
    closeAll()
    expect(openPanels.value).toEqual([])
    setActivePanelPortal(PANEL_PORTALS.TECHNICIAN)
    expect(openPanels.value).toHaveLength(1)
  })

  it('persists each portal under its own session key', () => {
    openPanel(1, 'asset', 'Laptop-1')
    setActivePanelPortal(PANEL_PORTALS.SUPPORT)
    openPanel(2, 'request', 'REQ-2')
    return Promise.resolve().then(() => {
      const tech = JSON.parse(sessionStorage.getItem('detail-split-view:panels:technician'))
      const portal = JSON.parse(sessionStorage.getItem('detail-split-view:panels:support-portal'))
      expect(tech.openPanels.map((p) => p.moduleName)).toEqual(['asset'])
      expect(portal.openPanels.map((p) => p.moduleName)).toEqual(['request'])
    })
  })

  it('ignores an unknown portal', () => {
    setActivePanelPortal('nope')
    expect(getActivePanelPortal()).toBe(PANEL_PORTALS.TECHNICIAN)
  })
})

describe('open panel cap', () => {
  const { openPanels, activeTabId, openPanel, closeAll } = useOpenPanels()

  beforeEach(() => closeAll())

  it('refuses a new record past the cap and leaves the active tab alone', () => {
    for (let i = 1; i <= MAX_OPEN_PANELS; i++) expect(openPanel(i, 'request')).toBe(true)
    expect(openPanel(MAX_OPEN_PANELS + 1, 'request')).toBe(false)
    expect(openPanels.value).toHaveLength(MAX_OPEN_PANELS)
    expect(activeTabId.value).toBe(`request-${MAX_OPEN_PANELS}`)
  })

  it('still re-activates an already-open record at the cap', () => {
    for (let i = 1; i <= MAX_OPEN_PANELS; i++) openPanel(i, 'request')
    expect(openPanel(1, 'request')).toBe(true)
    expect(activeTabId.value).toBe('request-1')
  })

  it('caps the cap at 15', () => {
    expect(MAX_OPEN_PANELS).toBe(15)
  })
})

// A fresh module instance reads sessionStorage on import, so the restore path
// needs its own copy of the module.
describe('restoring a persisted session', () => {
  afterEach(() => {
    sessionStorage.clear()
    vi.resetModules()
  })

  const panels = (n, moduleName) => Array.from({ length: n }, (_, i) => ({ id: i + 1, moduleName }))

  it('restores at most MAX_OPEN_PANELS tabs per portal and keeps the portals apart', async () => {
    sessionStorage.setItem(
      'detail-split-view:panels:technician',
      JSON.stringify({ openPanels: panels(20, 'request'), activeTabId: 'request-20' })
    )
    sessionStorage.setItem(
      'detail-split-view:panels:support-portal',
      JSON.stringify({ openPanels: panels(2, 'request'), activeTabId: 'request-2' })
    )
    vi.resetModules()
    const mod = await import('../useOpenPanels')
    const { openPanels, activeTabId } = mod.useOpenPanels()

    expect(openPanels.value).toHaveLength(mod.MAX_OPEN_PANELS)
    // The persisted active tab was dropped by the cap; the last kept one stands in.
    expect(activeTabId.value).toBe(`request-${mod.MAX_OPEN_PANELS}`)

    mod.setActivePanelPortal(mod.PANEL_PORTALS.SUPPORT)
    expect(openPanels.value).toHaveLength(2)
    expect(activeTabId.value).toBe('request-2')
  })

  it('starts a portal empty when only the other portal was persisted', async () => {
    sessionStorage.setItem(
      'detail-split-view:panels:support-portal',
      JSON.stringify({ openPanels: panels(1, 'request'), activeTabId: 'request-1' })
    )
    vi.resetModules()
    const mod = await import('../useOpenPanels')
    const { openPanels, activeTabId } = mod.useOpenPanels()
    expect(openPanels.value).toEqual([])
    expect(activeTabId.value).toBeNull()
  })
})
