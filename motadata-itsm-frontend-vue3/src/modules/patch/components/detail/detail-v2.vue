<template>
  <DetailV2Shell
    :resource="resource"
    :allowed-tabs="allowedTabs"
    :active-tab-key="activeTabKey"
    layout-storage-key="patch-detail-v2-layout"
    tour-key="patch"
    @update:active-tab-key="emit('update:activeTabKey', $event)"
  >
    <template #header>
      <!-- ID pill + title + actions -->
      <slot name="header">
        <HeaderV2
          :resource="resource"
          :module-name="moduleName"
          :source-view="sourceView"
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
    </template>

    <template #primary-row>
      <!-- Category / severity / approval status / release date / kb number -->
      <slot name="primary-row">
        <PrimaryRowV2 :resource="resource" />
      </slot>
    </template>

    <!-- The active tab's own component decides whether to fill the bar's filter pills. -->
    <template v-if="$slots['tab-extra']" #tab-extra="scope">
      <slot name="tab-extra" v-bind="scope" />
    </template>

    <template #tab-content="{ setActivePanel }">
      <slot name="tab-content" :active-tab-key="activeTabKey">
        <!-- Keyed so the parent can force a refetch: after an add made from the
             header, re-selecting the current tab would keep the pre-add fetch. -->
        <component
          :is="tabComponent"
          :key="tabRenderKey"
          :disabled="disabled || tabComponentProps.disabled"
          :resource-id="resource.id"
          :module-name="moduleName"
          :resource="resource"
          v-bind="tabComponentProps"
          :update-api="updateApi"
          @refresh="emit('refresh')"
          @navigate-tab="emit('update:activeTabKey', $event)"
          @open-panel="setActivePanel"
        />
      </slot>
    </template>

    <template #sidebar="{ activePanel, setActivePanel, sidebarWidth, isResizing }">
      <SidebarV2
        :resource="resource"
        :resource-id="resource.id"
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
import DetailV2Shell from '@/components/detail-card/detail-v2-shell.vue'
import SidebarV2 from './sidebar-v2/index.vue'
import HeaderV2 from './header-v2.vue'
import PrimaryRowV2 from './primary-row-v2.vue'

defineOptions({ name: 'PatchDetailV2' })

defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  sourceView: { type: String, default: 'patch' },
  updateApi: { type: Function, required: true },
  allowedTabs: { type: Array, default: () => [] },
  activeTabKey: { type: String, default: undefined },
  tabComponent: { type: [Object, Function], default: null },
  tabComponentProps: { type: Object, default: () => ({}) },
  /** Bump to force the active tab body to remount and refetch. */
  tabRenderKey: { type: Number, default: 0 },
})

const emit = defineEmits(['update:activeTabKey', 'update:model-value', 'refresh', 'edit'])
</script>
