<template>
  <FlotoFixedView class="detail-v2-root">
    <slot name="header">
      <HeaderV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :edit-disabled="editDisabled"
        :status-editable="statusEditable"
        @status-change="emit('status-change', $event)"
      >
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #title-extra>
          <slot name="title-extra" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <slot name="primary-row">
      <PrimaryRowV2
        :resource="resource"
        :module-name="moduleName"
        :approval="isApproval ? approval : undefined"
      />
    </slot>

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- Movement context scrolls away with the column, laid out as change/release:
               the stage workflow first, then the remark as the record's description. -->
          <div class="detail-v2-left-header">
            <div v-if="isTransfer" class="mx-[var(--detail-gutter)]">
              <TransferStagesV2 :resource="resource" :module-name="moduleName" />
            </div>

            <div class="mx-[var(--detail-gutter)] mt-3">
              <div class="dv2-desc-header flex items-center gap-2 mb-2">
                <FlotoUserDrawer show-avatar :size="24" :user-id="resource.createdById" />
                <span class="dv2-desc-time">{{
                  t('created_at_ago', {
                    date: datetime(resource.createdTime),
                    ago: timeago(resource.createdTime),
                  })
                }}</span>
                <!-- Files live in the sidebar's Attachments panel; the count opens it. -->
                <span
                  v-if="attachmentCount"
                  class="dv2-desc-attachments flex shrink-0 items-center gap-1 ml-auto cursor-pointer"
                  role="button"
                  tabindex="0"
                  :aria-label="tc('attachment', 2)"
                  @click="setActivePanel('attachments')"
                  @keydown.enter.space.prevent="setActivePanel('attachments')"
                >
                  <MIcon name="lucide-paperclip" size="xs" />
                  {{ attachmentCount }}
                </span>
              </div>
              <FlotoReadMore
                v-if="hasRemark"
                with-icon
                :height="4 * 23"
                class="ml-7 text-start text-[length:var(--text-base)]"
              >
                <!-- eslint-disable-next-line vue/no-v-html -- sanitized below -->
                <div class="dv2-desc-text" v-html="remarkSafe" />
              </FlotoReadMore>
            </div>
          </div>

          <!-- Whole tab region, bar included — the my-approval view replaces it
               with its own approval-scoped tab strip. -->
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
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                :disabled="tabsDisabled || tabComponentProps.disabled"
                :resource-id="resource.id"
                :module-name="tabComponentProps.moduleName || moduleName"
                :resource="resource"
                v-bind="tabComponentProps"
                :update-api="updateApi"
                :is-approval="isApproval"
                @refresh-page="emit('refresh-page', $event)"
              />
            </div>
          </slot>
        </FlotoScrollView>
      </div>

      <ResizeHandle @resize-start="startResize" />

      <SidebarV2
        :resource="resource"
        :resource-id="resource.id"
        :module-name="moduleName"
        :disabled="disabled"
        :update-api="updateApi"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        :is-draft="isDraft"
        :is-transfer-received="isTransferReceived"
        :is-approval="isApproval"
        :status-editable="statusEditable"
        :attachments-disabled="disabled || editDisabled"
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
import TransferStagesV2 from './transfer-stages-v2.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'AssetMovementDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  /** The legacy page gated tabs on the host's `disabled` only, so a completed
   *  movement keeps a working Approvals tab. */
  tabsDisabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
  isDraft: { type: Boolean, default: false },
  isTransferReceived: { type: Boolean, default: false },
  editDisabled: { type: Boolean, default: false },
  statusEditable: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
})

const emit = defineEmits([
  'update:activeTabKey',
  'update:model-value',
  'status-change',
  'refresh-page',
])

const { t, tc } = useI18n()

const isTransfer = computed(() => props.resource.movementType === 'asset_transfer')

// Remark is user-authored rich text — sanitize before v-html (stored-XSS).
const remarkSafe = computed(() => sanitizeHtml(props.resource.remark || ''))
const hasRemark = computed(() =>
  Boolean(
    String(props.resource.remark ?? '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|\s/g, '')
  )
)
const attachmentCount = computed(() => (props.resource.fileAttachments || []).length)

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'asset-movement-detail-v2-layout',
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
