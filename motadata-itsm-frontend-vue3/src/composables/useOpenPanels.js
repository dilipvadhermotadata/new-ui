import { ref, computed, watch } from 'vue'
import myApprovalConfig from '@/modules/my-approval/config'

// The technician portal and the requester (support) portal are two workspaces:
// different layouts, permissions and detail components, and REQ-1 is a panel in
// both. Each keeps its own tab set so neither can show the other's tabs or
// render a record through the other portal's component.
export const PANEL_PORTALS = Object.freeze({
  TECHNICIAN: 'technician',
  SUPPORT: 'support-portal',
})

// The layout IS the workspace: App.vue picks it from the merged route meta.
export function panelPortalForRoute(route) {
  return route?.meta?.layout === 'SupportPortalLayout'
    ? PANEL_PORTALS.SUPPORT
    : PANEL_PORTALS.TECHNICIAN
}

// Persist each portal's open-panel session so a hard refresh restores its tabs
// (and which is active). sessionStorage, not localStorage: the panel stack is a
// per-tab working set — it should survive a refresh of THIS tab but not
// resurrect in a brand-new tab or after the browser is closed.
const STORAGE_KEY = 'detail-split-view:panels'

// Cap per portal. Beyond this the tab strip is all overflow and every extra
// KeepAlive-cached detail costs memory; openPanel refuses and the caller tells
// the user to close one.
export const MAX_OPEN_PANELS = 15

function storageKeyFor(portal) {
  return `${STORAGE_KEY}:${portal}`
}

function readPersistedSession(portal) {
  // Only restore well-formed entries.
  try {
    const parsed = JSON.parse(sessionStorage.getItem(storageKeyFor(portal)) || 'null')
    const panels = (parsed?.openPanels || [])
      .filter((p) => p && typeof p.id === 'number' && typeof p.moduleName === 'string')
      .slice(0, MAX_OPEN_PANELS)
    const keys = panels.map((p) => `${p.moduleName}-${p.id}`)
    const active = keys.includes(parsed?.activeTabId)
      ? parsed.activeTabId
      : keys[keys.length - 1] || null
    return { openPanels: panels, activeTabId: active }
  } catch {
    return { openPanels: [], activeTabId: null }
  }
}

// One store per portal, module-level singletons shared across the app. They
// back the persistent split-view detail panel each layout mounts once, so open
// panels survive navigation between any two list pages (and, via the storage
// below, a hard refresh).
function createPortalStore(portal) {
  const restored = readPersistedSession(portal)
  const openPanels = ref(restored.openPanels)
  // { id: Number, moduleName: String, name: String|null, subject: String|null,
  //   meta: { entries: [{ key, label, prefix?, color?, user? }],
  //           note?: { label, color? } } | null }
  //
  // `meta` is pre-resolved display text, not ids: status and priority lists are
  // per-module (requestStatus, changeStatus, assetStatus…), so a generic panel
  // shell can't look them up. Whichever detail view already has them resolved
  // publishes them through setPanelName (usually via usePanelTabInfo), and
  // modules with nothing to say simply never set it.
  const activeTabId = ref(restored.activeTabId)

  // Remembers each record's tab label (displayId + subject) once its detail has
  // loaded, keyed by panelKey. Walking prev/next back to a KeepAlive-cached
  // record reuses this instead of showing a stuck loader — the cached detail
  // never re-fetches, so it never re-reports its name. Session-scoped, not
  // persisted: after a refresh the details load fresh and refill it.
  const panelMeta = new Map()
  const pendingPanelTabs = new Map()

  // App-lifetime writer (the store is a singleton, so the watcher lives as long
  // as the app). Clears the key when nothing is open so a refresh on an empty
  // working set lands clean.
  watch(
    [openPanels, activeTabId],
    () => {
      try {
        if (!openPanels.value.length) {
          sessionStorage.removeItem(storageKeyFor(portal))
          return
        }
        sessionStorage.setItem(
          storageKeyFor(portal),
          JSON.stringify({ openPanels: openPanels.value, activeTabId: activeTabId.value })
        )
      } catch {
        /* storage full / unavailable — non-fatal, panels just won't survive refresh */
      }
    },
    { deep: true }
  )

  return { openPanels, activeTabId, panelMeta, pendingPanelTabs }
}

const stores = Object.fromEntries(
  Object.values(PANEL_PORTALS).map((portal) => [portal, createPortalStore(portal)])
)

// Which portal's store the composable operates on. The split view sets it from
// its route when a layout mounts; everything inside that layout then reads and
// writes that portal's tabs only.
const activePortal = ref(PANEL_PORTALS.TECHNICIAN)

export function setActivePanelPortal(portal) {
  if (stores[portal]) activePortal.value = portal
}

export function getActivePanelPortal() {
  return activePortal.value
}

// An approval opens the record it approves, so its tab carries the same id and
// subject as that record's own tab; the approval icon is what tells them apart.
export const APPROVAL_PANEL_ICON = 'my-approval'

export const isApprovalPanel = (panel) => panel?.moduleName === myApprovalConfig.name

// Resource ids are per-module sequences (e.g. CHG-1 and REL-1, or a Change
// and an Asset, can all have id: 1), so `id` alone can't identify an open
// tab — every lookup/compare here keys off this composite instead.
function panelKey(id, moduleName) {
  return `${moduleName}-${id}`
}

