<template>
  <div class="flex! flex-col flex-1 gap-8">
    <BaselineList
      :resource-id="resourceId"
      :resource="resource"
      :disabled="disabled"
      @refresh="handleRefresh"
      @navigate-tab="(tabId, options) => $emit('navigate-tab', tabId, options)"
    />
    <VarianceList
      ref="varianceListRef"
      :resource-id="resourceId"
      :resource="resource"
      :disabled="disabled"
      @refresh="$emit('refresh')"
      @navigate-tab="(tabId, options) => $emit('navigate-tab', tabId, options)"
    />
  </div>
</template>
<script setup>
import { ref } from 'vue'
import BaselineList from './baseline-list.vue'
import VarianceList from './variance-list.vue'

defineOptions({ name: 'SummaryTab' })

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['refresh', 'navigate-tab'])

const varianceListRef = ref(null)

function handleRefresh() {
  emit('refresh')
  if (varianceListRef.value && varianceListRef.value.refresh) {
    varianceListRef.value.refresh()
  }
}
</script>
