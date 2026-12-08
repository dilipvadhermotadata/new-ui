<template>
  <!-- Collapsible shell. When pinned closed (`collapsed`) the nav slides off-screen and
       the wrapper shrinks to zero width so the content area fills the space. A thin
       hover strip on the left edge temporarily reveals (`peeking`) the nav; moving the
       cursor away hides it again. Pinning open/closed is done only via the top-right
       toggle button. -->
  <div
    class="admin-sidebar-shell"
    :class="{ 'is-collapsed': effectiveCollapsed, 'is-peeking': peeking, 'is-entering': entering }"
    @mouseleave="handleShellLeave"
  >
    <!-- Left-edge hover trigger — present only while collapsed (CSS-gated). -->
    <div class="admin-sidebar__peek-edge" aria-hidden="true" @mouseenter="handlePeekEnter" />

    <!-- Expand pill on the nav's right edge — peek on hover, click to pin open. Shown
         whenever the nav is collapsed so the user can always reopen it. -->
    <MTooltip v-if="effectiveCollapsed" :placement="isRtl ? 'left' : 'right'">
      <template v-slot:trigger>
        <button
          type="button"
          class="admin-sidebar__expand-fab"
          :aria-label="t('expand')"
          @mouseenter="handlePeekEnter"
        >
          <MIcon :name="`chevron-double-${isRtl ? 'left' : 'right'}`" />
        </button>
      </template>
      {{ t('expand') }}
    </MTooltip>

    <nav
      class="admin-sidebar"
      :class="{ 'is-bulk-motion': bulkMotion }"
      @mouseenter="handleNavEnter"
      @animationend.self="entering = false"
    >
      <!-- Back to app — leaves the admin section for the main application dashboard. -->
      <FlotoLink class="admin-sidebar__back-to-app" :to="backToAppRoute" @click="exitAdminShell">
        <MIcon :name="`chevron-${isRtl ? 'right' : 'left'}`" />
        <span class="admin-sidebar__back-to-app-label">{{ t('back_to_app') }}</span>
      </FlotoLink>

      <!-- Search / filter the navigation. Pinned to the top of the sidebar (outside the
         scroll view) so it stays in place while the nav list below scrolls. Clicking
         the field lifts it into a floating card (the field sits at the card's top) that
         surfaces recently used destinations beneath it. State lives in the
         recent-search store. The collapse toggle sits on the same row, right of the
         field. -->
      <div class="admin-sidebar__header" data-tour="search">
        <div
          ref="searchAreaRef"
          class="admin-sidebar__search-area"
          :class="{ 'is-open': isRecentOpen }"
        >
          <div class="admin-sidebar__search-panel">
            <!-- Click-only (no `@focus`): the field is autofocused on entering admin so the
                 user can type straight away — focus alone must not pop the recents card. -->
            <div class="admin-sidebar__search" @click="handleSearchClick">
              <!-- This is a nav filter, not a login field. Chrome/extensions otherwise
                   heuristically tag it as a username field and pop a saved-credentials
                   dropdown over the recents card — a non-credential name plus the autofill
                   opt-out attributes below suppress that. -->
              <MInput
                v-model="searchTerm"
                placeholder=""
                allow-clear
                auto-focus
                name="admin-nav-search"
                autocomplete="off"
                :data-1p-ignore="true"
                data-lpignore="true"
                data-form-type="other"
                class="admin-sidebar__search-input"
                @press-enter="commitSearch"
              >
                <template v-slot:prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
              <!-- Animated placeholder: rotating hints rise up from the bottom while the
                 field is empty. Purely decorative — pointer-events disabled so the input
                 still receives clicks/focus. -->
              <div v-if="showSearchHint" class="admin-sidebar__search-hint" aria-hidden="true">
                <transition name="search-hint-rise" mode="out-in">
                  <span :key="searchHintIndex" class="admin-sidebar__search-hint-text">
                    {{ currentSearchHint }}
                  </span>
                </transition>
              </div>
              <!-- Close affordance — only while the card is open. Dismisses the recents
                 card (and clears any typed term) so the field returns to its resting
                 state. Sits at the field's right edge. -->
              <button
                v-if="isRecentOpen"
                type="button"
                class="admin-sidebar__search-close"
                :aria-label="t('close')"
                @mousedown.prevent.stop
                @click.stop="closeRecent"
              >
                <MIcon name="times" />
              </button>
            </div>

            <!-- Recently used list — only present while the card is open. Wrapped in a
               transition so it unfurls downward on open and folds back up on close. -->
            <transition name="admin-recents">
              <div v-if="isRecentOpen && hasRecentSearches" class="admin-sidebar__recents">
                <div class="admin-sidebar__recents-head">
                  <span class="admin-sidebar__recents-label">
                    {{ t('recently_used') }}
                  </span>
                  <!-- Wipes the whole recents list in one click. mousedown is swallowed so
                       the field doesn't lose focus (which would close the card mid-click). -->
                  <button
                    type="button"
                    class="admin-sidebar__recents-clear"
                    @mousedown.prevent.stop
                    @click.stop="clearAllRecent"
                  >
                    {{ t('clear_all') }}
                  </button>
                </div>
                <FlotoScrollView suppress-x class="admin-sidebar__recents-scroll">
                  <ul class="admin-sidebar__recents-list">
                    <li
                      v-for="entry in recentItems"
                      :key="entry.navKey || entry.term"
                      class="admin-sidebar__recent-item"
                    >
                      <FlotoLink
                        v-if="entry.action"
                        :to="entry.action"
                        class="admin-sidebar__recent-row"
                        @click="selectRecentItem(entry)"
                      >
                        <MIcon
                          :name="entry.icon"
                          size="sm"
                          class="admin-sidebar__recent-row-icon"
                        />
                        <span class="admin-sidebar__recent-row-label">{{ entry.title }}</span>
                      </FlotoLink>
                      <button
                        v-else
                        type="button"
                        class="admin-sidebar__recent-row"
                        @click="selectRecentItem(entry)"
                      >
                        <MIcon
                          :name="entry.icon"
                          size="sm"
                          class="admin-sidebar__recent-row-icon"
                        />
                        <span class="admin-sidebar__recent-row-label">{{ entry.title }}</span>
                      </button>
                      <!-- Per-row delete — drops just this term. Overlaid at the row's right
                           edge, revealed on row hover. prevent/stop keeps the click off the
                           row (no navigation / re-search) and off the field's focus. -->
                      <button
                        type="button"
                        class="admin-sidebar__recent-remove"
                        :aria-label="t('remove')"
                        @mousedown.prevent.stop
                        @click.stop.prevent="removeRecentItem(entry)"
                      >
                        <MIcon name="times" size="sm" />
                      </button>
                    </li>
                  </ul>
                </FlotoScrollView>
              </div>
            </transition>
          </div>
        </div>
      </div>

      <!-- Native scroll container (not FlotoScrollView/PerfectScrollbar): its overflow is
           real, so scroll-to-active can use native scrollIntoView instead of a hand-rolled
           animated scroll that read as a slow crawl. Scrollbar is styled in admin-ui.less. -->
      <div class="admin-sidebar__scroll">
        <div class="admin-sidebar__inner">
          <!-- Overview / hub home -->
          <FlotoLink
            :to="overviewRoute"
            class="admin-sidebar__overview"
            :class="{ 'is-active': isOverviewActive }"
          >
            <MIcon name="admin-overview" size="md" class="admin-sidebar__item-icon" />
            <span>{{ t('overview') }}</span>
          </FlotoLink>

          <!-- Default nav — the full tree. Rendered ONCE and kept in the DOM (v-show)
               while searching, so clearing the search reveals it with a display toggle
               instead of re-mounting ~130 menu nodes. It's its own component, so typing
               (a render dep of the parent) never re-renders it: with stable function
               props it only updates when the nav, open-keys, or active route change.
               navContentRef anchors the scroll-to-active logic to this tree. -->
          <div v-show="!isSearching" ref="navContentRef">
            <SidebarNavTree
              :groups="groupedNav"
              :get-open-keys="openKeysFor"
              :is-active="isLinkActive"
              @open-change="onOpenChange"
              @record-open="recordOpen"
            />
          </div>

          <!-- Search results — a separate, force-expanded, highlighted tree that only
               exists while searching (v-if). Because it's independent of the default
               tree, filtering never rebuilds the default one, and this tree's teardown
               on clear doesn't touch it. -->
          <div v-if="isSearching">
            <SidebarNavTree
              :groups="displayNav"
              :query="filterQuery"
              :get-open-keys="groupOpenKeys"
              :is-active="isLinkActive"
              @record-open="recordOpen"
            />
          </div>
        </div>
      </div>
    </nav>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { debounce } from 'lodash-es'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useRecentSearchComputed, useRecentSearchMethods } from '@/state/recent-search/helpers'
