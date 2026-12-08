<template>
  <DetailV2Shell
    :resource="resource"
    :allowed-tabs="allowedTabs"
    :active-tab-key="activeTabKey"
    layout-storage-key="software-license-detail-v2-layout"
    tour-key="license"
    scroll-top-on-tab-change
    @update:active-tab-key="emit('update:activeTabKey', $event)"
  >
    <template #header>
      <!-- License id pill + title + actions -->
      <slot name="header">
        <HeaderV2
          :resource="resource"
          :module-name="moduleName"
          :disabled="disabled"
          :update-api="updateApi"
          :can-allocate="!!allocationTabId"
          @allocate="handleAllocate"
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
      <!-- Created by / product / license type / utilization -->
      <slot name="primary-row">
        <PrimaryRowV2
          :resource="resource"
          :module-name="moduleName"
          :product-name="productName"
          :license-type-name="licenseType.name"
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
          ref="tabRef"
          :key="tabRenderKey"
          :disabled="
            tabComponentProps.alwaysEditable ? false : disabled || tabComponentProps.disabled
          "
          :license-type="licenseType"
          :resource-id="resource.id"
          :module-name="moduleName"
          :resource="resource"
          v-bind="tabComponentProps"
          :update-api="updateApi"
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
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
        @refresh="emit('refresh', $event)"
        @edit="editOpen = true"
      />
    </template>

    <template #after-body>
      <!-- Both the header pencil and the sidebar's expand icon open this. -->
      <EditLicensePopover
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
import { ref, computed, nextTick } from 'vue'
import DetailV2Shell from '@/components/detail-card/detail-v2-shell.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import EditLicensePopover from './edit-license-popover.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'SoftwareLicenseDetailV2' })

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
  /** The fetched license-type record; its systemName decides tabs and counters. */
  licenseType: { type: Object, default: () => ({}) },
  /** Resolved in detail.vue — the record carries only the product id. */
  productName: { type: String, default: '' },
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'refresh'])

const editOpen = ref(false)
const tabRef = ref(null)

// A license allocates to assets or to users, never both, so only one exists.
const allocationTabId = computed(
  () => (props.allowedTabs.find((t) => ['allocation', 'user_allocation'].includes(t.id)) || {}).id
)

// The header's Allocate lands on the allocation tab and opens that tab's own
// drawer. The tab change round-trips through the parent, hence the two ticks.
async function handleAllocate() {
  if (!allocationTabId.value) return
  emit('update:activeTabKey', allocationTabId.value)
  await nextTick()
  await nextTick()
  tabRef.value?.openAllocate?.()
}
</script>
