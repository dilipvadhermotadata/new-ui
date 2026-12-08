<template>
  <FlotoFixedView>
    <div class="relative flex flex-1 min-h-0 bg-page">
      <!-- Under 1440 the board itself is already tight, so the panel stops taking a column
           and lays over the content instead; the scrim gives it a way out. -->
      <div
        v-show="hasListing && listingOpen"
        class="flex min-h-0"
        :class="
          isCompactLayout ? 'absolute inset-y-0 left-0 z-20 shadow-overlay-panel' : 'flex-none'
        "
      >
        <slot
          name="listing"
          :close="closeListing"
          :collapse="collapseListing"
          :compact="isCompactLayout"
        />
      </div>
      <div
        v-if="hasListing && listingOpen && isCompactLayout"
        class="absolute inset-0 z-10 bg-[var(--overlay-bg)]"
        @click="closeListing"
      />
      <!-- min-w-0: without it a wide widget row stretches the flex item instead of scrolling -->
      <div class="relative flex flex-1 flex-col min-w-0">
        <FlotoPageHeader
          class="px-4 dashboard-page-header [&>.ant-col]:!py-4.5"
          :back-link="backLink"
          :use-padding="false"
          :title="title || t('dashboard')"
        >
          <template #before-title>
            <MTooltip v-if="hasListing">
              <template #trigger>
                <MButton
                  shape="circle"
                  variant="neutral-lighter"
                  :shadow="false"
                  class="mr-2"
                  :aria-label="listingOpen ? t('collapse') : t('expand')"
                  @click="listingOpen = !listingOpen"
                >
                  <MIcon :name="listingOpen ? 'panel-left-close' : 'panel-left-open'" size="md" />
                </MButton>
              </template>
              {{ listingOpen ? t('collapse') : t('expand') }}
            </MTooltip>
            <MTooltip v-if="dashboard.id">
              <template #trigger>
                <MIcon
                  name="star"
                  size="md"
                  class="mr-2 flex-none cursor-pointer"
                  :class="
                    isFavourite
                      ? 'text-secondary-yellow! [&_svg]:fill-current'
                      : 'text-(--neutral-light)!'
                  "
                  role="button"
                  :aria-label="favouriteLabel"
                  @click="toggleFavourite(dashboard)"
                />
              </template>
              {{ favouriteLabel }}
            </MTooltip>
          </template>
          <template #title-append>
            <MTooltip v-if="dashboard.description || dashboardTags.length">
              <template #trigger>
                <MIcon
                  name="info-circle"
                  size="md"
                  class="ml-2 flex-none cursor-pointer text-(--neutral-light)"
                  :aria-label="tc('description')"
                />
              </template>
              <div
                v-if="dashboardTags.length"
                class="flex gap-1"
                :class="{ 'mb-1': dashboard.description }"
              >
                <!-- white tint: the tooltip is dark in both themes -->
                <DetailTagPill
                  v-for="tag in dashboardTags"
                  :key="tag"
                  size="sm"
                  color="#fff"
                  :label="t(tag)"
                />
              </div>
              {{ dashboard.description }}
            </MTooltip>
            <slot name="dashboard-selector" />
          </template>
          <template #after-title>
            <div class="inline-flex items-center gap-2">
              <!-- Layout edits first: they act on the board itself, not on what it shows. -->
              <!-- <template v-if="!disabled">
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      :disabled="!canUndo"
                      :aria-label="t('undo')"
                      @click="undo"
                    >
                      <MIcon name="undo" size="md" />
                    </MButton>
                  </template>
                  {{ t('undo') }} (Ctrl+Z)
                </MTooltip>
                <MTooltip>
                  <template #trigger>
                    <MButton
                      shape="circle"
                      variant="neutral-lighter"
                      :shadow="false"
                      :disabled="!canRedo"
                      :aria-label="t('redo')"
                      @click="redo"
                    >
                      <MIcon name="redo" size="md" />
                    </MButton>
                  </template>
                  {{ t('redo') }} (Ctrl+Y)
                </MTooltip>
                <span class="flex-none w-px h-5 mx-1 bg-[var(--field-border-color)]" />
              </template> -->

              <GroupsNav
                v-if="groups.length"
                v-model:open="groupsNavOpen"
                :entries="navEntries"
                :current="currentSectionId"
                :all-collapsed="groups.every((g) => g.collapsed)"
                @jump="jumpToSection"
                @collapse-all="setAllCollapsed"
              />
              <!-- Then what the board shows: window, manual refresh, auto refresh. -->
              <FlotoTimeRangePicker :model-value="dataFilter" @change="handleTimeRangeChange" />
              <!-- one control: refresh now on the left, the interval it repeats at on the right -->
              <AutoRefreshPicker
                :model-value="dataFilter.autorefreshMin"
                @change="handleAutoRefreshChange"
                @refresh="refreshToken++"
              />

              <slot name="actions" :data-filter="dataFilter" :cxo-users="cxoUsers" />
            </div>
          </template>
          <template #additional-rows>
            <FlotoExpand>
              <MCol v-if="!showManagedDashboard && showCustomDashboard" :size="12" class="mb-1">
                <ManagedDashboardPicker
                  v-model="localDashboard"
                  :cxo-users="cxoUsers"
                  @update="handleManagedDashboard"
                />
              </MCol>
            </FlotoExpand>
            <FlotoExpand>
              <MCol v-if="showManagedDashboard" :size="12" class="mb-1">
                <ManagedDashboardPicker
                  :model-value="managedDashboardData"
                  :cxo-users="cxoUsers"
                  @update="handleManagedDashboard"
                />
              </MCol>
            </FlotoExpand>
          </template>
        </FlotoPageHeader>
        <FlotoScrollView ref="scrollViewRef">
          <!-- the grid repeats its tile gap around its own edge, so this tops it up to 16px -->
          <div
            ref="scrollContainerRef"
            class="flex flex-1 flex-col dashboard-container"
            :style="boardPadding"
          >
            <slot name="additional-rows" />
            <MRow :gutter="0">
              <MCol v-if="(announcements || []).length > 0" :size="12" class="px-2 mt-2">
                <AnnouncementBanner
                  :view-all-link="getAnnouncementsRoute()"
                  :announcements="announcements"
                  show-owner
                />
              </MCol>
              <MCol :size="12">
                <div
                  ref="boardEl"
                  class="dashboard-view-container relative"
                  :class="{ 'is-pointer-dragging': isDragging || isResizing }"
                  :style="layoutStyle"
                >
                  <div
                    v-if="isBoardEmpty"
                    class="flex flex-col items-center gap-2 py-16 text-center text-[var(--neutral-regular)]"
                  >
                    <!-- 10x on an 18px base = 180px square; the drawing is centred in it, so the
                         empty band above and below is pulled back in -->
                    <MIcon
                      name="empty-dashboard-art"
                      size="10x"
                      class="-my-6 text-[var(--text-lg)]! text-[var(--neutral-regular)]!"
                    />
                    <span class="mt-2 text-[length:var(--text-title)] font-semibold text-regular">
                      {{ t('dashboard_is_empty') }}
                    </span>
                    <span class="max-w-90 text-sm text-muted">{{
                      t('dashboard_is_empty_hint')
                    }}</span>
                    <div v-if="!disabled" class="mt-2 flex items-center gap-2">
                      <MButton variant="primary" @click="emit('add-widget')">
                        <MIcon name="plus" size="sm" />
                        <span>{{ t('add_widget') }}</span>
                      </MButton>
                      <MButton variant="outline" @click="emit('create-group')">
                        <MIcon name="folder-plus" size="sm" />
                        <span>{{ t('or_create_a_group') }}</span>
                      </MButton>
                    </div>
                  </div>
                  <!-- no overflow clip on a group: its header is sticky within it, and tiles
                       dragged out to another group must stay visible. pb-2 matches the corner
                       radius: a sticky header stops at its container's content box, so it
                       halts short of the rounded bottom corners instead of squaring them off. -->
                  <div
                    v-for="section in sections"
                    :key="section.id || 'board'"
                    :data-section-id="section.id || ''"
                    :style="section.id ? groupStyleVars(section) : undefined"
                    :class="{
                      'mx-2 mt-4 last:mb-4 rounded-lg border border-line bg-page transition-shadow duration-300':
                        section.id,
                      'pb-2': section.id && !section.collapsed,
                      '!border-[var(--primary)] shadow-drop-target':
                        isDropTarget(section.id || '') ||
                        (section.id && groupDropTargetId === section.id),
                      'shadow-group-flash': section.id && flashId === section.id,
                    }"
                    @dragover="section.id && handleGroupDragOver(section.id, $event)"
                    @dragleave="
                      !$event.currentTarget.contains($event.relatedTarget) &&
                      (groupDropTargetId = null)
                    "
                    @drop="section.id && handleGroupDrop(section.id)"
                    @dragend="endGroupDrag"
                  >
                    <GroupHeader
                      v-if="section.id"
                      :group="section"
                      :filters="section.filters"
                      :tile-count="section.tiles.length"
                      :disabled="disabled"
                      @toggle="updateGroup(section.id, { collapsed: !section.collapsed })"
                      @rename="updateGroup(section.id, { name: $event })"
                      @date-change="updateGroup(section.id, { dateFilter: $event })"
                      @add-widget="emit('add-widget', section.id)"
                      @edit="editingGroupId = section.id"
                      @clone="handleCloneGroup(section)"
                      @ungroup="removeGroup(section.id)"
                      @delete="handleDeleteGroup(section)"
                      @drag-start="handleGroupDragStart(section.id, $event)"
                    />
                    <div
                      v-if="section.id && !section.collapsed && !section.tiles.length"
                      class="flex flex-col items-center gap-2.5 mx-3 mt-3 mb-1 py-6 text-body text-(--neutral-light) rounded-lg border border-dashed border-line bg-page"
                    >
                      <EmptyGroupArt class="text-(--neutral-light)" />
                      <p class="mb-0">{{ t('group_empty_hint') }}</p>
                      <MButton
                        v-if="!disabled"
                        variant="outline"
                        :shadow="false"
                        @click="emit('add-widget', section.id)"
                      >
                        <MIcon name="plus" size="sm" />
                        <span>{{ t('add_widget') }}</span>
                      </MButton>
                    </div>
                    <!-- v-if, not v-show: the grid measures its width on mount, and a hidden
                         section would come back laid out for zero width -->
                    <GridLayout
                      v-if="!section.collapsed && section.tiles.length"
                      :layout="section.tiles"
                      class="dashboard-view-container"
                      :class="{ 'px-1.5 pt-1.5': section.id && groupStyleOf(section).pad }"
                      :col-num="6"
                      :row-height="layoutSettings.rowHeight"
                      :is-draggable="!disabled"
                      :is-resizable="!disabled"
                      :is-mirrored="false"
                      :margin="[layoutSettings.hGap, layoutSettings.vGap]"
                      :use-css-transforms="true"
                      :auto-size="true"
                      v-on="gridListeners"
                    >
                      <GridItem
                        v-for="(item, index) in section.tiles"
                        :key="item.i"
                        :class="{ 'is-revealing': revealing }"
                        :data-tile-id="item.i"
                        :data-reveal-index="Math.min(index, 11)"
                        drag-ignore-from="a, button, canvas, svg"
                        :x="item.x"
                        :y="item.y"
                        :w="item.w"
                        :h="item.h"
                        :i="item.i"
                        v-bind="item.type === 'kpi' ? { minH: 1, minW: 1 } : { minH: 2, minW: 2 }"
                        @move="handleItemMove"
                        @moved="handleItemMoved"
                        @resize="handleItemResize"
                        @resized="handleItemResized"
                      >
                        <!-- Bug B1: a v-memo here skipped re-render on note edits, so old text stayed on screen -->
                        <div style="display: contents">
                          <KpiView
                            v-if="item.type === 'kpi'"
                            :filters="section.filters"
                            :dashlet="item"
                            :disabled="disabled"
                            :dashboard-can-manage="dashboardCanEdit"
                            @remove="handleRemoveItem(item.i)"
                            @duplicate="handleDuplicateItem(item)"
                            @edit="emit('edit', $event)"
                          />
                          <WidgetView
                            v-else-if="item.type === 'widget'"
                            :filters="section.filters"
                            :dashlet="item"
                            :disabled="disabled"
                            :dashboard-can-manage="dashboardCanEdit"
                            @remove="handleRemoveItem(item.i)"
                            @duplicate="handleDuplicateItem(item)"
                            @edit="emit('edit', $event)"
                          />
                          <ShortcutView
                            v-else-if="item.type === 'shortcut'"
                            :filters="section.filters"
                            :shortcut="item"
                            :disabled="disabled"
                            :dashboard-can-manage="dashboardCanEdit"
                            @remove="handleRemoveItem(item.i)"
                            @duplicate="handleDuplicateItem(item)"
                            @edit="emit('edit', $event)"
                          />
                          <FreeTextView
                            v-else-if="item.type === 'free_text'"
                            :dashlet="item"
                            :disabled="disabled"
                            :dashboard-can-manage="dashboardCanEdit"
                            @remove="handleRemoveItem(item.i)"
                            @edit="emit('edit', $event)"
                          />
                        </div>
                      </GridItem>
                    </GridLayout>
                  </div>
                </div>
              </MCol>
            </MRow>
          </div>
        </FlotoScrollView>
        <GroupEditDrawer
          :dashboard-id="dashboard.id"
          :group-id="editingGroupId"
          @close="editingGroupId = null"
        />
      </div>
    </div>
  </FlotoFixedView>
