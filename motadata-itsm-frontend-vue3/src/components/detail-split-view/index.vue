<template>
  <div class="dsv-root">
    <!-- LEFT: whatever the current route renders. Never resized — the panel is
         an overlay on top of it, so the list keeps its full width underneath. -->
    <div class="dsv-list-col">
      <slot name="list" />
    </div>

    <!-- RIGHT: the detail overlay (only when panels open, on a list route, and
         not minimized) -->
    <template v-if="panelsVisible && !panelMinimized">
      <!-- Teleported to <body> so the fixed overlay escapes any ancestor
           (FlotoScrollView / PerfectScrollbar, layout wrappers) that establishes
           a containing block for fixed descendants — otherwise `top: 0` anchors
           below the app header instead of the viewport. --app-rail-width is
           published on :root (main.vue) so the maximized left edge still tracks
           the rail. -->
      <Teleport to="body">
        <!-- Detail overlay. Fixed to the viewport so it spans full height and
           sits above the app header, leaving only the nav rail visible —
           --app-rail-width tracks the rail's collapsed/pinned width.
           Maximized pins the left edge to the rail; otherwise the panel is a
           right-anchored overlay whose width the handle below drags. -->
        <div
          class="dsv-detail-col"
          :class="{ 'dsv-detail-maximized': panelMaximized }"
          :style="panelMaximized ? {} : { width: panelWidth + 'px' }"
        >
          <!-- Drag handle — rides the panel's own left edge, so it must live
             inside the fixed overlay rather than beside it in flow. Kept mounted
             even when maximized: dragging it there shrinks the panel back out of
             maximized into the resizable overlay (see onResizeStart). -->
          <ResizeHandle class="dsv-resize-handle" @resize-start="onResizeStart" />
          <!-- Tab bar: fixed-width tabs, as many as the strip fits, the rest
               behind "More (n)" (tab-overflow.js). Measured by the observer
               below, so full and small views each show their own count. -->
          <div class="dsv-tab-bar">
            <div ref="tabStripEl" class="dsv-tab-strip">
              <!-- The tab truncates at 170px, so hovering it is the only way to
                   read the full subject and the record's current state. -->
              <!-- 320 rather than the card default: three chips with a prefixed
                   type ("Type Windows Desktop") sit on one line, as the strip
                   below them has the room. -->
              <HoverCard
                v-for="panel in visibleTabs"
                :key="panelKey(panel.id, panel.moduleName)"
                placement="bottom"
                :mouse-enter-delay="0.4"
                :max-width="320"
              >
                <template #trigger>
                  <button
                    class="dsv-tab"
                    :class="{
                      'dsv-tab--active': activeTabId === panelKey(panel.id, panel.moduleName),
                    }"
                    @click="setActiveTab(panel.id, panel.moduleName)"
                  >
                    <template v-if="panel.name">
                      <MIcon
                        v-if="isApprovalPanel(panel)"
                        :name="APPROVAL_PANEL_ICON"
                        size="md"
                        class="dsv-tab-approval shrink-0"
                        :aria-label="t('approval')"
                      />
                      <!-- A report is named, not numbered: with no subject the name must truncate. -->
                      <span
                        class="dsv-tab-id"
                        :class="{ 'flex-1 min-w-0 truncate': !panel.subject }"
                      >
                        {{ panel.name }}
                      </span>
                      <span v-if="panel.subject" class="dsv-tab-subject">{{ panel.subject }}</span>
                    </template>
                    <span v-else class="dsv-tab-id-loader" />
                    <MTooltip :title="t('close_tab')">
                      <template #trigger>
                        <span
                          class="dsv-tab-close"
                          @click.stop="closePanel(panel.id, panel.moduleName)"
                        >
                          <MIcon name="lucide-x" size="sm" />
                        </span>
                      </template>
                    </MTooltip>
                  </button>
                </template>
                <template #content>
                  <PanelTabTooltip :panel="panel" :to="panelDetailRoute(panel)" />
                </template>
              </HoverCard>

              <!-- Overflow. A popover rather than MDropdown: its content slot
                   hands back `hide`, so picking a row can close the menu. -->
              <MPopover
                v-if="overflowTabs.length"
                placement="bottomRight"
                overlay-class-name="dsv-more-menu"
                :get-popup-container="getPanelContainer"
                @show="moreOpen = true"
                @hide="moreOpen = false"
              >
                <template #trigger>
                  <button class="dsv-more" :class="{ 'dsv-more--active': overflowHasActive }">
                    {{ t('more_count', { count: overflowTabs.length }) }}
                    <MIcon
                      name="lucide-chevron-down"
                      size="sm"
                      :rotate="moreOpen ? '180' : undefined"
                    />
                  </button>
                </template>
                <template #content="{ hide }">
                  <FlotoScrollView class="dsv-more-list" suppress-x>
                    <PanelListItem
                      v-for="panel in overflowTabs"
                      :key="panelKey(panel.id, panel.moduleName)"
                      :panel="panel"
                      :active="activeTabId === panelKey(panel.id, panel.moduleName)"
                      closable
                      @select="selectFromMenu(panel, hide)"
                      @close="closePanel(panel.id, panel.moduleName)"
                    />
                  </FlotoScrollView>
                </template>
              </MPopover>
            </div>

            <!-- Window controls -->
            <div class="dsv-win-controls">
              <MTooltip :title="t('minimize')">
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="transparent"
                    :shadow="false"
                    @click="panelMinimized = true"
                  >
                    <MIcon name="lucide-minus" size="md" />
                  </MButton>
                </template>
              </MTooltip>
              <MTooltip :title="panelMaximized ? t('restore') : t('maximize')">
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="transparent"
                    :shadow="false"
                    @click="panelMaximized = !panelMaximized"
                  >
                    <!-- Window-control pair, matching the prototype: a plain
                         square to go full view, overlapping windows to come
                         back down. -->
                    <MIcon
                      :name="panelMaximized ? 'lucide-window-restore' : 'lucide-square'"
                      :size="panelMaximized ? 'md' : 'sm'"
                    />
                  </MButton>
                </template>
              </MTooltip>
              <MTooltip :title="t('close')">
                <template #trigger>
                  <MButton
                    shape="circle"
                    variant="transparent"
                    :shadow="false"
                    class="dsv-win-close"
                    @click="closeAll"
                  >
                    <MIcon name="lucide-x" size="md" />
                  </MButton>
                </template>
              </MTooltip>
            </div>
          </div>

          <!-- Active panel content — KeepAlive caches up to 8 mounted trees (LRU) -->
          <div class="dsv-detail-body">
            <KeepAlive :max="8">
              <DetailPane
                v-if="activePanel"
                :key="panelKey(activePanel.id, activePanel.moduleName)"
                :panel="activePanel"
              />
            </KeepAlive>
          </div>
        </div>
      </Teleport>
    </template>

    <!-- Minimized: one "Open items" tab with a count, parked mid-height on the
         right edge, matching the prototype. Clicking it restores the panel;
         hovering lists every open record, and picking one restores to it. -->
    <Teleport v-if="panelsVisible && panelMinimized" to="body">
      <div class="dsv-rail">
        <MPopover
          trigger="hover"
          placement="left"
          overlay-class-name="dsv-rail-menu"
          :mouse-enter-delay="0"
          :mouse-leave-delay="0.15"
        >
          <template #trigger>
            <button
              class="dsv-rail-tab group"
              :aria-label="t('restore_panel')"
              @click="panelMinimized = false"
            >
              <MIcon name="lucide-chevron-left" size="sm" class="dsv-rail-chevron" />
              <span class="dsv-rail-count">{{ openPanels.length }}</span>
              <span class="dsv-rail-label">{{ t('open_items') }}</span>
            </button>
          </template>
          <template #content>
            <div class="dsv-rail-menu-title">{{ t('open_items') }}</div>
            <FlotoScrollView class="dsv-rail-list" suppress-x>
              <PanelListItem
                v-for="panel in openPanels"
                :key="panelKey(panel.id, panel.moduleName)"
                :panel="panel"
                :active="activeTabId === panelKey(panel.id, panel.moduleName)"
                pill
                dense
                @select="restoreAndActivate(panel)"
              />
            </FlotoScrollView>
          </template>
        </MPopover>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { useScopedShortcuts } from '@/composables/keyboard/shortcuts.js'
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import {
  useOpenPanels,
  isApprovalPanel,
  APPROVAL_PANEL_ICON,
  panelPortalForRoute,
  setActivePanelPortal,
  MAX_OPEN_PANELS,
} from '@/composables/useOpenPanels'
import { useNotifications } from '@/composables/useNotifications'
import { useSplitPane } from '@/modules/ticket/composables/useSplitPane'
import {
  resolvePanelRoute,
  resolveListRoute,
  isPanelListRoute,
  panelDetailRoute,
} from '@/composables/panel-modules-registry'
import DetailPane from './detail-pane.vue'
import PanelTabTooltip from './panel-tab-tooltip.vue'
import PanelListItem from './panel-list-item.vue'
import { visibleTabCount, splitTabs } from './tab-overflow'
import HoverCard from '@/components/hover-card.vue'
import ResizeHandle from '@/components/resize-handle.vue'

