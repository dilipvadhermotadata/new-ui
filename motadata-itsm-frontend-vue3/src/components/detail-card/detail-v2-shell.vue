<template>
  <FlotoFixedView class="detail-v2-root">
    <slot name="header" />
    <slot name="primary-row" />

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <DetailDescription :description="resource.description" />
          <slot name="context" />

          <slot name="tabs" :get-affix-container="getTabsAffixContainer">
            <div class="detail-v2-tabs-wrap">
              <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
                <!-- --sticky: the bar is Affixed *inside* the scroll column, so it
                     needs its own opaque background or the body scrolls behind it. -->
                <MTab
                  v-model:activeKey="localActiveTabKey"
                  size="small"
                  class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
                >
                  <MTabPane v-for="tab in visibleTabs" :key="tab.id">
                    <template #tab>
                      <div class="flex items-center">
                        <span>{{ tab.name }}</span>
                      </div>
                    </template>
                  </MTabPane>
                  <!-- Per-tab filter pills sit in the bar beside the tab strip. -->
                  <template v-if="$slots['tab-extra']" #rightExtra>
                    <slot name="tab-extra" :active-tab-key="activeTabKey" />
                  </template>
                </MTab>
              </MAffix>
            </div>

            <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
              <slot
                name="tab-content"
                :active-tab-key="activeTabKey"
                :set-active-panel="setActivePanel"
              />
            </div>
          </slot>
        </FlotoScrollView>
      </div>

      <ResizeHandle @resize-start="startResize" />

      <slot
        name="sidebar"
        :active-panel="activePanel"
        :set-active-panel="setActivePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
      />
    </div>
    <slot name="after-body" />
    <GuidedTour
      v-model:open="isTourOpen"
      variant="detail"
      :steps="tourSteps"
      @finish="onTourFinish"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import DetailDescription from '@/components/detail-card/detail-description.vue'
import ResizeHandle from '@/components/resize-handle.vue'
import GuidedTour from '@/components/guided-tour.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'

defineOptions({ name: 'DetailV2Shell' })

const props = defineProps({
  resource: { type: Object, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  /** Holds the user's sidebar width; keep each module's existing key or saved widths reset. */
  layoutStorageKey: { type: String, required: true },
  tourKey: { type: String, default: undefined },
  hideDisabledTabs: { type: Boolean, default: false },
  scrollTopOnTabChange: { type: Boolean, default: false },
})

const emit = defineEmits(['update:activeTabKey'])

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: props.layoutStorageKey,
})
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({
  setActivePanel,
  tourKey: props.tourKey,
})

const visibleTabs = computed(() =>
  props.hideDisabledTabs ? props.allowedTabs.filter((t) => !t.disabled) : props.allowedTabs
)

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

// Switching tabs mid-scroll otherwise lands the new pane part-way down.
watch(
  () => props.activeTabKey,
  async () => {
    if (!props.scrollTopOnTabChange) return
    await nextTick()
    leftScrollRef.value?.scrollToTop?.()
  }
)
</script>