</template>

<script setup>
import {
  ref,
  shallowRef,
  computed,
  watch,
  nextTick,
  onMounted,
  onBeforeUnmount,
  provide,
  useSlots,
} from 'vue'
import { cloneDeep, isEqual } from 'lodash-es'
import moment from 'moment'
import { GridLayout, GridItem } from 'vue-grid-layout-v3'
import { getObjectDifference } from '@/utils/obj'
import AnnouncementBanner from '@/components/announcement/announcement-banner.vue'
import { getAnnouncementForTechniciansApi } from '@/modules/organization/announcement-api'
import { getDateRangeFromOption } from '@/modules/dashboard/helpers/data-filters'
import { rearrangeLayout } from '@/modules/dashboard/helpers/rearrange-layout'
import {
  useDashboardLayoutSettings,
  TITLE_FONT_SIZES,
} from '../../composables/useDashboardLayoutSettings'
import { useLayoutHistory } from '../../composables/useLayoutHistory'
import {
  useDashboardGroups,
  groupStyleVars,
  groupStyleOf,
  hydrateGroups,
  registerGroupsSaver,
} from '../../composables/useDashboardGroups'
import { generateId } from '@/utils/id'
import AutoRefreshPicker from '../auto-refresh-picker.vue'
import GroupHeader from './group-header.vue'
import EmptyGroupArt from './empty-group-art.vue'
import GroupEditDrawer from './group-edit-drawer.vue'
import GroupsNav from './groups-nav.vue'
import KpiView from './kpi-view.vue'
import WidgetView from './widget-view.vue'
import ShortcutView from './shortcut-view.vue'
import FreeTextView from './free-text-view.vue'
import ManagedDashboardPicker from '../managed-dashboard-picker.vue'
import DetailTagPill from '@/components/detail-card/detail-tag-pill.vue'
import { useDefaultDashboard } from '../../composables/useDefaultDashboard'
import { useDashboardApi } from '../../composables/useDashboardApi'
import { useDashboardFavourites } from '../../composables/useDashboardFavourites'
import { getUsersApi } from '@/modules/users/users-api'
import { transformTechnicianPickerOptions } from '@/data/user'
import CONSTANTS from '@/constants'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DashboardView' })

