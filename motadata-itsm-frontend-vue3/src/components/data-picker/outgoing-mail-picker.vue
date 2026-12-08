<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    class="!border-none"
    :modelValue="modelValue"
    :options="options"
    :searchable="searchable"
    @update:modelValue="handleUpdate"
  />
</template>

<script setup>
import { ref, onMounted, watch } from 'vue'
import { getOutgoingEmailConfigsApi } from '@/modules/it-infrastructure/it-infrastructure-api'

defineOptions({ name: 'OutgoingMailPicker' })

const props = defineProps({
  searchable: { type: Boolean, default: false },
  onlyEnabledOptions: { type: Boolean, default: false },
  modelValue: [String, Number, Array],
})

const emit = defineEmits(['update:modelValue', 'change'])

const options = ref([])

const handleUpdate = (value) => {
  emit('update:modelValue', value)
  emit(
    'change',
    value,
    options.value.find((o) => o.id === value)
  )
}

const loadOptions = async () => {
  try {
    const { items } = await getOutgoingEmailConfigsApi()

    const mappedItems = items.map((i) => ({
      ...i,
      key: i.id,
    }))

    const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

    const matched = mappedItems.filter((v) => value.includes(v.id))

    if (value.length && matched.length === 0) {
      emit('update:modelValue', 0)
      emit('change', 0)
    }

    options.value = props.onlyEnabledOptions ? mappedItems.filter((e) => e.enabled) : mappedItems
  } catch (error) {
    console.error('Failed to load outgoing email configs:', error)
  }
}

onMounted(() => {
  loadOptions()
})
</script>