defineOptions({ name: 'DetailSplitView' })

const { t } = useI18n()

const router = useRouter()
const route = useRoute()
// Each layout mounts its own split view, so the portal is fixed for this
// instance's lifetime; set it before anything in the layout reads the panels.
const portal = panelPortalForRoute(route)
setActivePanelPortal(portal)
const {
  openPanels,
  activeTabId,
  closePanel,
  setActiveTab,
  closeAll,
  openPanel,
  setPendingPanelTab,
  panelKey,
} = useOpenPanels()
const { panelWidth, panelMinimized, panelMaximized, startResize, reset } = useSplitPane(
  undefined,
  portal
)

const hasPanels = computed(() => openPanels.value.length > 0)

const { infoNotification } = useNotifications()
// openPanel refuses past MAX_OPEN_PANELS; the navigation is still swallowed so
// the record does not fall through to a full-page detail.
function openPanelOrNotify(...args) {
  const opened = openPanel(...args)
  if (!opened) {
    infoNotification({
      message: t('open_items'),
      description: t('max_open_panels_reached', { count: MAX_OPEN_PANELS }),
    })
  }
  return opened
}

// The master–detail split only makes sense over one of the module LISTS that own
// a panel detail route (ticket, asset, contract, purchase — see PANEL_LIST_ROUTES).
// A route merely being dotless is NOT enough: dashboard/home/reports are dotless
// too and must never show a persisted panel over them. Panels are only HIDDEN off
// these lists, never closed — they reappear when one of those lists is next shown.
const onListRoute = computed(() => isPanelListRoute(route.name))