const props = defineProps({
  dashboard: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  showCustomDashboard: { type: Boolean, default: false },
  backLink: { type: Object, default: undefined },
  title: { type: String, default: undefined },
  outOfSyncWidgets: {
    type: Object,
    default() {
      return {}
    },
  },
  showManagedDashboard: { type: Boolean, default: false },
  managedDashboardData: { type: Object, default: undefined },
})

const emit = defineEmits([
  'cxoUsers',
  'filter-changed',
  'layout-updated',
  'dashboard-updated',
  'add-widget',
  'create-group',
  'edit',
])

const { updateManagedDashboardApi, updateDashboardApi } = useDashboardApi()

const { t, tc } = useI18n()

const { defaultDashboardId } = useDefaultDashboard(() => [props.dashboard])
const dashboardTags = computed(() => [
  ...(props.dashboard.id === defaultDashboardId.value ? ['default'] : []),
  ...(props.dashboard.deleteableOob === false ? ['predefined'] : []),
])

const { favouriteIdSet, toggleFavourite } = useDashboardFavourites()
const isFavourite = computed(() => favouriteIdSet.value.has(props.dashboard.id))
const favouriteLabel = computed(() =>
  isFavourite.value ? t('remove_from_favourite') : t('add_to_favourite')
)
const { settingsFor, loadBoardOverride } = useDashboardLayoutSettings()

