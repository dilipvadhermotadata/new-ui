<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="plugins"
    :searchable="searchable"
    @update:modelValue="(val) => emit('update:modelValue', val)"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getPluginRegistersApi, getPluginsApi } from '@/modules/plugin-server/plugin-server-api'
import { transformAvailablePlugins } from '@/data/plugin-server'

defineOptions({ name: 'PluginPicker' })

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  registeredPluginsOnly: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue'])

const plugins = ref([])

onMounted(() => {
  if (props.registeredPluginsOnly) {
    getPluginRegistersApi({}).then(({ items }) => {
      plugins.value = items.map(transformAvailablePlugins)
    })
  } else {
    getPluginsApi().then(({ items }) => {
      plugins.value = items
    })
  }
})
</script>
