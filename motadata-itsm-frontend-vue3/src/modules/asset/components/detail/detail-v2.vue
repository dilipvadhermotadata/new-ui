<template>
  <FlotoFixedView class="detail-v2-root">
    <!-- ═══ Header: agent dot · ID pill · title · actions ═══ -->
    <slot name="header">
      <HeaderV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        @edit="handleEditSubject"
        @relation-added="emit('relation-added', $event)"
      >
        <template #before-title="{ inPanel }">
          <slot name="before-title" :in-panel="inPanel" />
        </template>
        <template #codes>
          <slot name="codes" />
        </template>
        <template #title-extra>
          <slot name="title-extra" />
        </template>
        <template #actions>
          <slot name="actions" />
        </template>
      </HeaderV2>
    </slot>

    <!-- ═══ Meta bar: asset type · created · status · used by · impact ·
         managed by · system tags ═══ -->
    <slot name="primary-row">
      <PrimaryRowV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :is-approval="isApproval"
        :approval="approval"
        :eosl-data="eoslData"
        :update-api="updateApi"
        :pending-approval-count="pendingApprovalCount"
        @identifiedAsProblem="emit('identifiedAsProblem')"
      />
    </slot>

    <!-- ═══ Body: left content + right sidebar ═══ -->
    <div class="detail-v2-body">
      <div class="detail-v2-left">
        <!-- Single-outer-scroller shell, as patch/vulnerability/remote-deployment:
             the column scrolls and the Affixed tab bar pins to its top.
             `--sticky` carries the opaque background the pinned bar needs. -->
        <FlotoScrollView ref="leftScrollRef" class="detail-v2-left-scroll">
          <DetailDescription
            :description="resource.description"
            :hidden="hiddenFields.includes('description')"
          />
          <!-- Whole tab region, bar included — my-approval replaces it with its own
               approval-scoped strip, pinned via the affix container passed here. -->
          <slot name="tabs" :get-affix-container="getTabsAffixContainer">
            <div class="detail-v2-tabs-wrap">
              <MAffix :offset-top="0" :get-affix-container="getTabsAffixContainer">
                <MTab
                  v-model:activeKey="localActiveTabKey"
                  size="small"
                  class="detail-v2-tab-bar detail-v2-tab-bar--sticky"
                >
                  <MTabPane v-for="tab in tabs" :key="tab.id">
                    <template #tab>
                      <div class="flex items-center">
                        <span>{{ tab.name }}</span>
                      </div>
                    </template>
                  </MTabPane>
                </MTab>
              </MAffix>
            </div>

            <!-- The parent renders each tab body through the default slot. -->
            <div class="detail-v2-tab-content detail-v2-tab-content--in-scroll-col">
              <slot />
            </div>
          </slot>
        </FlotoScrollView>
      </div>

      <ResizeHandle @resize-start="startResize" />

      <AssetSidebarV2
        :resource="resource"
        :module-name="moduleName"
        :disabled="disabled"
        :is-approval="isApproval"
        :approval="approval"
        :access="sidebarAccess"
        :update-api="updateApi"
        :hidden-fields="hiddenFields"
        :is-required-fn="isRequiredFn"
        :single-field-rules-state-fn="singleFieldRulesStateFn"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @panel-change="setActivePanel"
        @identifiedAsProblem="emit('identifiedAsProblem')"
        @edit-property-tab="emit('edit-property-tab')"
        @edit="handleEditSubject"
      />
    </div>

    <!-- Both the header pencil and the sidebar's expand icon open this. -->
    <EditAssetPopover
      v-if="!disabled"
      :open="isEditingSubject"
      :resource="resource"
      :module-name="moduleName"
      :is-approval="isApproval"
      :allow-attachments="allowAttachments"
      :allowed-fields="allowedFields"
      :title-label="titleLabel"
      :description-label="descriptionLabel"
      :update-api="updateApi"
      @update:open="isEditingSubject = $event"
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
import { ref, computed, inject, provide, watch } from 'vue'
import { useDetailLayout } from '@/composables/useDetailLayout'
import { useDetailTour } from '@/composables/useDetailTour'
import GuidedTour from '@/components/guided-tour.vue'
import { formRulesSupportedModules } from '@data/form-rules'
import { useFormComputed } from '@/state/form/helpers'
import { formFieldRequired } from '@/composables/useFieldFilter'
import constants from '@/constants'
import DetailDescription from '@/components/detail-card/detail-description.vue'
import ResizeHandle from '@/components/resize-handle.vue'
import HeaderV2 from './header-v2.vue'
import EditAssetPopover from './edit-asset-popover.vue'
import PrimaryRowV2 from './primary-row-v2.vue'
import AssetSidebarV2 from './sidebar-v2/index.vue'
import { useDetailShortcuts } from '@/composables/keyboard/useDetailShortcuts.js'

