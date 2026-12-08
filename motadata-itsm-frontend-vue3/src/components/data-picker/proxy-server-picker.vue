<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :as-input="asInput"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    :limit="limit"
    :offset="offset"
    :model-value="modelValue"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getProxyServerConfigApi } from '@modules/patch-management/patch-management-api'

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  asInput: {
    type: Boolean,
    default: true,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  limit: {
    type: Number,
    default: undefined,
  },
  offset: {
    type: Number,
    default: undefined,
  },
  types: {
    type: Array,
    default: () => ['configure_manually'],
  },
})

const emit = defineEmits(['update:modelValue', 'change'])

const unassignedValue = 0
const loadedProxyServers = ref([])

const options = computed(() => loadedProxyServers.value)

onMounted(() => {
  const filter = { types: props.types }

  getProxyServerConfigApi(filter).then(({ items }) => {
    loadedProxyServers.value = items.map((t) => ({
      ...t,
      text: t.name,
      key: t.id,
      // archived hides the option from the menu but still resolves an already-saved value's label
      ...(t.enabled === false ? { archived: true } : {}),
    }))
  })
})
</script>