// user-chosen board layout: grid geometry rides on props, title size on a custom prop
const layoutSettings = computed(() => settingsFor(props.dashboard?.id))
const BOARD_INSET = 16
const boardPadding = computed(() => ({
  padding: `${Math.max(BOARD_INSET - layoutSettings.value.vGap, 0)}px ${Math.max(BOARD_INSET - layoutSettings.value.hGap, 0)}px`,
}))
const layoutStyle = computed(() => ({
  '--db-tile-title-size': TITLE_FONT_SIZES[layoutSettings.value.titleSize],
}))
const slots = useSlots()
// the listing sidebar only exists where a parent fills the slot (the board), so the
// collapse toggle stays out of the header on Customize / Manage
const hasListing = computed(() => Boolean(slots.listing))
const listingOpen = ref(true)
const isCompactLayout = ref(false)
const boardEl = ref(null)

const {
  groups,
  updateGroup,
  removeGroup,
  addTiles,
  cloneGroup,
  moveGroup,
  setAllCollapsed,
  groupOf,
} = useDashboardGroups(() => props.dashboard.id)

const editingGroupId = ref(null)

// The copy gets its own tiles (fresh guids, same widgets) so the two groups move apart.
const handleCloneGroup = (section) => {
  const copies = section.tiles.map((tile) => ({ ...cloneDeep(tile), i: generateId() }))
  cloneGroup(
    section.id,
    copies.map((c) => c.i)
  )
  if (!copies.length) return
  // the group change schedules the save, which carries these tiles with it
  layout.value = [...layout.value, ...copies]
  recordHistory(layout.value)
}

// Ungroup keeps the widgets on the board; delete takes them off with the group.
const handleDeleteGroup = (section) => {
  const doomed = new Set(section.tiles.map((t) => t.i))
  removeGroup(section.id)
  if (!doomed.size) return
  layout.value = layout.value.filter((t) => !doomed.has(t.i))
  recordHistory(layout.value)
}

// Group reorder rides on native drag-and-drop; tiles use the grid's pointer drag, so the
// two never meet.
const draggingGroupId = ref(null)
const groupDropTargetId = ref(null)

const handleGroupDragStart = (id, event) => {
  draggingGroupId.value = id
  event.dataTransfer.effectAllowed = 'move'
  // the header is the draggable element, but the ghost should be the group being moved.
  // Chrome snapshots the wrong screen area for an element inside a scroller with a sticky
  // child, so the ghost is an off-screen, non-sticky copy, dropped once it is snapshotted.
  const section = event.target.closest('[data-section-id]')
  if (!section) return
  const rect = section.getBoundingClientRect()
  const ghost = section.cloneNode(true)
  ghost.style.cssText += `;position:fixed;top:-10000px;width:${rect.width}px`
  ghost.querySelector('header')?.classList.remove('sticky')
  document.body.appendChild(ghost)
  event.dataTransfer.setDragImage(ghost, event.clientX - rect.left, event.clientY - rect.top)
  setTimeout(() => ghost.remove())
}

const handleGroupDragOver = (id, event) => {
  if (!draggingGroupId.value) return
  event.preventDefault()
  groupDropTargetId.value = id === draggingGroupId.value ? null : id
}

// dragend fires on a drop outside every group and on Esc too, where no drop event comes
const endGroupDrag = () => {
  draggingGroupId.value = null
  groupDropTargetId.value = null
}

const handleGroupDrop = (id) => {
  if (draggingGroupId.value) moveGroup(draggingGroupId.value, id)
  endGroupDrag()
}

const groupsNavOpen = ref(false)
const currentSectionId = ref(null)
const flashId = ref(null)
let flashTimer = null

const navEntries = computed(() =>
  sections.value.filter((s) => s.id).map((s) => ({ id: s.id, name: s.name, count: s.tiles.length }))
)

const sectionEl = (id) => boardEl.value?.querySelector(`[data-section-id="${id}"]`)

// the last group whose top has scrolled past the pane's top edge; null above the first
const sectionAtTop = () => {
  const pane = scrollViewRef.value?.getScrollElement?.()
  if (!pane) return null
  const edge = pane.getBoundingClientRect().top + 8
  let found = null
  navEntries.value.forEach((e) => {
    const el = sectionEl(e.id)
    if (el && el.getBoundingClientRect().top <= edge) found = e.id
  })
  return found
}

watch(groupsNavOpen, (open) => {
  if (open) currentSectionId.value = sectionAtTop()
})