import { recordModuleUsageApi } from '@/state/module-usage/api'
import { useAdminModules } from '../use-admin-modules'
import { useAdminSidebar } from '../use-admin-sidebar'
import { useNavActive } from '@/composables/useNavActive'
import { useLastAppRoute, exitAdminShell } from '@/composables/useLastAppRoute'
import SidebarNavTree from './sidebar-nav-tree.vue'

defineOptions({ name: 'AdminSidebar' })

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const { isRtl } = useAuthComputed()
const { groupedNav } = useAdminModules()

function recordOpen(moduleKey, title, navKey) {
  recordModuleUsageApi(moduleKey)
  if (isSearching.value && title) {
    addRecentSearch(title, navKey)
    searchTerm.value = ''
  }
}

const overviewRoute = { name: 'admin' }

// Return to the last app route the user was on before entering admin; fall back to the
// dashboard on a fresh session (e.g. deep-link straight into admin).
const { lastAppRoute } = useLastAppRoute()
// lastAppRoute is a fullPath (may carry a query string) — pass it as a plain string so
// Vue Router parses the query too; { path } would drop it.
const backToAppRoute = computed(() => {
  const saved = lastAppRoute.value
  // a value stored before LoginLayout pages were skipped can still point to one
  if (saved && router.resolve(saved).meta.layout !== 'LoginLayout') return saved
  return { name: 'dashboard' }
})
const searchTerm = ref('')

