<template>
  <DetailV2Shell
    :resource="resource"
    :allowed-tabs="allowedTabs"
    :active-tab-key="activeTabKey"
    layout-storage-key="computer-detail-v2-layout"
    tour-key="endpoint"
    hide-disabled-tabs
    @update:active-tab-key="emit('update:activeTabKey', $event)"
  >
    <template #header>
      <!-- Agent-status dot + ID pill + host name + actions -->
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
    </template>

    <template #primary-row>
      <!-- System health / ip / os / architecture / service pack / last refresh -->
      <slot name="primary-row">
        <PrimaryRowV2 :resource="resource" />
      </slot>
    </template>

    <template #tab-content="{ setActivePanel }">
      <slot name="tab-content" :active-tab-key="activeTabKey">
        <!-- Keyed so the parent can force a refetch after a header action. The
             disabled merge and module-name fallback stay after v-bind so they win. -->
        <component
          :is="tabComponent"
          :key="tabRenderKey"
          :resource-id="resource.id"
          :resource="resource"
          v-bind="tabComponentProps"
          :module-name="tabComponentProps.moduleName || moduleName"
          :disabled="disabled || tabComponentProps.disabled"
          :update-api="updateApi"
          @refresh="emit('refresh', $event)"
          @navigate-tab="emit('update:activeTabKey', $event)"
          @open-panel="setActivePanel"
        />
      </slot>
    </template>

    <template #sidebar="{ activePanel, setActivePanel, sidebarWidth, isResizing }">
      <SidebarV2
        :resource="resource"
        :resource-id="resource.id"
        :module-name="moduleName"
        :disabled="disabled"
        :active-panel="activePanel"
        :sidebar-width="sidebarWidth"
        :is-resizing="isResizing"
        @update:model-value="emit('update:model-value', $event)"
        @panel-change="setActivePanel"
      />
    </template>
  </DetailV2Shell>
</template>

<script setup>
import DetailV2Shell from '@/components/detail-card/detail-v2-shell.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'ComputerDetailV2' })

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
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'refresh'])
</script>
