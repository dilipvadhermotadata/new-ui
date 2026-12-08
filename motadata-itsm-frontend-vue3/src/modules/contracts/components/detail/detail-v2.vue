<template>
  <DetailV2Shell
    :resource="resource"
    :allowed-tabs="allowedTabs"
    :active-tab-key="activeTabKey"
    layout-storage-key="contract-detail-v2-layout"
    tour-key="contract"
    scroll-top-on-tab-change
    @update:active-tab-key="emit('update:activeTabKey', $event)"
  >
    <template #header>
      <!-- Contract id pill + title + actions -->
      <slot name="header">
        <HeaderV2
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :update-api="updateApi"
          @relation-added="emit('relation-added', $event)"
          @edit="editOpen = true"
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
      <!-- Created / status / vendor / cost / type / owner -->
      <slot name="primary-row">
        <PrimaryRowV2
          :resource="resource"
          :module-name="moduleName"
          :vendor-name="vendorName"
          :contract-type-name="contractTypeName"
        />
      </slot>
    </template>

    <template v-if="$slots.context" #context>
      <slot name="context" />
    </template>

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
          @refresh="emit('refresh', $event)"
          @navigate-tab="emit('update:activeTabKey', $event)"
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
        :notification-watcher="notificationWatcher"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
        @refresh="emit('refresh', $event)"
        @edit="editOpen = true"
      />
    </template>

    <template #after-body>
      <!-- Both the header pencil and the sidebar's expand icon open this. -->
      <EditContractPopover
        v-if="!disabled"
        :open="editOpen"
        :resource="resource"
        :module-name="moduleName"
        :update-api="updateApi"
        @update:open="editOpen = $event"
      />
    </template>
  </DetailV2Shell>
</template>

<script setup>
import { ref, provide } from 'vue'
import DetailV2Shell from '@/components/detail-card/detail-v2-shell.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import EditContractPopover from './edit-contract-popover.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'ContractDetailV2' })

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
  /** Resolved in detail.vue — the record carries only ids. */
  vendorName: { type: String, default: '' },
  contractTypeName: { type: String, default: '' },
  /** Default recipients/body for a new email notification. */
  notificationWatcher: { type: Object, default: () => ({}) },
})

const emit = defineEmits([
  'update:activeTabKey',
  'update:model-value',
  'refresh',
  'relation-added',
  'relation-removed',
])

const editOpen = ref(false)

// Tells RelationContainer to hide module chips with no relations, as on the
// ticket and purchase shells.
provide('ticketDetailV2', true)
</script>