const jumpToSection = (id) => {
  if (groups.value.find((g) => g.id === id)?.collapsed) updateGroup(id, { collapsed: false })
  currentSectionId.value = id
  nextTick(() => {
    const pane = scrollViewRef.value?.getScrollElement?.()
    const el = sectionEl(id)
    if (!pane || !el) return
    const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const from = pane.scrollTop
    const to = from + el.getBoundingClientRect().top - pane.getBoundingClientRect().top - 8
    // the perfect-scrollbar pane is overflow: hidden, where Chrome ignores both
    // scrollIntoView and `behavior: 'smooth'` — so the glide is driven here
    const start = performance.now()
    const glide = (now) => {
      const p = smooth ? Math.min(1, (now - start) / 400) : 1
      pane.scrollTop = from + (to - from) * (1 - (1 - p) ** 3)
      if (p < 1) requestAnimationFrame(glide)
    }
    requestAnimationFrame(glide)
    // lit once the glide lands, so the eye arrives before the highlight fades
    clearTimeout(flashTimer)
    flashId.value = null
    flashTimer = setTimeout(
      () => {
        flashId.value = id
        flashTimer = setTimeout(() => {
          flashId.value = null
        }, 1400)
      },
      smooth ? 450 : 0
    )
  })
}

const stepSection = (delta) => {
  const ids = navEntries.value.map((e) => e.id)
  if (!ids.length) return
  // -1 = still above the first group: down lands on it, up has nowhere to go
  const index = ids.indexOf(sectionAtTop())
  if (index < 0 && delta < 0) return
  const next = ids[Math.min(ids.length - 1, Math.max(0, index + delta))]
  if (next !== ids[index]) jumpToSection(next)
}

// A no-op while the panel is docked: picking a board there should not collapse the list.
const closeListing = () => {
  if (isCompactLayout.value) listingOpen.value = false
}

// The panel's own toggle, which closes at any width — the header toggle reopens it.
const collapseListing = () => {
  listingOpen.value = false
}
const refreshToken = ref(1)
const timer = ref(null)
const announcements = ref([])
const scrollContainerRef = ref(null)
const scrollViewRef = ref(null)

provide('getLazyScrollRoot', () => scrollViewRef.value?.getScrollElement?.() || null)
provide('lazyRefreshToken', refreshToken)
const isDashboardRendered = ref(false)
const cxoUsers = ref([])
const localDashboard = ref(cloneDeep(props.dashboard))
const isDragging = ref(false)
const isResizing = ref(false)
const pendingLayout = ref(null)
const revealing = ref(false)
let revealTimer = null

// `applyingHistory` stops undo/redo from recording their own result as a new step.
const layoutHistory = useLayoutHistory(() => props.dashboard.id)
const { canUndo, canRedo } = layoutHistory
let applyingHistory = false

const recordHistory = (snapshot) => {
  if (applyingHistory) return
  layoutHistory.record(snapshot)
}

// Assigns only — see handleRearrange. GridLayout emits synchronously during its update,
// so `applyingHistory` is still set when emitLayoutUpdate runs and skips recording the
// restored layout as a fresh step (which would destroy redo).
const applyHistory = (restored) => {
  if (!restored) return
  applyingHistory = true
  layout.value = restored
  nextTick(() => {
    applyingHistory = false
  })
}

const undo = () => applyHistory(layoutHistory.undo())
const redo = () => applyHistory(layoutHistory.redo())

/**
 * Only assigns the layout — GridLayout emits its own `layout-updated` for the change,
 * which records history and saves through the same path a drag uses. Emitting here too
 * fired two saves for one action and let the grid's collision pass feed back into it.
 */
const handleRearrange = () => {
  layout.value = rearrangeLayout(layout.value)
}

const applyFilter = (updated) => {
  dataFilter.value = updated
  emit('filter-changed', updated)
}

const handleTimeRangeChange = (range) => applyFilter({ ...dataFilter.value, ...range })

const handleAutoRefreshChange = (autorefreshMin) => {
  applyFilter({ ...dataFilter.value, autorefreshMin })
}

// The class only needs to outlive the animation; leaving it on would replay the reveal
// every time vue-grid-layout re-renders an item.
const startReveal = () => {
  clearTimeout(revealTimer)
  revealing.value = true
  revealTimer = setTimeout(() => {
    revealing.value = false
  }, 800)
}

// The panel starts open on a wide screen and closed once it would cover the board.
const COMPACT_LAYOUT_QUERY = '(max-width: 1439px)'
let layoutQuery = null
const syncCompactLayout = (event) => {
  isCompactLayout.value = event.matches
  listingOpen.value = !event.matches
}

const isTyping = (target) =>
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(target?.tagName) || target?.isContentEditable

const handleLayoutShortcut = (event) => {
  if (event.key === 'Escape') return closeListing()
  if (groups.value.length && !isTyping(event.target)) {
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey
    if (plain && event.key.toLowerCase() === 'g') {
      event.preventDefault()
      groupsNavOpen.value = true
      return
    }
    if (event.altKey && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      event.preventDefault()
      stepSection(event.key === 'ArrowDown' ? 1 : -1)
      return
    }
  }
  if (props.disabled || !(event.ctrlKey || event.metaKey)) return
  const key = event.key.toLowerCase()
  if (key === 'z' && !event.shiftKey) {
    event.preventDefault()
    undo()
  } else if (key === 'y' || (key === 'z' && event.shiftKey)) {
    event.preventDefault()
    redo()
  }
}

const dataFilter = shallowRef({
  timeType: props.dashboard.timeType || 'today',
  autorefreshMin: props.dashboard.autorefreshMin || 0,
  startDate: props.dashboard.startDate || moment().startOf('day').unix() * 1000,
  endDate: props.dashboard.endDate || moment().endOf('day').unix() * 1000,
})

const layout = shallowRef(cloneDeep(props.dashboard.dashlets || []))

