<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    v-model="modelValue"
    :options="computedOptions"
    :searchable="true"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { searchImagesApi } from '../os-deployment-api'

defineOptions({ name: 'OsImagePicker' })

const props = defineProps({
  modelValue: [String, Number, Array],
  options: { type: Array, default: null },
})

const emit = defineEmits(['update:model-value'])

const modelValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:model-value', val),
})

const fetchedOptions = ref([])

const computedOptions = computed(() => {
  if (props.options !== null) {
    return props.options
  }
  return fetchedOptions.value
})

onMounted(() => {
  if (props.options === null) {
    searchImagesApi()
      .then(({ items }) => {
        fetchedOptions.value = items.map((img) => ({
          text: img.displayName || img.name,
          key: img.id,
        }))
      })
      .catch(() => {
        fetchedOptions.value = []
      })
  }
})
</script>
