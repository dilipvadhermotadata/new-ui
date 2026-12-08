<template>
  <div class="flex flex-1 flex-col overflow-x-hidden">
    <!-- The whole Non-IT record is its one property group, edited in place;
         it used to be a read-only preview linking to a Properties tab. -->
    <PropertyContainer
      :resource-id="resourceId"
      :resource="resource"
      :asset-config-info="assetConfigInfo"
      :module-name="moduleName"
      :disabled="disabled"
      @refresh="emit('refresh', $event)"
      @property-group-loaded="emit('property-group-loaded', $event)"
    />
  </div>
</template>

<script setup>
import PropertyContainer from '../property/property-container.vue'

defineOptions({ name: 'AssetNonItOverview' })

defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  pendingApprovalCount: { type: Number, default: 0 },
  visibleTabIds: { type: Array, default: () => [] },
  assetConfigInfo: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['navigate-tab', 'refresh', 'property-group-loaded'])
</script>