// A section with its own window overrides the board's; a relative one (last 7 days…) is
// resolved now, the same way the board resolves its own.
const resolveSectionFilter = (dateFilter) => ({
  ...dataFilter.value,
  ...dateFilter,
  ...(dateFilter.timeType !== 'custom' ? getDateRangeFromOption(dateFilter.timeType) || {} : {}),
})

// Built apart from `sections` so a drag (which rebuilds sections) does not hand every tile
// a fresh filters object and defeat the v-memo on the views.
const groupFilters = computed(
  () =>
    new Map(
      groups.value
        .filter((g) => g.dateFilter)
        .map((g) => [g.id, resolveSectionFilter(g.dateFilter)])
    )
)

// The ungrouped board first, then one section per group, each with its own grid.
const sections = computed(() => {
  const grouped = new Set(groups.value.flatMap((g) => g.tileIds))
  return [
    { id: null, tiles: layout.value.filter((t) => !grouped.has(t.i)), filters: dataFilter.value },
    ...groups.value.map((g) => ({
      ...g,
      tiles: layout.value.filter((t) => g.tileIds.includes(t.i)),
      filters: groupFilters.value.get(g.id) || dataFilter.value,
    })),
  ]
})

const isBoardEmpty = computed(() => sections.value.every((s) => !s.id && !s.tiles.length))

// Provide dashboard context for child components
const dashboardContext = {
  name: 'searchBarData',
}
Object.defineProperty(dashboardContext, 'availableModules', {
  enumerable: true,
  get: () => {
    return [
      CONSTANTS.REQUEST,
      CONSTANTS.SERVICE_CATALOG,
      CONSTANTS.PROBLEM,
      CONSTANTS.CHANGE,
      CONSTANTS.RELEASE,
      CONSTANTS.PATCH,
      CONSTANTS.PROJECT,
      CONSTANTS.SOFTWARE_LICENSE,
      CONSTANTS.ASSET_HARDWARE,
      CONSTANTS.ASSET_SOFTWARE,
      CONSTANTS.ASSET_NON_IT,
      CONSTANTS.CMDB,
      CONSTANTS.TASK,
      CONSTANTS.ASSET_CONSUMABLE,
      CONSTANTS.PURCHASE,
      CONSTANTS.CONTRACT,
      CONSTANTS.DEPLOYMENT,
      CONSTANTS.VULN,
      CONSTANTS.OS_DEPLOYMENT,
    ]
  },
})
provide('dashboardContext', dashboardContext)

const gridListeners = computed(() => {
  if (isDashboardRendered.value) {
    return {
      'layout-updated': handleLayoutUpdatedFromGrid,
    }
  }
  return {}
})

// Editing a dashlet is an update of its dashboard, so it follows the server-computed flag.
const dashboardCanEdit = computed(() => Boolean(props.dashboard?.canEdit))

const formatDateTime = (timestamp) => {
  return moment(timestamp).format('MMM DD, YYYY h:mm A')
}

const getAnnouncementsRoute = () => {
  return { name: 'dashboard.announcements' }
}

const getUsers = () => {
  const filter = {
    onlyCxoUser: true,
  }
  return getUsersApi('technician', filter, {}, undefined, undefined).then((data) => {
    const users = (data.items || []).map(transformTechnicianPickerOptions)
    cxoUsers.value = users
    emit('cxoUsers', users)
  })
}

const getScrollContainer = () => {
  return scrollContainerRef.value
}

const handleManagedDashboard = (item) => {
  const apiFn = props.showManagedDashboard ? updateManagedDashboardApi : updateDashboardApi
  return apiFn(item, true).then((data) => {
    emit('dashboard-updated', data)
    return data
  })
}

const setTimer = (minutes) => {
  // Replace, never stack: without this an interval-change leaks the previous timer, which
  // keeps firing forever since onBeforeUnmount only clears the newest one.
  clearInterval(timer.value)
  if (minutes === 0 || !props.disabled) {
    return
  }
  const interval = minutes * 60 * 1000
  timer.value = setInterval(() => {
    if (dataFilter.value.timeType !== 'custom') {
      // New time window reassigns dataFilter -> filters watcher refetches visible widgets.
      const timeRange = getDateRangeFromOption(dataFilter.value.timeType)
      dataFilter.value = {
        ...dataFilter.value,
        ...(timeRange || {}),
      }
    } else {
      // Custom range never changes, so bump the token to refresh visible widgets.
      refreshToken.value++
    }
  }, interval)
}

const getAnnouncements = () => {
  getAnnouncementForTechniciansApi({}, 10, 0).then((data) => {
    announcements.value = data.items
  })
}

const handleLayoutUpdatedFromGrid = (sectionLayout) => {
  // Each section's grid only knows its own tiles, so fold its update into the full board.
  const updated = new Map(sectionLayout.map((t) => [t.i, t]))
  const updatedLayout = [
    ...layout.value.map((t) => updated.get(t.i) || t),
    ...sectionLayout.filter((t) => !layout.value.some((l) => l.i === t.i)),
  ]
  // Keep layout.value in sync so vue-grid-layout can reposition displaced items.
  layout.value = updatedLayout

  // Store pending layout but don't emit yet if dragging/resizing
  if (isDragging.value || isResizing.value) {
    pendingLayout.value = updatedLayout
  } else {
    emitLayoutUpdate(updatedLayout)
  }
}

