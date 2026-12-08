<template>
  <FlotoFixedView class="detail-v2-root">
    <!-- Header: ID pill + title + actions -->
    <slot name="header">
      <HeaderV2 :resource="resource" :is-portal="isPortal" @edit="emit('edit')">
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #title-append>
          <slot name="title-append" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <!-- Meta bar: status / created / folder / read count / approval -->
    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" :is-portal="isPortal" />
    </slot>

    <!-- Body: left content + right sidebar -->
    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- Must stay the FIRST child: a sticky element only holds its offset
               while its natural position is above the line. -->
          <ArticleNavigator v-if="activeTabKey === 'article'" :scroller="getLeftScrollEl()" />

          <!-- Tab bar -->
          <div class="detail-v2-tabs-wrap">
            <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
              <!-- --sticky gives the Affixed bar its own opaque background. -->
              <MTab
                v-model:activeKey="localActiveTabKey"
                size="small"
                class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
              >
                <MTabPane v-for="tab in allowedTabs" :key="tab.id">
                  <template #tab>
                    <!-- No glyphs: the reference KB tab strip has none. -->
                    <div class="flex items-center">
                      <span>{{ tab.name }}</span>
                    </div>
                  </template>
                </MTabPane>
              </MTab>
            </MAffix>
          </div>

          <!-- Tab body -->
          <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
            <slot name="tab-content" :active-tab-key="activeTabKey">
              <!-- Keyed so the parent can force a refetch after a header action. -->
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                :disabled="disabled || tabComponentProps.disabled"
                :module-name="moduleName"
                :resource="resource"
                v-bind="tabComponentProps"
                @refresh="emit('refresh')"
              />
            </slot>
          </div>
        </FlotoScrollView>
      </div>

      <!-- Resize handle -->
      <ResizeHandle @resize-start="startResize" />

      <!-- Right sidebar -->
      <SidebarV2
        :resource="resource"
        :resource-id="resource.id"
        :module-name="moduleName"
        :disabled="disabled"
        :update-api="updateApi"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        :is-portal="isPortal"
        :review-count="reviewCount"
        :latest-review="latestReview"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
        @refresh="emit('refresh', $event)"
        @open-reviews="reviewsOpen = true"
      />
    </div>

    <!-- Reviews drawer — opened from the sidebar's review summary card. -->
    <ReviewsDrawer
      v-if="fetchConversations"
      :open="reviewsOpen"
      :resource="resource"
      :module-name="moduleName"
      :fetch-fn="fetchConversations"
      :is-portal="isPortal"
      :count="reviewCount"
      :render-key="tabRenderKey"
      @update:open="reviewsOpen = $event"
      @refresh="emit('refresh')"
    />
    <GuidedTour
      v-model:open="isTourOpen"
      variant="detail"
      :steps="tourSteps"
      @finish="onTourFinish"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, provide } from 'vue'
import ResizeHandle from '@/components/resize-handle.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'
import ArticleNavigator from './tabs/article-navigator.vue'
import ReviewsDrawer from './reviews-drawer.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'
import GuidedTour from '@/components/guided-tour.vue'

defineOptions({ name: 'KnowledgeDetailV2' })

// Ticket and asset provide the same marker; the shared approval and relation
// containers read it to pick the V2 layout instead of the legacy one.
provide('ticketDetailV2', true)

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
  /** Support-portal article view; gating lives in useKnowledgeFields.js. */
  isPortal: { type: Boolean, default: false },
  /** Omitted (not logged in) hides the panel rather than mounting a dead one. */
  fetchConversations: { type: Function, default: undefined },
  reviewCount: { type: Number, default: undefined },
  latestReview: { type: Object, default: undefined },
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'refresh', 'edit'])

const leftScrollRef = ref(null)
const reviewsOpen = ref(false)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

// The shared layout composable ticket, asset, patch and purchase all use. The
// key is per surface so a panel chosen on the technician page cannot be
// restored into the portal's smaller panel set (DETAIL-UI-REVIEW.md P3).
const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: props.isPortal ? 'knowledge-detail-v2-layout:portal' : 'knowledge-detail-v2-layout',
})
// Requesters never see the technician rail the copy describes.
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({
  setActivePanel,
  tourKey: 'article',
  enabled: !props.isPortal,
})

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})
</script>

<!-- Geometry measured off the reference KB detail page; scoped here so
     patch/ticket keep the shared shell's own measurements. -->
<style lang="less" scoped>
:deep(.detail-v2-tab-bar .ant-tabs-nav::before) {
  border-bottom: 1px solid var(--border-color);
}
</style>