// Debounced copy of `searchTerm` that drives filtering: the input stays instant while
// the nav doesn't re-filter/re-expand on every keystroke (which janks typing). The
// v-memo on the nav tree keeps typing smooth regardless of this value, and the
// expand/collapse motion is now near-instant (see the .ant-menu-sub duration override
// in admin-ui.less), so the window is short enough that results track the caret.
const filterQuery = ref('')
const MIN_FILTER_LEN = 2
const applyFilter = debounce((value) => {
  filterQuery.value = value.trim().toLowerCase()
}, 120)

// ── collapse / hover-reveal ─────────────────────────────────────────────────────
// `collapsed` is the pinned state — owned by the shared composable and toggled by the
// button in the admin header. `peeking` is the transient hover-reveal local to the
// nav: hovering the left-edge strip slides it in, leaving the strip hides it again.
// Peeking is meaningless while expanded, so it's only ever set while collapsed, and is
// cleared whenever the pinned state changes (e.g. the header button expands the nav).
// `effectiveCollapsed` already folds in both the pinned preference and any route-forced
// collapse (full-page drill-downs) — peek/hover logic and the `is-collapsed` class key
// off it so hover-reveal works in either case.
const { effectiveCollapsed, toggleCollapsed } = useAdminSidebar()
const peeking = ref(false)

// Gates the entry slide to this mount only. A CSS animation restarts whenever its
// selector newly matches, so keying it off `is-collapsed` would replay it on expand.
const entering = ref(true)

watch(effectiveCollapsed, () => {
  peeking.value = false
})

function handlePeekEnter() {
  if (effectiveCollapsed.value) peeking.value = true
}
function handleNavEnter() {
  // Keep the nav revealed while the pointer is anywhere over it.
  if (effectiveCollapsed.value) peeking.value = true
}
function handleShellLeave() {
  // Pointer left the sidebar (and its edge strip) entirely — re-hide if collapsed.
  if (effectiveCollapsed.value) peeking.value = false
}

const isOverviewActive = computed(() => route.name === 'admin')