const emitLayoutUpdate = (updatedLayout) => {
  // Index once instead of scanning the dashlets per tile: a board with a few hundred
  // tiles turned this into a quadratic walk on every drop.
  const original = new Map((props.dashboard.dashlets || []).map((d) => [d.i, d]))
  const hasChanges = updatedLayout.some((updatedItem) => {
    const originalItem = original.get(updatedItem.i)
    if (!originalItem) return true
    return Object.keys(getObjectDifference(updatedItem, originalItem)).length > 0
  })

  if (hasChanges) {
    recordHistory(updatedLayout)
    emit('layout-updated', updatedLayout)
  }
}

// ── Edge auto-scroll ─────────────────────────────────────────────────────────────
// A tile can otherwise only travel as far as the pane happens to show: the pointer runs
// into the edge, the board stops there, and nothing at the bottom can reach the top.
// Holding the pointer inside the edge band scrolls the pane instead.
const EDGE_BAND = 72 // px from the pane's edge where scrolling starts
const EDGE_MAX_STEP = 22 // px per frame, reached at the very edge

let autoScrollFrame = null
let dragPointer = null

// `dragPointer` is cleared with the auto-scroll on pointerup, which fires before the grid
// reports the drop, so the drop target reads the last position from here instead.
let lastDragPointer = null
const trackDragPointer = (event) => {
  dragPointer = event
  lastDragPointer = event
}

// Linear ramp: a crawl where the band begins, fastest against the edge itself.
const edgeScrollStep = (clientY, rect) => {
  if (clientY < rect.top + EDGE_BAND) {
    return -Math.ceil(((rect.top + EDGE_BAND - clientY) / EDGE_BAND) * EDGE_MAX_STEP)
  }
  if (clientY > rect.bottom - EDGE_BAND) {
    return Math.ceil(((clientY - (rect.bottom - EDGE_BAND)) / EDGE_BAND) * EDGE_MAX_STEP)
  }
  return 0
}

const runAutoScroll = () => {
  autoScrollFrame = requestAnimationFrame(runAutoScroll)
  const pane = scrollViewRef.value?.getScrollElement?.()
  if (!pane || !dragPointer) return
  // once a frame, not per pointermove: elementFromPoint forces a hit test each call
  dropTargetId.value = sectionUnderPointer(draggingTileId, dragPointer)

  const step = edgeScrollStep(dragPointer.clientY, pane.getBoundingClientRect())
  if (!step) return

  const from = pane.scrollTop
  pane.scrollTop += step
  if (pane.scrollTop === from) return // already at the end of the board

  // The grid derives the dragged tile's position from the board's rect, which just moved
  // under a pointer that did not. Repeating the pointer where it already is delivers that
  // difference — without it the tile rides along with the content instead of staying
  // under the cursor.
  pane.dispatchEvent(
    new PointerEvent('pointermove', {
      bubbles: true,
      cancelable: true,
      pointerId: dragPointer.pointerId,
      pointerType: dragPointer.pointerType || 'mouse',
      clientX: dragPointer.clientX,
      clientY: dragPointer.clientY,
      buttons: 1,
    })
  )
}

const stopAutoScroll = () => {
  if (autoScrollFrame === null) return
  cancelAnimationFrame(autoScrollFrame)
  autoScrollFrame = null
  dragPointer = null
  window.removeEventListener('pointermove', trackDragPointer, true)
  // a drag that ends anywhere but on the grid (Esc, pointer lost) still has to stop it
  window.removeEventListener('pointerup', stopAutoScroll, true)
  window.removeEventListener('pointercancel', stopAutoScroll, true)
}

const startAutoScroll = () => {
  if (autoScrollFrame !== null) return
  window.addEventListener('pointermove', trackDragPointer, true)
  window.addEventListener('pointerup', stopAutoScroll, true)
  window.addEventListener('pointercancel', stopAutoScroll, true)
  autoScrollFrame = requestAnimationFrame(runAutoScroll)
}

const handleItemMove = (i, newX, newY) => {
  // the grid's drag never cancels the browser's own selection, which would sweep every tile
  if (!isDragging.value) window.getSelection()?.removeAllRanges()
  isDragging.value = true
  draggingTileId = i
  dragSourceId.value = groupOf(i)?.id || ''
  startAutoScroll()
}

// Tiles cannot cross grids while dragging, so the section under the pointer at drop
// time decides where the tile lives; its grid coordinates carry over and compact there.
let draggingTileId = null
// the section the dragged tile currently hovers, outlined so the drop has a visible target
const dropTargetId = ref(undefined)
const dragSourceId = ref('')
// the ungrouped board is a valid drop but not outlined: only groups read as containers
const isDropTarget = (id) => Boolean(id) && dropTargetId.value === id && id !== dragSourceId.value

const sectionUnderPointer = (tileId, pointer) => {
  if (!pointer) return undefined
  const tile = boardEl.value?.querySelector(`[data-tile-id="${tileId}"]`)
  const previous = tile?.style.pointerEvents
  if (tile) tile.style.pointerEvents = 'none'
  const target = document
    .elementFromPoint(pointer.clientX, pointer.clientY)
    ?.closest('[data-section-id]')
  if (tile) tile.style.pointerEvents = previous
  return target?.dataset.sectionId
}

const moveTileToSection = (tileId, sectionId) => {
  if (sectionId === undefined || sectionId === (groupOf(tileId)?.id || '')) return
  groups.value.forEach((g) => {
    if (g.tileIds.includes(tileId)) {
      updateGroup(g.id, { tileIds: g.tileIds.filter((id) => id !== tileId) })
    }
  })
  if (sectionId) addTiles(sectionId, [tileId])
}

