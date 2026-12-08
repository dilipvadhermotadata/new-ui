<template>
  <FlotoFixedView class="detail-v2-root">
    <!-- Header: ID pill + title + actions -->
    <slot name="header">
      <HeaderV2 :resource="resource" :module-name="moduleName" :disabled="disabled">
        <template #before-title>
          <slot name="before-title" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <!-- Meta bar: status / priority / assignee / task type / due / reference -->
    <slot name="primary-row">
      <PrimaryRowV2 :resource="resource" :allowed-system-fields="allowedSystemFields" />
    </slot>

    <!-- Body: left content + right sidebar -->
    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <!-- Task context: creator + description, then the linked chip, then tabs. -->
          <div class="detail-v2-left-header">
            <div class="mx-6 mt-4">
              <div class="mb-1 flex items-start gap-2.5 text-sm whitespace-nowrap">
                <FlotoUserDrawer
                  :user-id="resource.owner"
                  class="text-base font-semibold text-detail"
                >
                  <template #default="{ mainUser }">
                    <span class="flex items-start gap-3">
                      <FlotoUserAvatar :size="24" :avatar="mainUser.avatar" />
                      {{ mainUser.name || mainUser.email }}
                    </span>
                  </template>
                </FlotoUserDrawer>
                <span class="mt-0.5 text-neutral-regular">{{
                  t('created_this_module', { module: tc('task') })
                }}</span>
                <span class="mt-2 h-1 w-1 shrink-0 rounded-full bg-neutral-lighter" />
                <span class="mt-0.5 text-neutral-regular">{{ datetime(resource.createdAt) }}</span>
                <span
                  v-if="attachments.length"
                  class="mt-0.5 ml-auto flex shrink-0 items-center gap-1 text-detail-secondary"
                >
                  <MIcon name="lucide-paperclip" size="sm" />
                  {{ attachments.length }}
                </span>
              </div>
              <FlotoReadMore with-icon :height="2 * 21" class="ml-9 text-start text-body">
                <!-- eslint-disable-next-line vue/no-v-html -- sanitized above -->
                <div
                  v-if="resource.description"
                  class="text-body leading-relaxed text-detail"
                  v-html="descriptionSafe"
                />
                <div v-if="attachments.length" class="!my-2">
                  <AttachmentList
                    :files="attachments"
                    :deletable="!disabled"
                    :zip-name="`${resource.name || 'attachments'}.zip`"
                    @remove="removeAttachment"
                  />
                </div>
              </FlotoReadMore>
            </div>

            <!-- Linked parent resource; renders nothing without a parent. -->
            <TaskDetailContainerV2 :resource="resource" class="mx-6 mt-3" />
          </div>

          <!-- Tab bar -->
          <div class="detail-v2-tabs-wrap mt-3">
            <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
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

          <!-- Tab body -->
          <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
            <slot name="tab-content" :active-tab-key="activeTabKey">
              <component
                :is="tabComponent"
                :key="tabRenderKey"
                v-bind="tabComponentProps"
                :disabled="
                  tabComponentProps.alwaysEditable ? false : disabled || tabComponentProps.disabled
                "
                :resource-id="resource.id"
                :created-at="resource.createdAt"
                :module-name="moduleName"
                :resource="resource"
                :update-api="updateApi"
                @refresh="emit('refresh')"
                @navigate-tab="localActiveTabKey = $event"
                @open-panel="setActivePanel"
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
        :disabled="disabled"
        :is-portal="isPortalLogin"
        :allowed-system-fields="allowedSystemFields"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @update:model-value="emit('update:modelValue', $event)"
        @panel-change="setActivePanel"
      />
    </div>
    <GuidedTour
      v-model:open="isTourOpen"
      variant="detail"
      :steps="tourSteps"
      @finish="onTourFinish"
    />
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed } from 'vue'
import ResizeHandle from '@/components/resize-handle.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'
import TaskDetailContainerV2 from './task-detail-container-v2.vue'
import AttachmentList from '@/components/attachments/attachment-list.vue'
import { transformAttachment } from '@/data/attachment'
import { sanitizeHtml } from '@/composables/useSanitize'
import datetime from '@/filters/datetime'
import { useI18n } from '@/composables/useI18n'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'
import GuidedTour from '@/components/guided-tour.vue'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'MyTaskDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, required: true },
  allowedSystemFields: { type: Array, default: () => [] },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
})

const emit = defineEmits(['update:activeTabKey', 'update:modelValue', 'refresh'])

const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'my-tasks-detail-v2-layout',
})
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({ setActivePanel, tourKey: 'task' })

const visibleTabs = computed(() => props.allowedTabs.filter((tab) => !tab.disabled))

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

// Description is user-authored rich text — sanitize before v-html (stored-XSS),
// same as ticket's detail-v2.vue.
const descriptionSafe = computed(() => sanitizeHtml(props.resource?.description || ''))

const attachments = computed(() =>
  (props.resource.fileAttachments || []).map((a) => transformAttachment(a))
)

function removeAttachment(file) {
  emit('update:modelValue', {
    fileAttachments: (props.resource.fileAttachments || []).filter(
      (a) => a.refFileName !== file.refFileName
    ),
  })
}
</script>
