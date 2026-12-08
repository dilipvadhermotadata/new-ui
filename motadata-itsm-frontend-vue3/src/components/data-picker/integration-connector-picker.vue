<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getIntegrationConnectorsApi } from '@modules/integration/integration-connector-api'

defineOptions({ name: 'IntegrationConnectorPicker' })

const props = defineProps({
  searchable: { type: Boolean, default: false },
  onlyEnabledOptions: { type: Boolean, default: false },
  value: { type: [String, Number, Array], default: null },
})

const emit = defineEmits(['change'])

const unassignedValue = ref(0)
const loadedOptions = ref([])

const options = computed(() => {
  if (props.onlyEnabledOptions) {
    return loadedOptions.value.filter((e) => e.enabled)
  }
  return loadedOptions.value
})

onMounted(() => {
  getIntegrationConnectorsApi().then(({ items }) => {
    if (props.value) {
      const value = Array.isArray(props.value) ? props.value : [props.value]
      const exists = items.filter((v) => value.indexOf(v.id) !== -1)
      if (exists.length <= 0) {
        emit('change', 0)
      }
    }
    loadedOptions.value = items.map((i) => ({ ...i, key: i.id, text: i.name }))
  })
})
</script>
