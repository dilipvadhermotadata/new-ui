<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getReportPluginListApi } from '@modules/integration/report-plugin-api'

defineOptions({ name: 'ReportPluginPicker' })

const props = defineProps({
  searchable: { type: Boolean, default: true },
  fetchFn: { type: Function, default: undefined },
})

const unassignedValue = ref()
const options = ref([])

const getOptions = async () => {
  try {
    const { items } = props.fetchFn ? await props.fetchFn() : await getReportPluginListApi()

    options.value = items.map((o) => ({
      text: o.name,
      key: o.name,
    }))
  } catch (err) {
    console.error('Failed to fetch report plugin list:', err)
  }
}

// Load on mount
onMounted(() => {
  getOptions()
})
</script>