// the tile menu's "Move to group" lists every group except the one the tile is already in
provide('tileGroups', {
  isGrouped: (tileId) => Boolean(groupOf(tileId)),
  targetsFor: (tileId) => {
    const currentId = groupOf(tileId)?.id
    return sections.value
      .filter((s) => s.id && s.id !== currentId)
      .map((s) => ({ id: s.id, name: s.name, count: s.tiles.length }))
  },
  move: moveTileToSection,
})

const handleItemMoved = (i, newX, newY) => {
  // Called when drag ends - sync layout.value and emit
  isDragging.value = false
  const target = sectionUnderPointer(i, lastDragPointer)
  stopAutoScroll()
  lastDragPointer = null
  draggingTileId = null
  dropTargetId.value = undefined
  if (pendingLayout.value) {
    layout.value = pendingLayout.value
    emitLayoutUpdate(pendingLayout.value)
    pendingLayout.value = null
  }
  moveTileToSection(i, target)
}

const handleItemResize = (i, newH, newW) => {
  // Called during resize - just set flag
  isResizing.value = true
}

const handleItemResized = (i, newH, newW) => {
  // Called when resize ends - sync layout.value and emit
  isResizing.value = false
  if (pendingLayout.value) {
    layout.value = pendingLayout.value
    emitLayoutUpdate(pendingLayout.value)
    pendingLayout.value = null
  }
}

/** Duplicates the tile, not the widget: same widget id, fresh guid, dropped beneath the original. */
const handleDuplicateItem = (item) => {
  const copy = {
    ...cloneDeep(item),
    // Bug M1: the copy kept the note's id, so editing one rewrote both
    ...(item.type === 'free_text' ? { id: generateId() } : {}),
    i: `${item.i}-copy-${layout.value.length}`,
    y: item.y + item.h,
  }
  layout.value = [...layout.value, copy]
  const group = groupOf(item.i)
  if (group) addTiles(group.id, [copy.i])
  // Bug M1: the copy was not saved until some later save happened to run
  emit('layout-updated', layout.value)
}

// layout is only re-seeded from props on a dashboard switch, so drop the tile here too
const handleRemoveItem = (guid) => {
  layout.value = layout.value.filter((l) => l.i !== guid)
  recordHistory(layout.value)
  emit('layout-updated', layout.value)
}

// only a fresh read from the server re-seeds the groups; a layout save keeps the sections
// array it already had, so in-flight group edits are not clobbered
watch(
  [() => props.dashboard.id, () => props.dashboard.sections],
  () => hydrateGroups(props.dashboard),
  { immediate: true }
)

// Bug B1: a note's text changes while its id stays the same, so compare whole tiles.
const sameTiles = (a, b) => a.length === b.length && a.every((t, i) => isEqual(t, b[i]))
watch(
  () => props.dashboard.dashlets,
  (dashlets) => {
    if (isDragging.value || isResizing.value || !dashlets) return
    const byId = (list) => [...list].sort((x, y) => String(x.i).localeCompare(String(y.i)))
    if (!sameTiles(byId(dashlets), byId(layout.value))) layout.value = cloneDeep(dashlets)
  }
)

let unregisterSaver = null
watch(
  () => props.dashboard.id,
  (id) => {
    unregisterSaver?.()
    unregisterSaver = id
      ? registerGroupsSaver(id, () => emit('layout-updated', layout.value))
      : null
    loadBoardOverride(id)
  },
  { immediate: true }
)

watch(
  () => props.dashboard.id,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      layout.value = cloneDeep(props.dashboard.dashlets || [])
      layoutHistory.init(layout.value)
      startReveal()
      // Reset the view to the top when switching dashboards (the scroll container
      // is reused, so it would otherwise retain the previous scroll position).
      nextTick(() => scrollViewRef.value?.scrollToTop())
    }
  }
)

watch(
  () => props.dashboard,
  (newValue) => {
    let timeRange = {}
    if (newValue.timeType !== 'custom') {
      timeRange = getDateRangeFromOption(newValue.timeType)
    }
    dataFilter.value = {
      timeType: newValue.timeType || 'today',
      autorefreshMin: newValue.autorefreshMin || 0,
      startDate: newValue.startDate || moment().startOf('day').unix() * 1000,
      endDate: newValue.endDate || moment().endOf('day').unix() * 1000,
      ...(timeRange || {}),
    }
    localDashboard.value = cloneDeep(newValue)
  },
  // The board hands down a frozen dashboard and replaces it wholesale, so identity is
  // already the change signal — a deep watch just walks the whole payload for nothing.
  { immediate: true }
)

watch(
  () => dataFilter.value.autorefreshMin,
  (newVal) => {
    setTimer(newVal)
  },
  { immediate: true }
)

onMounted(() => {
  getAnnouncements()
  getUsers()
  isDashboardRendered.value = true
  layoutHistory.init(layout.value)
  startReveal()
  window.addEventListener('keydown', handleLayoutShortcut)
  layoutQuery = window.matchMedia(COMPACT_LAYOUT_QUERY)
  syncCompactLayout(layoutQuery)
  layoutQuery.addEventListener('change', syncCompactLayout)
})

onBeforeUnmount(() => {
  unregisterSaver?.()
  layoutQuery?.removeEventListener('change', syncCompactLayout)
  stopAutoScroll()
  clearInterval(timer.value)
  clearTimeout(revealTimer)
  clearTimeout(flashTimer)
  window.removeEventListener('keydown', handleLayoutShortcut)
})

defineExpose({
  getScrollContainer,
})
</script>

<style lang="less" scoped>
// tile titles live inside DashboardTile; the size comes from the board's layout settings
.dashboard-view-container :deep(.db-tile-head h5) {
  font-size: var(--db-tile-title-size);
}
</style>