// ── recently used (floating card) ───────────────────────────────────────────────
// State lives in the recent-search store so it can later be backed by an API
// without touching this component. Clicking the field lifts it into a floating
// card; an outside click or Escape lowers it back.
const { recentSearches, hasRecentSearches } = useRecentSearchComputed()
const { fetchRecentSearches, addRecentSearch, removeRecentSearch, clearRecentSearches } =
  useRecentSearchMethods()

// Drop a single recent term; the card stays open so the user can keep pruning —
// unless that was the last one, in which case there's nothing left to show and we
// lower the card back to its resting state.
function removeRecentItem(entry) {
  removeRecentSearch(entry)
  if (!hasRecentSearches.value) closeRecent()
}

// Wipe every recent term. With the list now empty there's nothing to show, so lower
// the card back to its resting state instead of leaving an empty frame open.
function clearAllRecent() {
  clearRecentSearches()
  closeRecent()
}

const isRecentOpen = ref(false)
const searchAreaRef = ref(null)

// Clicking into an empty field surfaces the recent-searches card — but only when
// there's something to show. With no recent terms the field stays in its resting
// state so the user can type and search straight away, no empty card in the way.
// We also only open while the field is empty so re-focusing a field that already
// has a query doesn't pop the card back over the live results.
function handleSearchClick() {
  if (!searchTerm.value && hasRecentSearches.value) isRecentOpen.value = true
}

function closeRecent() {
  isRecentOpen.value = false
}

// As soon as the user types anything the card gives way to the live filter — the
// recents only ever show on that first empty-field click, not over typed input.
watch(searchTerm, (value) => {
  if (value) isRecentOpen.value = false
  // A 1-char query matches almost the whole nav, so it mounts the entire
  // force-expanded search tree — the single biggest
  // jank spike, and useless as a search. Treat <2 chars like empty:
  if (value.trim().length < MIN_FILTER_LEN) {
    applyFilter.cancel()
    filterQuery.value = ''
    return
  }
  applyFilter(value)
})

// Close when the user clicks outside the card or presses Escape. Capture phase so
// the card closes even if an inner handler stops propagation.
function handleDocumentClick(event) {
  if (!isRecentOpen.value) return
  const area = searchAreaRef.value
  if (area && !area.contains(event.target)) closeRecent()
}
function handleDocumentKeydown(event) {
  if (event.key === 'Escape') closeRecent()
}

