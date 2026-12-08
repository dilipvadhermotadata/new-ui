<template>
  <FlotoFixedView class="detail-v2-root">
    <!-- Header: project id pill + title + actions -->
    <slot name="header">
      <HeaderV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :is-portal="isPortal"
        @edit="editOpen = true"
        @relation-added="emit('relation-added', $event)"
      >
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <!-- Meta bar: status / priority / type / owner / counters / end date -->
    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" :available-fields="availableFields" />
    </slot>

    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- Creator row + description above the tabs, as ticket lays it out; the
               creator line shows even with no description. -->
          <div class="detail-v2-left-header">
            <div class="mx-[var(--detail-gutter)] mt-3">
              <div class="dv2-desc-header flex items-center gap-2 mb-2">
                <FlotoUserDrawer
                  show-avatar
                  :size="24"
                  :user-id="resource.createdBy"
                  :disabled="isPortal"
                />
                <!-- Same wording and markup as ticket's description header. -->
                <span class="dv2-desc-time">{{
                  t('created_at_ago', {
                    date: datetime(resource.createdAt),
                    ago: timeago(resource.createdAt),
                  })
                }}</span>
                <!-- Expands the description (which reveals the list), then scrolls to
                     and flashes it. -->
                <span
                  v-if="attachmentCount"
                  class="dv2-desc-attachments flex shrink-0 items-center gap-1 ml-auto cursor-pointer"
                  role="button"
                  tabindex="0"
                  :aria-label="t('attachments')"
                  @click="focusAttachments"
                  @keydown.enter.space.prevent="focusAttachments"
                >
                  <MIcon name="lucide-paperclip" size="xs" />
                  {{ attachmentCount }}
                </span>
              </div>
              <!-- Always rendered: the attachment list lives in this slot, so a v-if
                   would strand the files of a project with no description. -->
              <FlotoReadMore
                ref="descReadMoreRef"
                with-icon
                :height="4 * 23"
                class="ml-7 text-start text-[length:var(--text-base)]"
                @update:expanded="descExpanded = $event"
              >
                <!-- eslint-disable-next-line vue/no-v-html -- sanitized above -->
                <div v-if="resource.description" class="dv2-desc-text" v-html="descriptionSafe" />
                <div v-if="showDescAttachments" ref="descAttachmentsRef" class="scroll-mt-4 !my-2">
                  <AttachmentList
                    :files="descAttachments"
                    :deletable="!attachmentsDisabled"
                    :highlighted="descAttachmentsHighlighted"
                    :zip-name="`${resource.name || 'attachments'}.zip`"
                    @remove="removeDescAttachment"
                  />
                </div>
              </FlotoReadMore>
            </div>
          </div>

          <div class="detail-v2-tabs-wrap mt-3">
            <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
              <!-- --sticky: the bar is Affixed *inside* the scroll column, so it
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
            <slot name="tab-content" :active-tab-key="activeTabKey">
              <!-- Keyed so the parent can force a refetch after a status change
                   re-plans the project. -->
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                :disabled="
                  tabComponentProps.alwaysEditable ? false : disabled || tabComponentProps.disabled
                "
                :resource-id="resource.id"
                :module-name="moduleName"
                :resource="resource"
                v-bind="tabComponentProps"
                :custom-rules="{ isAllowedWorklogAccessForTask: true }"
                :update-api="updateApi"
                @relation-added="emit('relation-added', $event)"
                @relation-removed="emit('relation-removed', $event)"
                @refresh="emit('refresh', $event)"
                @navigate-tab="emit('update:activeTabKey', $event)"
              />
            </slot>
          </div>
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
        :available-fields="availableFields"
        :disabled-fields="disabledFields"
        :is-portal="isPortal"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
        @edit="editOpen = true"
      />
    </div>
    <!-- Both the header pencil and the sidebar's expand icon open this. -->
    <EditProjectPopover
      v-if="!disabled"
      :open="editOpen"
      :resource="resource"
      :module-name="moduleName"
      :update-api="updateApi"
      :available-fields="availableFields"
      :disabled-fields="disabledFields"
      @update:open="editOpen = $event"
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
import { ref, computed, watch, nextTick, provide, onUnmounted } from 'vue'
import { sanitizeHtml } from '@/composables/useSanitize'
import { transformAttachment } from '@/data/attachment'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import ResizeHandle from '@/components/resize-handle.vue'
import { smoothScrollIntoView } from '@/utils/smooth-scroll'
import AttachmentList from '@/components/attachments/attachment-list.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'
import EditProjectPopover from './edit-project-popover.vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'
import GuidedTour from '@/components/guided-tour.vue'

