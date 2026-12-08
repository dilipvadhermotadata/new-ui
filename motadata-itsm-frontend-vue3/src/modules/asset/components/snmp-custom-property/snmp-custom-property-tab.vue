<template>
  <div class="flex flex-col flex-1 min-h-0">
    <!-- Same pill switcher as the other detail tabs' sub-filters. -->
    <CustomTabs v-model="currentTab" :tabs="tabs" bare class="mb-3" />

    <ScalarValuePropertyTab v-if="currentTab === 'scalar'" :resource-id="resourceId" />
    <TabularPropertyValueTab v-else :resource-id="resourceId" />
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import CustomTabs from '@/components/custom-tabs/custom-tabs.vue'
import ScalarValuePropertyTab from './scalar-property-value-tab.vue'
import TabularPropertyValueTab from './tabular-property-value-tab.vue'

defineOptions({
  name: 'SnmpCustomPropertyTab',
})

defineProps({
  resourceId: { type: Number, required: true },
})

const { tc } = useI18n()

const currentTab = ref('scalar')

const tabs = computed(() => [
  { label: tc('scalar_property'), key: 'scalar' },
  { label: tc('tabular_property'), key: 'tabular' },
])
</script>