// Panels render only when there are open panels AND we're on a list route.
const panelsVisible = computed(() => hasPanels.value && onListRoute.value)
const toggleFullView = () => {
  if (panelMinimized.value) panelMinimized.value = false
  else panelMaximized.value = !panelMaximized.value
}

// Claimed whenever a panel exists, minimized or not: unclaimed, the browser
// takes Alt+F for its own menu.
const hasVisiblePanel = () => panelsVisible.value

useScopedShortcuts('detail-panel', {
  minimize_restore_drawer: {
    run: () => (panelMinimized.value = !panelMinimized.value),
    available: hasVisiblePanel,
  },
  toggle_small_full_view: { run: toggleFullView, available: hasVisiblePanel },
})

const activePanel = computed(() =>
  openPanels.value.find((p) => panelKey(p.id, p.moduleName) === activeTabId.value)
)

// ── Tab overflow ──
// The strip is measured, not counted: as many 170px tabs as fit, the rest
// behind "More (n)". Re-measured on panel drag, maximize/restore and window
// resize by the observer; on open/close by the tab count in the computed.
const tabStripEl = ref(null)
const stripWidth = ref(0)
let stripObserver = null
watch(tabStripEl, (el) => {
  stripObserver?.disconnect()
  stripObserver = null
  if (!el) return
  stripWidth.value = el.clientWidth
  // jsdom has no ResizeObserver; there the initial measure (0 → all tabs) stands.
  if (typeof ResizeObserver === 'undefined') return
  stripObserver = new ResizeObserver(() => {
    stripWidth.value = el.clientWidth
  })
  stripObserver.observe(el)
})
onBeforeUnmount(() => stripObserver?.disconnect())