onMounted(() => {
  fetchRecentSearches()
  document.addEventListener('click', handleDocumentClick, true)
  document.addEventListener('keydown', handleDocumentKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', handleDocumentClick, true)
  document.removeEventListener('keydown', handleDocumentKeydown)
  applyFilter.cancel()
  runNavScroll.cancel()
})

// Every nav destination, indexed by its own key. A recent entry recorded from a click
// stores that key, so it reopens the exact row the user picked even when another menu
// carries the same title (Asset Movement vs Print Template › Asset Movement).
const navIndex = computed(() => {
  const map = new Map()
  const add = (node, meta) => {
    if (!node.title) return
    // meta carries the path used to scroll the nav to this destination: the group it
    // lives in and the submenu keys that must be open for its row to render.
    map.set(nodeKey(node), {
      title: node.title,
      action: node.action,
      targetKey: nodeKey(node),
      ...meta,
    })
  }
  for (const group of groupedNav.value) {
    for (const category of group.categories) {
      for (const item of category.items) {
        add(item, { icon: item.icon, groupKey: group.key, openKeys: [category.key] })
        for (const child of item.children || []) {
          add(child, {
            icon: item.icon,
            groupKey: group.key,
            openKeys: [category.key, nodeKey(item)],
          })
          for (const grandchild of child.children || []) {
            add(grandchild, {
              icon: item.icon,
              groupKey: group.key,
              openKeys: [category.key, nodeKey(item), nodeKey(child)],
            })
          }
        }
      }
    }
  }
  return map
})

// Fallback for entries with no recorded destination (typed and committed with Enter,
// or stored before keys were recorded): an exact title match first, then a loose
// contains-match so fragments (e.g. "user" → "Users") still land on their section.
// Ambiguous by nature — a term matching two same-named menus resolves to whichever
// comes first, which is why clicks record a key instead of relying on this.
function resolveNavMatch(term) {
  const query = term.trim().toLowerCase()
  if (!query) return null
  for (const meta of navIndex.value.values()) {
    if (meta.title.toLowerCase() === query) return meta
  }
  for (const meta of navIndex.value.values()) {
    const title = meta.title.toLowerCase()
    if (title.includes(query) || query.includes(title)) return meta
  }
  return null
}

const recentItems = computed(() =>
  recentSearches.value.map((entry) => {
    const match = entry.navKey ? navIndex.value.get(entry.navKey) : resolveNavMatch(entry.term)
    return match
      ? {
          ...entry,
          title: match.title,
          icon: match.icon || 'search',
          action: match.action,
          groupKey: match.groupKey,
          openKeys: match.openKeys,
          targetKey: match.targetKey,
        }
      : { ...entry, title: entry.term, icon: 'search', action: null }
  })
)

function selectRecentItem(entry) {
  // A recent click always goes to its section — FlotoLink handles the route change —
  // and never re-fills the search field. Once there, scroll the nav to that menu.
  addRecentSearch(entry.term, entry.navKey)
  isRecentOpen.value = false
  if (entry.targetKey) revealNavTarget(entry)
  // No matching nav destination — re-run the term as a live filter so the click
  // still does something instead of silently closing the card.
  else searchTerm.value = entry.term
}

// Ref to the scrollable nav body so we can locate a row by its data-nav-target key.
const navContentRef = ref(null)

// Expand the submenus that contain a recent destination, then reveal its row.
function revealNavTarget(entry) {
  openNavPath(entry.groupKey, entry.openKeys)
  scrollNavTargetIntoView(entry.targetKey)
}

// Open the submenu chain leading to a destination, honouring the same accordion rule
// onOpenChange enforces: only the target category stays open, so sibling categories —
// and every other group's — collapse. Nested rows already open under that same category
// survive, so navigating deeper inside it doesn't fold the branch the user is in.
// Shared by recent-search reveals and the active-route anchor.
function openNavPath(groupKey, openKeys) {
  if (!openKeys?.length) return
  const [categoryKey] = openKeys
  const existing = userOpenKeys.value[groupKey] || []
  const kept = existing.includes(categoryKey) ? existing : []
  userOpenKeys.value = { [groupKey]: Array.from(new Set([...kept, ...openKeys])) }
}

// Debounced because activeNavPath fires repeatedly as nav data resolves; the trailing call
// scrolls once the burst settles. Wait for scrollHeight to stop growing (branch still
// expanding) so we target the final layout, and scroll the full-height row
// (.ant-menu-item/-submenu-title), not the shorter inner link that left the row clipped.
const runNavScroll = debounce((targetKey) => {
  const scroller = navContentRef.value?.closest('.admin-sidebar__scroll')
  let lastHeight = -1
  let frames = 0
  const run = () => {
    const height = scroller?.scrollHeight ?? 0
    if (height !== lastHeight && frames++ < 20) {
      lastHeight = height
      requestAnimationFrame(run)
      return
    }
    const row = navContentRef.value?.querySelector(`[data-nav-target="${CSS.escape(targetKey)}"]`)
    const visualRow = row?.closest('.ant-menu-item, .ant-menu-submenu-title') || row
    visualRow?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  requestAnimationFrame(run)
}, 80)

function scrollNavTargetIntoView(targetKey) {
  if (targetKey) runNavScroll(targetKey)
}

// Commit the typed term to recents (Enter key).
function commitSearch() {
  const value = searchTerm.value.trim()
  if (!value) return
  addRecentSearch(value)
  isRecentOpen.value = false
}

// ── animated search placeholder ────────────────────────────────────────────────
// Rotating hints that rise up from the bottom of the empty search field.
const SEARCH_HINT_KEYS = [
  'admin_hub_search_hint_define_roles',
  'admin_hub_search_hint_manage_users',
  'admin_hub_search_hint_create_workflow',
  'admin_hub_search_hint_configure_email',
  'admin_hub_search_hint_setup_approval',
]
const searchHintIndex = ref(0)
let searchHintTimer = null

const currentSearchHint = computed(() => t(SEARCH_HINT_KEYS[searchHintIndex.value]))
// Show the rotating hint whenever the field is empty — including while the recents
// card is open, so the field never looks blank on focus. It hides the instant the
// user types (searchTerm becomes truthy), so the rotating text never fights input.
const showSearchHint = computed(() => !searchTerm.value)

onMounted(() => {
  searchHintTimer = setInterval(() => {
    searchHintIndex.value = (searchHintIndex.value + 1) % SEARCH_HINT_KEYS.length
  }, 2200)
})
onBeforeUnmount(() => {
  if (searchHintTimer) clearInterval(searchHintTimer)
})

// ── search / filter the nav ───────────────────────────────────────────────────
const matchText = (value, query) => (value || '').toLowerCase().includes(query)

// A nav node (item/child/grandchild) matches on its title only.
const matchNode = (node, query) => matchText(node.title, query)

// Groups → categories → items, filtered by the search term. When the search
// matches a category heading, all of its items are kept; otherwise only the
// matching items are shown. Empty categories and groups drop out.
const displayNav = computed(() => {
  const query = filterQuery.value
  if (!query) return groupedNav.value
  return groupedNav.value
    .map((group) => ({
      ...group,
      categories: group.categories
        .map((category) => {
          if (matchText(category.heading, query)) return category
          const items = category.items.filter(
            (item) =>
              matchNode(item, query) ||
              (item.children || []).some(
                (child) =>
                  matchNode(child, query) ||
                  (child.children || []).some((gc) => matchNode(gc, query))
              )
          )
          return { ...category, items }
        })
        .filter((category) => category.items.length > 0),
    }))
    .filter((group) => group.categories.length > 0)
})

const isSearching = computed(() => !!filterQuery.value)

// Search force-expands/collapses dozens of branches at once, so their motion is cut to
// ~instant (see admin-ui.less). The collapse-on-clear runs *after* search mode ends, so the
// flag has to outlive it — otherwise every branch plays the full cinematic close in unison.
const bulkMotion = ref(false)
watch(isSearching, (searching) => {
  if (searching) return (bulkMotion.value = true)
  setTimeout(() => (bulkMotion.value = false), 200)
})
const hasChildren = (node) => !!(node.children && node.children.length)

// ── submenu open/expand state ───────────────────────────────────────────────
// Each super-group is its own inline MMenu, so open state is tracked per group
// key. Ant keeps inline submenus collapsed by default, so while searching we
// force-expand every submenu that survives the filter — otherwise the matching
// rows stay hidden inside collapsed branches. openChange is ignored in that mode
// so a stray click can't collapse a branch out from under the results. With no
// query the menu is fully user-driven (each group remembers what it had open).
const userOpenKeys = ref({})
const nodeKey = (node) => node.key || node.title

// All submenu keys (category + nested items/children) present in a filtered group.
function groupOpenKeys(group) {
  const keys = []
  for (const category of group.categories) {
    keys.push(category.key, ...categoryDescendantKeys(category))
  }
  return keys
}

// Open keys for a group's menu: force-expand every match while searching, else whatever
// the user last had open for that group (the accordion state). Stable reference so a
// SidebarNavTree doesn't re-render just because the parent re-rendered (e.g. on a keystroke).
const openKeysFor = (group) =>
  isSearching.value ? groupOpenKeys(group) : userOpenKeys.value[group.key] || []

// Nested item/child submenu keys under a single category (excludes the category itself).
function categoryDescendantKeys(category) {
  const keys = []
  for (const item of category.items) {
    if (!hasChildren(item)) continue
    keys.push(nodeKey(item))
    for (const child of item.children) {
      if (hasChildren(child)) keys.push(nodeKey(child))
    }
  }
  return keys
}

// Accordion: only one category submenu stays open across the whole sidebar. Ant reports
// every open key after a click; keep just the newly opened category (plus whatever nested
// rows under it are open) and drop every sibling, including other groups'. Search mode is
// left alone — groupOpenKeys force-expands all matches there and the search tree doesn't
// emit open-change.
function onOpenChange(groupKey, keys) {
  if (isSearching.value) return
  const group = displayNav.value.find((g) => g.key === groupKey)
  const categoryKeys = new Set((group?.categories || []).map((c) => c.key))
  const openTop = keys.filter((k) => categoryKeys.has(k))
  const prevTop = (userOpenKeys.value[groupKey] || []).filter((k) => categoryKeys.has(k))
  const keepKey =
    openTop.length <= 1
      ? openTop[0]
      : (openTop.find((k) => !prevTop.includes(k)) ?? openTop[openTop.length - 1])
  const next = {}
  if (keepKey) {
    const category = group.categories.find((c) => c.key === keepKey)
    const nested = new Set(categoryDescendantKeys(category))
    next[groupKey] = [keepKey, ...keys.filter((k) => nested.has(k))]
  }
  userOpenKeys.value = next
}
const { activeNodeFrom, isSameTarget } = useNavActive()

const defaultLeaf = (node) => {
  let current = node
  while (current?.children?.length) current = current.children[0]
  return current
}

// The single most specific link matching the current route, resolved across the whole
// nav (groupedNav, not the filtered displayNav) so the always-mounted default tree
// highlights the active route regardless of any active search filter. Sibling links
// that differ only by a query flag (e.g. Purchase "Custom Fields" vs "Price Fields",
// both under /form/purchase) still resolve to a single winner.
const activeAction = computed(
  () =>
    defaultLeaf(
      activeNodeFrom(groupedNav.value.flatMap((group) => group.categories.flatMap((c) => c.items)))
    )?.action ?? null
)

// Drill-downs (create / edit / view) are full routes that no sidebar item links to, so
// activeAction goes null on them — and a list returned-to without its tab query also
// stops matching. Remember the last matched section and keep it highlighted through that
// round-trip, so the selection never disappears while drilling in and back. The live
// match always wins; on the overview we intentionally show nothing.
const lastActiveAction = ref(null)
watch(activeAction, (action) => {
  if (action) lastActiveAction.value = action
})
const effectiveActiveAction = computed(() => {
  if (activeAction.value) return activeAction.value
  if (route.name === 'admin') return null
  return lastActiveAction.value
})

// A link is active when it points at that winning destination. Compared by value, so a
// leaf that shares a URL with its own parent (e.g. Branding › Theme → Support Portal)
// still highlights, even though a different node object won the resolution.
const isLinkActive = (node) =>
  !!node.action &&
  !!effectiveActiveAction.value &&
  isSameTarget(node.action, effectiveActiveAction.value)

// ── keep the nav anchored to the current location ───────────────────────────────
// The submenu chain leading to the active route (its group + the category/item keys
// that must be open for its row to render). Walked from the full nav so it works
// regardless of how deep the destination sits.
const activeNavPath = computed(() => {
  const action = effectiveActiveAction.value
  if (!action) return null
  for (const group of groupedNav.value) {
    for (const category of group.categories) {
      for (const item of category.items) {
        if (item.action && isSameTarget(item.action, action)) {
          return { groupKey: group.key, openKeys: [category.key], targetKey: nodeKey(item) }
        }
        for (const child of item.children || []) {
          if (child.action && isSameTarget(child.action, action)) {
            return {
              groupKey: group.key,
              openKeys: [category.key, nodeKey(item)],
              targetKey: nodeKey(child),
            }
          }
          for (const grandchild of child.children || []) {
            if (grandchild.action && isSameTarget(grandchild.action, action)) {
              return {
                groupKey: group.key,
                openKeys: [category.key, nodeKey(item), nodeKey(child)],
                targetKey: nodeKey(grandchild),
              }
            }
          }
        }
      }
    }
  }
  return null
})

// Expand the active route's section whenever it changes (including the first render and
// when arriving from a full-page drill-down), so peeking a collapsed nav reveals where
// they currently are instead of an all-collapsed tree. Only fires when the path itself
// changes, so a section the user opened by hand stays open until they navigate away.
watch(
  activeNavPath,
  (path) => {
    if (!path?.openKeys?.length) return
    openNavPath(path.groupKey, path.openKeys)
    // Expanding the branch isn't enough — the active row can still sit off-screen (e.g.
    // arriving from an overview card or a full-page drill-down), so anchor the scroll
    // body to it too. This makes the highlighted destination actually visible.
    scrollNavTargetIntoView(path.targetKey)
  },
  { immediate: true }
)
</script>