defineOptions({ name: 'AssetDetailV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, default: 'asset_hardware' },
  disabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  /** Approval screen: `{ panels }` this approver may see; unset = everything. */
  sidebarAccess: { type: Object, default: undefined },
  eoslData: { type: Object, default: undefined },
  allowAttachments: { type: Boolean, default: true },
  allowedFields: { type: Array, default: undefined },
  titleLabel: { type: String, default: 'name' },
  descriptionLabel: { type: String, default: 'description' },
  updateApi: { type: Function, required: true },
  singleFieldRulesStateFn: { type: Function, default: () => ({}) },
  /** Tab descriptors from the parent — { id, name, count? } (already filtered). */
  tabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: 'overview' },
  /** Drives the meta bar's "Approvals N Pending" entry; the parent owns the fetch. */
  pendingApprovalCount: { type: Number, default: 0 },
})

const emit = defineEmits([
  'update:activeTabKey',
  'identifiedAsProblem',
  'edit-property-tab',
  'relation-added',
])

const formRulesContext = inject('formRulesContext', { fieldRulesState: {} })

const { sidebarWidth, activePanel, isResizing, startResize, setActivePanel } = useDetailLayout({
  storageKey: 'asset-detail-v2-layout',
})
const { isTourOpen, tourSteps, onTourFinish } = useDetailTour({
  setActivePanel,
  tourKey: props.moduleName,
})

const isEditingSubject = ref(false)

const leftScrollRef = ref(null)

// Affix defaults to the window; the column is the scroller here.
const getLeftScrollEl = () => leftScrollRef.value?.getScrollElement?.() ?? null
const getTabsAffixContainer = () => getLeftScrollEl()

// The column is the one scroller again, so a tab switch can start from the top.
const resetScrollPosition = () => {
  leftScrollRef.value?.scrollToTop?.()
}
defineExpose({ resetScrollPosition })
provide('resetScrollPosition', resetScrollPosition)

// Same flag the ticket V2 shell provides: relation/approval containers render
// their V2 (card) layout instead of the legacy tables.
provide('ticketDetailV2', true)

const isCmdb = computed(() => props.moduleName === constants.CMDB)
const idLabel = computed(() => (isCmdb.value ? props.resource.ciName : props.resource.name))

// The new detail UI renders this component, not the legacy detail.vue.
// Record shortcuts must not act on an asset under approval.
if (!props.isApproval) {
  useDetailShortcuts({
    scope: 'asset-detail',
    moduleName: props.moduleName,
    getRecordId: () => idLabel.value,
  })
}

const isFormRulesAvailable = computed(
  () =>
    formRulesSupportedModules.indexOf(constants.ASSET) >= 0 && !!formRulesContext.hasAssetFormRules
)

const hiddenFields = computed(() =>
  isFormRulesAvailable.value
    ? Object.keys(formRulesContext.fieldRulesState || {}).filter(
        (key) => (formRulesContext.fieldRulesState || {})[key].hide
      )
    : []
)

// Required = the form's own asterisk, or a form rule making it mandatory.
const formComputed = useFormComputed()
const isRequiredFn = (paramName) =>
  formFieldRequired(formComputed[`${props.moduleName}Fields`]?.() ?? [], paramName) ||
  (isFormRulesAvailable.value &&
    !!((formRulesContext.fieldRulesState || {})[paramName] || {}).mandatory)

const localActiveTabKey = computed({
  get: () => props.activeTabKey,
  set: (val) => emit('update:activeTabKey', val),
})

// One shared scroller for every tab, so a switch starts the new tab at the top
// rather than wherever the last one was left.
watch(() => props.activeTabKey, resetScrollPosition)

function handleEditSubject() {
  if (isFormRulesAvailable.value) {
    formRulesContext.handleShowEditFormModal(props.resource)
    return
  }
  isEditingSubject.value = true
}
</script>