const tabSplit = computed(() =>
  splitTabs(
    openPanels.value,
    activeTabId.value,
    visibleTabCount(stripWidth.value, openPanels.value.length),
    (p) => panelKey(p.id, p.moduleName)
  )
)
const visibleTabs = computed(() => tabSplit.value.visible)
const overflowTabs = computed(() => tabSplit.value.overflow)
const overflowHasActive = computed(() =>
  overflowTabs.value.some((p) => panelKey(p.id, p.moduleName) === activeTabId.value)
)
const moreOpen = ref(false)
// Inside the fixed panel, so the menu scrolls and stacks with it rather than
// landing under the overlay's own z-index.
const getPanelContainer = () => tabStripEl.value?.closest('.dsv-detail-col') || document.body

function selectFromMenu(panel, hide) {
  setActiveTab(panel.id, panel.moduleName)
  hide?.()
}

// Named handler, not an inline "a = x; b()" template expression — Prettier
// reformats a multi-statement inline handler across lines without keeping
// the semicolon, which breaks Vue's template compiler (confirmed: silent in
// dev, but a hard production build failure).
function restoreAndActivate(panel) {
  panelMinimized.value = false
  setActiveTab(panel.id, panel.moduleName)
}

// The handle stays mounted while maximized so it can be dragged. Dragging from
// maximized peels the panel back into the resizable overlay with its edge already
// under the cursor (seed ≈ full width so there's no flash to the old windowed
// width), then resizes position-based so a little drag shrinks it a little
// instead of snapping straight to the small split.
function onResizeStart(e) {
  if (panelMaximized.value) {
    panelWidth.value = window.innerWidth - e.clientX
    panelMaximized.value = false
    startResize(e, true)
  } else {
    startResize(e)
  }
}

// Reset panel state when all panels are closed
watch(hasPanels, (has) => {
  if (!has) reset()
})

// Opening or switching to a record is an explicit request to look at it, so it
// must never land in the collapsed rail. Without this, clicking a row while the
// panel was minimized appeared to do nothing — the record opened, but stayed
// hidden behind the strip. Keyed on activeTabId, not hasPanels, so it also
// fires when a panel is already open (0 -> 1 is not the only case).
// The Minimize button is unaffected: it changes no tab.
watch(activeTabId, (id) => {
  if (id) panelMinimized.value = false
})

// Set for the two list arrivals the app causes ITSELF — opening a panel from
// off-list, and the cold-load redirect below. Both land on a list route a
// moment after a panel opens, which the watcher underneath would otherwise read
// as the user switching lists and collapse the panel they just opened.
let suppressAutoMinimize = false

// Arriving at a list with panels already open hands the list back to the user:
// the panel collapses to its rail rather than covering a list it has nothing to
// do with. Nothing is closed, and restoring brings it back at whatever
// full/half view it was left at (useSplitPane persists that).
// Keyed on `path`, not `name`: Requests and Problems are both the `ticket`
// route and differ only by the `ticketType` param, as Asset sub-types do by
// `assetType` — watching the name would miss every switch between them. Path
// also excludes the query, so filtering, sorting and paging a list (which only
// ever rewrite the query) leave the panel alone.
watch(
  () => route.path,
  () => {
    if (suppressAutoMinimize) {
      suppressAutoMinimize = false
      return
    }
    // Opening a panel from the list you're already on cancels its navigation,
    // so the path never changes and this never runs for that case.
    if (!hasPanels.value) return
    if (isPanelListRoute(route.name)) panelMinimized.value = true
  }
)

