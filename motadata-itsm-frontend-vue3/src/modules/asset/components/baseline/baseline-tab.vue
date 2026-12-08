<template>
  <!-- The Summary / Baseline History / Variance History rail is gone; the two
       history lists now live under the History tab's type picker. -->
  <PropertyComponentProvider>
    <div class="flex flex-1 flex-col overflow-x-hidden">
      <SummaryTab
        :resource-id="resourceId"
        :resource="resource"
        :disabled="disabled"
        @refresh="$emit('refresh')"
        @navigate-tab="(tabId, options) => $emit('navigate-tab', tabId, options)"
      />
    </div>
  </PropertyComponentProvider>
</template>
<script setup>
import PropertyComponentProvider from '@modules/asset/components/propery-component-list/property-component-provider.vue'
import SummaryTab from './summary-tab/summary-tab.vue'

defineOptions({
  name: 'BaselineTab',
})

defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

defineEmits(['refresh', 'navigate-tab'])
</script>
