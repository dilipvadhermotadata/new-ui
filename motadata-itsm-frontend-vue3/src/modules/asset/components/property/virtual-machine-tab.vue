<template>
  <div class="flex flex-col flex-1 min-h-0">
    <!-- Same pill switcher as the other detail tabs' sub-filters. -->
    <CustomTabs v-model="currentTab" :tabs="tabs" bare class="mb-3" />

    <CPUAllocation
      v-if="currentTab === 'cpu_allocation'"
      :key="currentTab"
      :resource-id="resourceId"
      :module-name="moduleName"
    />
    <MemoryAllocation
      v-else
      :key="currentTab"
      :resource-id="resourceId"
      :module-name="moduleName"
    />
  </div>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import CPUAllocation from './cpu-allocation.vue'
import MemoryAllocation from './memory-allocation.vue'

defineOptions({ name: 'VirtualMachineTab' })

defineProps({
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

const { tc } = useI18n()
const currentTab = ref('cpu_allocation')

const tabs = [
  { key: 'cpu_allocation', label: tc('cpu_allocation') },
  { key: 'memory_allocation', label: tc('memory_allocation') },
]
</script>