// Intercept navigation to any route registered in panel-modules-registry —
// covers ticket, asset, and every future module wired into PANEL_MODULES —
// and open it in this panel instead of navigating away. Installed once here
// (mounted for the whole logged-in session) rather than per list page, so
// it applies no matter which module's list page triggered the navigation.
let removeRouterGuard = null
onMounted(() => {
  removeRouterGuard = router.beforeEach((to, from) => {
    // A detail route of the OTHER portal is a layout switch, not a panel open:
    // let it through so that portal's own split view mounts and lands it.
    if (panelPortalForRoute(to) !== portal) return
    const resolved = resolvePanelRoute(to)
    if (!resolved) return
    // typeof NaN === 'number', so a bad id passes useOpenPanels' restore filter
    // and becomes a ghost tab; let the route's own 404 handling take it.
    const panelId = Number(to.params.id)
    if (!Number.isFinite(panelId)) return
    if (!openPanelOrNotify(panelId, resolved.moduleName, undefined, resolved.routeName)) {
      return false
    }
    // The activeTabId watcher can't restore a re-click on the already-active
    // record (the id doesn't change), so un-minimize here explicitly.
    panelMinimized.value = false
    // Lift a record-scoped ?activeTab off the URL and pin it to this panel
    // before the query is dropped by the list redirect below — the panel has no
    // route of its own to read it from later.
    setPendingPanelTab(panelId, resolved.moduleName, to.query.activeTab)
    // Cancelling the navigation (panel opens beside the current view) is only
    // right when we're ALREADY on a panel list route, where the panel is
    // actually shown. Coming from a form/detail action route, the dashboard, or
    // a cold load with nothing behind it, staying put would open the panel
    // invisibly behind that view and look like nothing happened — so redirect to
    // the module's list, where the panel is visible.
    if (!from.matched.length || !isPanelListRoute(from.name)) {
      const listRoute = resolveListRoute(to)
      // Only flag when a navigation actually follows — flagging on the `false`
      // branch would leave it set and swallow the next real list switch.
      if (listRoute) {
        suppressAutoMinimize = true
        return listRoute
      }
      return false
    }
    return false
  })

  // The first navigation of a hard load resolves before this component exists,
  // so the guard above never runs for it — a deep link or a refresh on a detail
  // URL would otherwise render that detail full-width in the list column, with
  // no list and no panel tabs. Re-route it here, after restoring any panels the
  // session already had open.
  const landing = router.currentRoute.value
  const landingPanel = resolvePanelRoute(landing)
  if (landingPanel) {
    const opened = openPanelOrNotify(
      Number(landing.params.id),
      landingPanel.moduleName,
      undefined,
      landingPanel.routeName
    )
    // Arrived straight at a detail URL (external link, new tab, or refresh) —
    // there's no list the user navigated from, so show it full-screen rather
    // than as a windowed overlay. They can un-maximize by dragging the edge.
    if (opened) panelMaximized.value = true
    // A persisted minimized state must not hide the record this URL asked for.
    if (opened) panelMinimized.value = false
    setPendingPanelTab(Number(landing.params.id), landingPanel.moduleName, landing.query.activeTab)
    const listRoute = resolveListRoute(landing)
    if (listRoute) {
      // This redirect is the app putting a list back UNDER the panel, not the
      // user switching lists — it must not collapse the panel it just opened.
      suppressAutoMinimize = true
      router.replace(listRoute)
    }
  }
})

onBeforeUnmount(() => {
  if (removeRouterGuard) removeRouterGuard()
})
</script>

