<template>
  <FlotoFixedView class="detail-v2-root">
    <slot name="header">
      <HeaderV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        @edit="emit('edit')"
      >
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" :module-name="moduleName" />
    </slot>

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- The survey's description, laid out as a ticket description, scrolls
               away with the column above the tabs. -->
          <div class="detail-v2-left-header">
            <div class="mx-[var(--detail-gutter)] mt-3">
              <div class="dv2-desc-header flex items-center gap-2 mb-2">
                <FlotoUserDrawer show-avatar :size="24" :user-id="resource.createdBy" />
                <span class="dv2-desc-time">{{
                  t('created_at_ago', {
                    date: datetime(resource.createdAt),
                    ago: timeago(resource.createdAt),
                  })
                }}</span>
              </div>
              <FlotoReadMore
                v-if="hasDescription"
                with-icon
                :height="4 * 23"
                class="ml-7 text-start text-[length:var(--text-base)]"
              >
                <!-- eslint-disable-next-line vue/no-v-html -- sanitized below -->
                <div class="dv2-desc-text" v-html="descriptionSafe" />
              </FlotoReadMore>
            </div>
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
                  <MTabPane v-for="tab in visibleTabs" :key="tab.id">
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
              <!-- Order matters: the tab's own `disabled` (the survey form's design-only
                   lock) wins over the host's, as on the legacy page. -->
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                :disabled="tabsDisabled || tabComponentProps.disabled"
                :resource-id="resource.id"
                :module-name="moduleName"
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
        :watcher="watcher"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
      />
    </div>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { sanitizeHtml } from '@/composables/useSanitize'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import ResizeHandle from '@/components/resize-handle.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'UserSurveyDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  /** Closed/cancelled survey (or a disabled host): locks edit and the sidebar fields. */
  disabled: { type: Boolean, default: false },
  /** The legacy page gated tabs on the host's `disabled` only, so a closed
   *  survey keeps a working Collaboration tab. */
  tabsDisabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
  /** Default recipients for a new email in the Notifications panel. */
  watcher: { type: Object, default: undefined },
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'edit', 'refresh'])

const { t } = useI18n()

const visibleTabs = computed(() => props.allowedTabs.filter((tab) => !tab.disabled))

// Description is user-authored rich text — sanitize before v-html (stored-XSS).
const descriptionSafe = computed(() => sanitizeHtml(props.resource.description || ''))
const hasDescription = computed(() =>
  Boolean(
    String(props.resource.description ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|\s/g, '')
  )
)

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'user-survey-detail-v2-layout',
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