export function useOpenPanels() {
  const store = () => stores[activePortal.value]
  // Proxies, not the refs themselves: a consumer that destructured these once
  // keeps following whichever portal is active.
  const openPanels = computed({
    get: () => store().openPanels.value,
    set: (v) => (store().openPanels.value = v),
  })
  const activeTabId = computed({
    get: () => store().activeTabId.value,
    set: (v) => (store().activeTabId.value = v),
  })
  const panelMeta = () => store().panelMeta
  const pendingPanelTabs = () => store().pendingPanelTabs

  function setPendingPanelTab(id, moduleName, tabId) {
    if (!tabId) return
    pendingPanelTabs().set(panelKey(id, moduleName), tabId)
  }

  function consumePendingPanelTab(id, moduleName) {
    const key = panelKey(id, moduleName)
    const tabId = pendingPanelTabs().get(key)
    if (tabId) pendingPanelTabs().delete(key)
    return tabId
  }

  // Returns false when the cap is hit and nothing was opened; re-activating an
  // already-open tab always succeeds.
  function openPanel(id, moduleName, name, routeName) {
    const key = panelKey(id, moduleName)
    const meta = panelMeta().get(key)
    const existing = openPanels.value.find((p) => panelKey(p.id, p.moduleName) === key)
    if (!existing) {
      if (openPanels.value.length >= MAX_OPEN_PANELS) return false
      openPanels.value.push({
        id,
        moduleName,
        name: name || meta?.name || null,
        subject: meta?.subject || null,
        meta: meta?.meta || null,
        // Lets the pane resolve its detail component/init by route, so any
        // typeParam sub-type (computer/cmdb) works without enumerating each.
        routeName: routeName || null,
      })
    } else {
      if (name && !existing.name) existing.name = name
      if (routeName && !existing.routeName) existing.routeName = routeName
    }
    activeTabId.value = key
    return true
  }

  // `meta` left undefined means "not my business" and keeps whatever is already
  // stored — a module's detail.vue labels the tab as soon as the record lands,
  // and its richer view fills the hover card in afterwards; neither should wipe
  // the other. Pass null to clear it deliberately.
  function setPanelName(id, moduleName, name, subject = null, meta) {
    const key = panelKey(id, moduleName)
    const cached = panelMeta().get(key)
    const nextMeta = meta === undefined ? cached?.meta || null : meta
    panelMeta().set(key, { name, subject, meta: nextMeta })
    const idx = openPanels.value.findIndex((p) => panelKey(p.id, p.moduleName) === key)
    if (idx < 0) return
    const p = openPanels.value[idx]
    // The splice replaces the panel object, which remounts nothing but does
    // re-render the tab — only do it when something actually changed.
    const metaChanged = JSON.stringify(p.meta || null) !== JSON.stringify(nextMeta)
    if (p.name !== name || p.subject !== subject || metaChanged) {
      openPanels.value.splice(idx, 1, { ...p, name, subject, meta: nextMeta })
    }
  }

  function closePanel(id, moduleName) {
    const key = panelKey(id, moduleName)
    pendingPanelTabs().delete(key)
    const idx = openPanels.value.findIndex((p) => panelKey(p.id, p.moduleName) === key)
    if (idx >= 0) {
      openPanels.value.splice(idx, 1)
      if (activeTabId.value === key) {
        const prev = openPanels.value[idx - 1]
        const fallback = prev || openPanels.value[0]
        activeTabId.value = fallback ? panelKey(fallback.id, fallback.moduleName) : null
      }
    }
  }

  function setActiveTab(id, moduleName) {
    activeTabId.value = panelKey(id, moduleName)
  }

  // Point an open tab at a different record of the SAME module, in place — used
  // by the panel's prev/next to walk the list without spawning tabs. The tab
  // keeps its slot; its name resets so the new record's title loads fresh. If
  // that record already has its own tab, just activate that instead of duping.
  function navigatePanel(id, moduleName, newId) {
    const idx = openPanels.value.findIndex(
      (p) => panelKey(p.id, p.moduleName) === panelKey(id, moduleName)
    )
    if (idx < 0) return
    const routeName = openPanels.value[idx].routeName || null
    const newKey = panelKey(newId, moduleName)
    const dupIdx = openPanels.value.findIndex((p) => panelKey(p.id, p.moduleName) === newKey)
    if (dupIdx >= 0 && dupIdx !== idx) {
      activeTabId.value = newKey
      return
    }
    // Seed the label from the cache so a previously-loaded (KeepAlive-cached)
    // record shows instantly; a fresh one stays null until its detail loads.
    // routeName carries over — prev/next stays within the same module/route.
    const meta = panelMeta().get(newKey)
    openPanels.value.splice(idx, 1, {
      id: newId,
      moduleName,
      name: meta?.name || null,
      subject: meta?.subject || null,
      meta: meta?.meta || null,
      routeName,
    })
    activeTabId.value = newKey
  }

  function closeAll() {
    pendingPanelTabs().clear()
    openPanels.value.splice(0)
    activeTabId.value = null
    panelMeta().clear()
  }

  return {
    openPanels,
    activeTabId,
    openPanel,
    closePanel,
    setActiveTab,
    navigatePanel,
    setPanelName,
    setPendingPanelTab,
    consumePendingPanelTab,
    closeAll,
    panelKey,
  }
}