<style scoped>
/* ── Root container ───────────────────────────────── */
.dsv-root {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

/* ── List column ──────────────────────────────────── */
/* Always full width. The panel overlays it rather than sitting beside it, so
   opening a ticket must not reflow or re-measure the list underneath. */
.dsv-list-col {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}

/* ── Vertical resize handle ───────────────────────── */
/* Sizing/hover styling lives in the shared ResizeHandle component now. The 10px
   grab strip is shifted left by half its width so it STRADDLES the panel's start
   edge — its centered line and grip pill land ON the list↔panel boundary, fully
   visible, instead of 5px inside it (which read as a misaligned, clipped grip).
   Depends on .dsv-detail-col not clipping its left overflow. */
.dsv-resize-handle {
  position: absolute;
  left: -5px;
  top: 0;
  bottom: 0;
  z-index: 10;
}

/* ── Detail overlay ───────────────────────────────── */
/* No border-left here — the ResizeHandle inside this panel draws that boundary
   line itself (highlighting on hover rather than sitting beside a second,
   separate line). When maximized the panel butts against the nav rail; the
   handle stays on its left edge there so it can be dragged back down to the
   resizable size (see onResizeStart).

   Fixed to the VIEWPORT: the panel spans the full window height and sits above
   the app header, as the reference does — only the nav rail stays visible. The
   list underneath keeps its full width and is simply covered, never resized.
   Anchored right; `width` comes from the inline style the handle drags.

   The template teleports this to <body> rather than relying on the ancestor
   chain staying free of containing blocks for fixed descendants — a
   `transform`, `filter`, `perspective`, `will-change` or `contain` anywhere up
   MLayout → FlotoScrollView → MLayoutContent → .dsv-root would otherwise
   silently re-anchor the panel to that element and it would stop covering the
   header. Because a teleported node no longer inherits from
   .mainLayoutContent, --app-rail-width is published on :root by main.vue. */
.dsv-detail-col {
  position: fixed;
  top: 0;
  right: 0;
  /* Stops where the list does — just above the collapsed collaboration bar —
     rather than running to the viewport bottom under it. Published on :root by
     main.vue (0 when there's no chat bar). */
  bottom: var(--app-content-bottom, 0px);
  min-width: 0;
  display: flex;
  flex-direction: column;
  /* Not `hidden`: the resize handle straddles the left edge and must not be
     clipped there. The tab bar and body clip their own content (both have their
     own overflow), so nothing else bleeds out of the panel. */
  overflow: visible;
  background: var(--page-background-color);
  /* Above the app header (z-index 1 in main.vue) and its sticky children,
     below Ant's modal/drawer layer (1000+) so dialogs opened from inside the
     panel still land on top of it. */
  z-index: 900;
  box-shadow: -4px 0 16px rgb(0 0 0 / 12%);
}

/* Maximized: left edge butts against the nav rail, so the panel covers
   everything except it. --app-rail-width is published by main.vue and tracks
   the rail's collapsed (54px) vs pinned (170px) width. */
.dsv-detail-maximized {
  left: var(--app-rail-width, 54px);
  width: auto !important;
}

/* ── Tab bar ──────────────────────────────────────── */
/* Reference: a #f9fafb strip with a hairline below; tabs 170px wide, the
   overflow button after the last tab and the window controls at the far end. */
.dsv-tab-bar {
  display: flex;
  align-items: stretch;
  flex-shrink: 0;
  background: var(--detail-surface);
  border-bottom: 1px solid var(--border-color);
}

/* Tabs sit centred at their own 34px height inside the 36px strip, as the
   reference has them, rather than stretching to it. */
.dsv-tab-strip {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  overflow: hidden;
}

.dsv-tab {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  width: 170px;
  padding: 8px 16px;
  border: none;
  border-right: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  /* A button centres its content; the subject must hug the id instead. */
  text-align: left;
  /* 16px line on 12px type: with the 8px padding and 2px underline that is the
     reference's 34px tab, sitting centred in the 36px strip. */
  line-height: 16px;
  color: var(--detail-text-secondary);
  position: relative;
  transition: background 0.12s;
}

.dsv-tab:hover {
  background: color-mix(in srgb, var(--page-background-color) 50%, transparent);
}

/* Only the active tab carries the underline, so it alone is 36px tall. */
.dsv-tab--active {
  background: var(--page-background-color);
  border-bottom: 2px solid var(--primary);
}

/* Shrinkable: a long prefixed id (HAWA20260821-00812783) outgrew the 170px tab and
   pushed the close button past its edge. The subject's 0 basis still yields first. */
.dsv-tab-id {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--detail-text-secondary);
}

/* Follows the id's colour: grey, primary on the active tab. */
.dsv-tab-approval {
  color: var(--detail-text-secondary);
}

.dsv-tab--active .dsv-tab-approval,
.dsv-tab--active .dsv-tab-id {
  color: var(--primary);
}

.dsv-tab-subject {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: var(--text-sm);
  color: var(--detail-text);
}

.dsv-tab-id-loader {
  flex: 1;
  height: 10px;
  width: 52px;
  border-radius: 4px;
  background: linear-gradient(
    90deg,
    var(--border-color) 25%,
    var(--neutral-lighter) 50%,
    var(--border-color) 75%
  );
  background-size: 200% 100%;
  animation: dsv-shimmer 1.2s infinite;
}

@keyframes dsv-shimmer {
  0% {
    background-position: 200% 0;
  }
  100% {
    background-position: -200% 0;
  }
}

.dsv-tab-close {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  padding: 2px;
  border-radius: 4px;
  color: var(--detail-text-secondary);
  cursor: pointer;
  transition: background 0.12s;
}

.dsv-tab-close:hover {
  background: var(--border-color);
}

/* "More (n)" — primary while the active tab is folded behind it. */
.dsv-more {
  display: flex;
  align-items: center;
  gap: 4px;
  flex-shrink: 0;
  padding: 8px 12px;
  border: none;
  border-right: 1px solid var(--border-color);
  background: transparent;
  cursor: pointer;
  white-space: nowrap;
  font-size: var(--text-body);
  font-weight: 500;
  color: var(--detail-text-secondary);
  transition: color 0.12s;
}

