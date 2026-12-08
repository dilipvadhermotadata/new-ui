<template>
  <FlotoFixedView class="detail-v2-root">
    <slot name="header">
      <HeaderV2 :resource="resource" :module-name="moduleName">
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" :image="image" />
    </slot>

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <div class="detail-v2-tabs-wrap">
            <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
              <!-- --sticky: the bar is Affixed inside the scroll column, so it
                   needs its own opaque background or the body scrolls behind it. -->
              <MTab
                v-model:activeKey="localActiveTabKey"
                size="small"
                class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
              >
                <MTabPane v-for="tab in allowedTabs" :key="tab.id">
                  <template #tab>
                    <div class="flex items-center">
                      <span>{{ tab.name }}</span>
                    </div>
                  </template>
                </MTabPane>
              </MTab>
            </MAffix>
          </div>

          <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
            <component :is="tabComponent" :resource-id="resource.id" v-bind="tabComponentProps" />
          </div>
        </FlotoScrollView>
      </div>

      <ResizeHandle @resize-start="startResize" />

      <SidebarV2
        :resource="resource"
        :image="image"
        :module-name="moduleName"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @panel-change="setActivePanel"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import ResizeHandle from '@/components/resize-handle.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'OsDeploymentDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  /** The deployment's OS image, fetched by the host. */
  image: { type: Object, default: () => ({}) },
  moduleName: { type: String, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:activeTabKey'])

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'os-deployment-detail-v2-layout',
})

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

// Switching tabs mid-scroll otherwise lands the new pane part-way down.
watch(
  () => props.activeTabKey,
  async () => {
    await nextTick()
    leftScrollRef.value?.scrollToTop?.()
  }
)
</script>
