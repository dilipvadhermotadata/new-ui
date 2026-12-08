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
      <PrimaryRowV2 :resource="resource" />
    </slot>

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- The creator line the legacy header carried, laid out as a ticket description. -->
          <div class="detail-v2-left-header">
            <div v-if="resource.createdById" class="mx-[var(--detail-gutter)] mt-3">
              <div class="dv2-desc-header flex items-center gap-2">
                <FlotoUserDrawer show-avatar :size="24" :user-id="resource.createdById" />
                <span class="dv2-desc-time">{{
                  t('created_at_ago', {
                    date: datetime(resource.createdAt),
                    ago: timeago(resource.createdAt),
                  })
                }}</span>
              </div>
            </div>
            <DetailDescription :description="resource.description" />
          </div>

          <slot name="tabs" :get-affix-container="getTabsAffixContainer">
            <div class="detail-v2-tabs-wrap mt-3">
              <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
                <!-- --sticky: the bar is Affixed inside the scroll column, so it
                     needs its own opaque background or the body scrolls behind it. -->
                <MTab
                  v-model:activeKey="localActiveTabKey"
                  size="small"
                  class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
                >
                  <template v-for="tab in allowedTabs" :key="tab.id">
                    <MTabPane v-if="!tab.disabled" :key="tab.id">
                      <template #tab>
                        <div class="flex items-center">
                          <span>{{ tab.name }}</span>
                        </div>
                      </template>
                    </MTabPane>
                  </template>
                </MTab>
              </MAffix>
            </div>

            <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                :disabled="disabled || tabComponentProps.disabled"
                :resource-id="resource.id"
                :module-name="tabComponentProps.moduleName || moduleName"
                :resource="resource"
                v-bind="tabComponentProps"
                :update-api="updateApi"
                @refresh="emit('refresh', $event)"
              />
            </div>
          </slot>
        </FlotoScrollView>
      </div>

      <ResizeHandle @resize-start="startResize" />

      <SidebarV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import ResizeHandle from '@/components/resize-handle.vue'
import DetailDescription from '@/components/detail-card/detail-description.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'AssetConfigurationDetailV2' })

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
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'refresh'])

const { t } = useI18n()

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'asset-configuration-detail-v2-layout',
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