.dsv-more:hover {
  color: var(--detail-text);
}

.dsv-more--active {
  color: var(--primary);
}

/* Reference: 260px minimum, 340px tall scroller. The cap is ours — the
   reference lets a long subject stretch the menu; rows truncate instead.
   FlotoScrollView (PerfectScrollbar) owns the overflow; it needs the
   positioned box and the height limit, nothing else. */
.dsv-more-list {
  position: relative;
  min-width: 260px;
  max-width: 360px;
  max-height: 340px;
  padding: 4px 0;
}

/* Window controls */
/* No size overrides here on purpose: these are plain standard icon buttons, and
   buttons.less already sizes them (@btn-height / .button-neutral-lighter). */
.dsv-win-controls {
  margin-left: auto;
  display: flex;
  align-items: center;
  padding: 0 2px;
  flex-shrink: 0;
  border-left: 1px solid var(--border-color);
}

.dsv-win-close:deep(.ant-btn):hover {
  background: var(--danger-light-bg, rgba(220, 38, 38, 0.15)) !important;
  color: var(--danger-color, #dc2626) !important;
}

/* ── Detail body ──────────────────────────────────── */
.dsv-detail-body {
  flex: 1;
  min-height: 0;
  overflow: hidden;
  position: relative;
}

/* DetailPane's root div (Vue's scoped CSS forwards this scope's data-v
   attribute onto a directly-rendered child component's single root
   element, so this reaches into detail-pane.vue despite living here).
   Without an explicit height, height:auto collapses to 0 as soon as the
   rendered detail component's own layout relies on height:100% chains
   (e.g. FlotoFixedView) — absolute+inset:0 gives it a real height to fill. */
.dsv-detail-pane {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

/* ── Minimized rail (right edge) ──────────────────── */
/* The panel's collapsed form, as the reference draws it: one tab parked at
   mid-height on the right edge — chevron, count badge, then "Open items"
   running top-to-bottom. */
.dsv-rail {
  position: fixed;
  top: 50%;
  right: 0;
  transform: translateY(-50%);
  z-index: 900;
}

.dsv-rail-tab {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 6px;
  border: 1px solid var(--border-color);
  border-right: none;
  border-radius: 8px 0 0 8px;
  background: var(--page-background-color);
  box-shadow: -4px 0 16px rgb(0 0 0 / 8%);
  cursor: pointer;
  transition: background 0.12s;
}

.dsv-rail-tab:hover {
  background: var(--grid-header-hover-bg);
}

.dsv-rail-chevron {
  color: var(--neutral-light);
  transition: color 0.12s;
}

.dsv-rail-count {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 18px;
  min-width: 18px;
  padding: 0 4px;
  border-radius: 9999px;
  background: var(--primary);
  font-size: var(--text-xs);
  font-weight: 600;
  color: var(--page-background-color);
}

.dsv-rail-label {
  writing-mode: vertical-rl;
  font-size: var(--text-xs);
  font-weight: 500;
  letter-spacing: 0.08em;
  color: var(--neutral-regular);
  transition: color 0.12s;
}

.dsv-rail-tab:hover .dsv-rail-chevron,
.dsv-rail-tab:hover .dsv-rail-label {
  color: var(--primary);
}

.dsv-rail-menu-title {
  padding: 2px 12px 4px;
  font-size: var(--text-caption);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--neutral-regular);
}

.dsv-rail-list {
  position: relative;
  max-height: 60vh;
}
</style>

<style>
/* Popover overlays render outside this component's scope. Both are the
   reference's plain white menu: 8px radius, hairline border, no arrow. */
.ant-popover.dsv-more-menu .ant-popover-inner,
.ant-popover.dsv-rail-menu .ant-popover-inner {
  padding: 0;
  border: 1px solid var(--border-color);
  border-radius: 10px;
  box-shadow: var(--tooltip-box-shadow);
}

.ant-popover.dsv-more-menu .ant-popover-arrow,
.ant-popover.dsv-rail-menu .ant-popover-arrow {
  display: none;
}

.ant-popover.dsv-rail-menu .ant-popover-inner {
  width: 240px;
  padding: 6px 0;
}
</style>
