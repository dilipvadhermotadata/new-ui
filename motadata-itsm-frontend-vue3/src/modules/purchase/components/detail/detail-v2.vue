<template>
  <DetailV2Shell
    :resource="resource"
    :allowed-tabs="allowedTabs"
    :active-tab-key="activeTabKey"
    layout-storage-key="purchase-detail-v2-layout"
    tour-key="order"
    scroll-top-on-tab-change
    @update:active-tab-key="emit('update:activeTabKey', $event)"
  >
    <template #header>
      <!-- PO id pill + title + actions -->
      <slot name="header">
        <HeaderV2
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :purchase-status="purchaseStatus"
          :relation-disabled="relationDisabled"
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
    </template>

    <template #primary-row>
      <!-- Status / order number / cost / cost center / dates / approval -->
      <slot name="primary-row">
        <PrimaryRowV2
          :resource="resource"
          :module-name="moduleName"
          :pending-approval-count="pendingApprovalCount"
          :cost-center-name="costCenterName"
          :vendor-name="vendorName"
        />
      </slot>
      <!-- Approval/signature status live in the meta row above; only the
           requester chip is approval-view specific, so it stays separate. -->
      <div v-if="isApproval" class="detail-v2-meta">
        <MTag :closable="false" :confirmable="false" class="cursor-text user-drawer-tag">
          {{ t('approval_requester') }}:
          <FlotoUserDrawer :user-id="approval?.createdById" />
        </MTag>
      </div>
    </template>

    <template v-if="$slots.context" #context>
      <slot name="context" />
    </template>

    <!-- Whole tab region, bar included — the my-approval view replaces it
         with its own approval-scoped tab strip (see its `v-slot="{ ticket }"`). -->
    <template v-if="$slots.tabs" #tabs="scope">
      <slot name="tabs" v-bind="scope" />
    </template>

    <template #tab-content>
      <slot name="tab-content" :active-tab-key="activeTabKey">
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
          :update-api="updateApi"
          @relation-added="emit('relation-added', $event)"
          @relation-removed="emit('relation-removed', $event)"
          @refresh-page="emit('refresh-page', $event)"
          @refresh="emit('refresh', $event)"
          @navigate-tab="emit('update:activeTabKey', $event)"
          @inner-tab-change="emit('inner-tab-change', $event)"
        />
      </slot>
    </template>

    <template #sidebar="{ activePanel, setActivePanel, sidebarWidth, isResizing }">
      <SidebarV2
        :resource="resource"
        :resource-id="resource.id"
        :module-name="moduleName"
        :disabled="disabled"
        :update-api="updateApi"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
        @refresh="emit('refresh', $event)"
      />
    </template>
  </DetailV2Shell>
</template>

<script setup>
import { provide } from 'vue'
import { useI18n } from '@/composables/useI18n'
import DetailV2Shell from '@/components/detail-card/detail-v2-shell.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'PurchaseDetailV2' })

defineProps({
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
  purchaseStatus: { type: String, default: undefined },
  /** Drives the meta bar's "Approvals N Pending" entry; the parent owns the fetch. */
  pendingApprovalCount: { type: Number, default: 0 },
  /** Resolved in detail.vue — the record carries only ids. */
  costCenterName: { type: String, default: '' },
  vendorName: { type: String, default: '' },
  /** Header "Add Relation" hides on statuses where linking is not allowed. */
  relationDisabled: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
})

const emit = defineEmits([
  'update:activeTabKey',
  'inner-tab-change',
  'update:model-value',
  'refresh',
  'refresh-page',
  'relation-added',
  'relation-removed',
])

const { t } = useI18n()

// Tells RelationContainer to hide module chips with no relations, as on the
// ticket and asset shells.
provide('ticketDetailV2', true)
</script>
