<template>
  <FlotoModule>
    <template #loading>
      <FlotoContentLoader v-if="showAdminShellSkeleton" :loading="true" skeleton="admin-shell" />
    </template>
    <div v-if="currentAdminItem && !currentAdminItem.hideHeader" class="admin-shell__page-header">
      <AdminPageHeader
        :title="adminHeaderOverride?.title || currentAdminItem.title"
        :description="adminHeaderOverride?.description || currentAdminItem.description"
        :guide-link="adminHeaderOverride?.guideLink || currentAdminItem.docLink"
      />
    </div>
    <RouterView :key="$route.path" />

    <!-- First-run guided tour of the admin shell, sidebar, and search. -->
    <GuidedTour v-model:open="isTourOpen" :steps="tourSteps" @finish="onTourFinish" />
  </FlotoModule>
</template>

<script setup>
import { computed, nextTick, onMounted, provide, ref, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePreferenceComputed, usePreferenceMethods } from '@state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import AdminPageHeader from '../components/admin-page-header.vue'
import GuidedTour from '@/components/guided-tour.vue'
import { useAdminModules } from '../use-admin-modules'
import { useAdminSidebar } from '../use-admin-sidebar'
import { useNavActive } from '@/composables/useNavActive'
import { isAdminRoute } from '@/composables/useLastAppRoute'

defineOptions({ name: 'AdminMain' })

const { t } = useI18n()

// ── guided tour ───────────────────────────────────────────────────────────────
// Shown once per user. Completion is persisted server-side via the user
// preference flag `isAdminTourGuideCompleted`, so the tour follows the user across browsers
// and devices rather than being gated by per-browser localStorage.
const isTourOpen = ref(false)

// Inline icons for the welcome step's bullet points (rendered inside the tour card).
const TOUR_ICON_DESCRIPTION =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="16" height="16"><rect x="5" y="3" width="14" height="18" rx="2"></rect><path d="M9 8h6M9 12h6M9 16h3" stroke-linecap="round"></path></svg>'
const TOUR_ICON_SPARK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" width="16" height="16"><circle cx="12" cy="12" r="9"></circle><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z" stroke-linejoin="round"></path></svg>'

// Step copy is i18n-driven; keys live in src/locale/en/admin-hub-oneliners.json
// (admin_tour_*). Computed so the text re-resolves if the locale changes.
const tourSteps = computed(() => [
  {
    target: 'content',
    side: 'left',
    align: 'center',
    compact: true,
    eyebrow: t('welcome'),
    title: t('admin_tour_shell_title'),
    body: t('admin_tour_shell_body'),
    points: [
      { text: t('admin_tour_shell_point_1'), icon: TOUR_ICON_DESCRIPTION },
      { text: t('admin_tour_shell_point_2'), icon: TOUR_ICON_SPARK },
    ],
  },
  {
    target: 'nav',
    side: 'right',
    align: 'center',
    title: t('admin_tour_sidebar_title'),
    body: t('admin_tour_sidebar_body'),
  },
  {
    target: 'search',
    side: 'right',
    align: 'start',
    title: t('admin_tour_search_title'),
    body: t('admin_tour_search_body'),
  },
])

function onTourFinish() {
  // Persist completion on the user's preference so the tour never re-shows.
  // Failures are swallowed: at worst the tour shows again on the next visit.
  Promise.resolve(markAdminTourGuideSeen()).catch(() => {})
}

// Composables
const router = useRouter()
const route = useRoute()
const { allItems } = useAdminModules()
const { matchesRoute, activeNodeFrom } = useNavActive()

// Every sidebar item, flattened (top-level items plus their nested children), so
// both the full-page check and the header lookup can reach destinations that live
// at any depth. Route naming is not consistent across modules, so we match on the
// flattened set rather than assuming a fixed nesting depth.
const flatItems = computed(() => {
  const items = []
  const walk = (node) => {
    if (!node) return
    items.push(node)
    ;(node.children || []).forEach(walk)
  }
  allItems.value.forEach(walk)
  return items
})

// A page that no sidebar item links to is a drill-down (create / edit / view /
// detail) and opens full-screen.
const sidebarActions = computed(() => flatItems.value.map((item) => item.action).filter(Boolean))

const isFullPageRoute = computed(() => {
  const name = String(route.name || '')
  if (name === 'admin') return false
  if (route.meta?.keepSidebar) return false
  // Routes can opt into full-screen explicitly via meta.fullPage (e.g. the form
  // builder) even when the sidebar links to them.
  if (route.meta?.fullPage) return true
  return !sidebarActions.value.some((action) => matchesRoute(action))
})

const cameFromAdminShell = (() => {
  try {
    const backPath = router.options?.history?.state?.back
    if (!backPath) return false // cold load / no history → entering the shell fresh
    return isAdminRoute(router.resolve(backPath))
  } catch {
    return false
  }
})()

const showAdminShellSkeleton = computed(() => !cameFromAdminShell && !isFullPageRoute.value)

// On full-page routes the nav defaults to its collapsed hover-reveal state so the page
// gets the full width; leaving such a route releases that default and the nav reverts to
// the user's pinned preference. The toggle can still override it while on the page.
const { setRouteForceCollapsed } = useAdminSidebar()
watch(isFullPageRoute, (value) => setRouteForceCollapsed(value), { immediate: true })

// Lets a page (e.g. a tabbed admin view) swap the shell header's title/description
// per-tab without rendering its own second header. Cleared on route change so a
// stale override never leaks to the next page.
const adminHeaderOverride = ref(null)
provide('setAdminPageHeader', (value) => {
  adminHeaderOverride.value = value
})
watch(
  () => route.name,
  () => {
    adminHeaderOverride.value = null
  }
)

// Resolve the admin item that owns the current route so the shell can render a page
// header without touching each individual module page. Skips the hub ('/admin').
// Uses the same query- and specificity-aware matcher as the sidebar's active highlight,
// so sibling items that differ only by a query flag (print-template's `?type=`,
// asset-config's `?tab=`, custom/price fields' `?fieldType=`) resolve to the right one.
const currentAdminItem = computed(() => {
  if (route.name === 'admin') return null
  const active = activeNodeFrom(flatItems.value)
  if (active) return active
  // Drill-downs no sidebar item links to (e.g. knowledge collection detail) can borrow
  // their section's header by naming the owning item's key via meta.sectionItemKey.
  const key = route.meta?.sectionItemKey
  return key ? flatItems.value.find((item) => item.key === key) || null : null
})
const { myAllowedModules, isAdminTourGuideCompleted } = usePreferenceComputed()
const { markAdminTourGuideSeen } = usePreferenceMethods()
const modulesStore = useModulesStore()
const { ensurePickerData } = useWorkflowPickerDataLoader()

// Route guard
onMounted(() => {
  modulesStore.setCurrentModule('admin')

  // Check if user has admin access
  if (myAllowedModules.value.indexOf('admin') === -1) {
    router.replace({ name: '404' })
  } else {
    ensurePickerData(['technician_group', 'requester_group', 'technician'])
    maybeStartTour()
  }
})

// Auto-start the guided tour once per browser, after the shell has painted so the
// tour targets are measurable. Only runs when the sidebar is present (not on
// full-page drill-downs), since two of the three steps point at it.
function maybeStartTour() {
  if (isFullPageRoute.value) return
  // Already completed on a previous session (any browser/device) — don't re-show.
  if (isAdminTourGuideCompleted.value) return
  nextTick(() => {
    isTourOpen.value = true
  })
}
</script>