defineOptions({ name: 'ProjectDetailV2' })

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
  /** Form fields present on the project form (portal: those the requester may see). */
  availableFields: { type: Array, default: () => [] },
  /** Fields the portal requester may see but not edit. */
  disabledFields: { type: Array, default: () => [] },
  isPortal: { type: Boolean, default: false },
})

const emit = defineEmits([
  'update:activeTabKey',
  'update:model-value',
  'refresh',
  'relation-added',
  'relation-removed',
])

// Tells RelationContainer to hide module chips with no relations, as on the
// ticket and purchase shells.
provide('ticketDetailV2', true)

const { t } = useI18n()

const leftScrollRef = ref(null)
const editOpen = ref(false)

// Description is user-authored rich text — sanitize before v-html (stored-XSS).
const descriptionSafe = computed(() => sanitizeHtml(props.resource?.description || ''))

// Same form/portal gating the sidebar's Activity panel applies to attachments.
const areAttachmentsHidden = computed(() => !props.availableFields.includes('fileAttachments'))
const attachmentsDisabled = computed(
  () => props.disabled || props.disabledFields.includes('fileAttachments')
)

const descAttachments = computed(() =>
  areAttachmentsHidden.value
    ? []
    : (props.resource.fileAttachments || []).map((a) => transformAttachment(a))
)
const attachmentCount = computed(() => descAttachments.value.length)

// Detaching from the description writes through the same updateApi as every
// other inline edit on this screen.
function removeDescAttachment(file) {
  props.updateApi({
    fileAttachments: (props.resource.fileAttachments || []).filter(
      (a) => a.refFileName !== file.refFileName
    ),
  })
}

const descReadMoreRef = ref(null)
const descAttachmentsRef = ref(null)
const descExpanded = ref(false)
const descAttachmentsHighlighted = ref(false)
let attachmentHighlightTimer
let attachmentScrollTimer

// Past FlotoReadMore's own 450ms re-measure, which mounting the list triggers;
// scrolling before it lands on a position the re-measure then invalidates.
const ATTACHMENT_SCROLL_DELAY_MS = 500

// Purely a function of expansion: gating on the read-more's own measure
// remounted the list mid-measurement and looped (see ticket's detail-v2).
const showDescAttachments = computed(() => descAttachments.value.length > 0 && descExpanded.value)

// The paperclip count is the way in to the list: expand, scroll, flash.
function focusAttachments() {
  descReadMoreRef.value?.expand()
  descExpanded.value = true
  descAttachmentsHighlighted.value = true
  clearAttachmentTimers()
  attachmentScrollTimer = setTimeout(() => {
    smoothScrollIntoView(descAttachmentsRef.value, { block: 'center' })
  }, ATTACHMENT_SCROLL_DELAY_MS)
  attachmentHighlightTimer = setTimeout(() => {
    descAttachmentsHighlighted.value = false
  }, 3000)
}

function clearAttachmentTimers() {
  clearTimeout(attachmentScrollTimer)
  clearTimeout(attachmentHighlightTimer)
}

onUnmounted(clearAttachmentTimers)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'project-detail-v2-layout',
})
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({
  setActivePanel,
  tourKey: 'project',
})

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

// A disabled shell must not keep a stale-open edit popover.
watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) editOpen.value = false
  }
)

// Switching tabs mid-scroll otherwise lands the new pane part-way down.
watch(
  () => props.activeTabKey,
  async () => {
    await nextTick()
    leftScrollRef.value?.scrollToTop?.()
  }
)
</script>
