<template>
  <component :is="overviewComponent" v-bind="{ ...$props, ...$attrs }" />
</template>

<script setup>
import { computed } from 'vue'
import constants from '@/constants'
import HardwareOverview from './hardware-overview.vue'
import SoftwareOverview from './software-overview.vue'
import NonItOverview from './non-it-overview.vue'
import ConsumableOverview from './consumable-overview.vue'

defineOptions({ name: 'AssetOverviewTab', inheritAttrs: false })

// Each asset type gets its own overview; they all render through
// `overview-layout.vue`, so only the sections and their data differ. CMDB and
// anything new fall back to the hardware overview, which drops the
// computer-only cards when the module isn't a real computer.
const OVERVIEW_BY_MODULE = {
  [constants.ASSET_SOFTWARE]: SoftwareOverview,
  [constants.ASSET_NON_IT]: NonItOverview,
  [constants.ASSET_CONSUMABLE]: ConsumableOverview,
}

const props = defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  pendingApprovalCount: { type: Number, default: 0 },
  visibleTabIds: { type: Array, default: () => [] },
  computerPropertiesSupported: { type: Boolean, default: true },
  /** Type config from detail.vue; the property groups render from its `property` list. */
  assetConfigInfo: { type: Object, default: () => ({}) },
})

const overviewComponent = computed(() => OVERVIEW_BY_MODULE[props.moduleName] || HardwareOverview)
</script>
