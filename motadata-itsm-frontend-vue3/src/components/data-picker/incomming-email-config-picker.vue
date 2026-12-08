<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { getIncomingEmailConfigsApi } from '@/modules/it-infrastructure/it-infrastructure-api'

defineOptions({
  name: 'IncommingEmailConfigPicker',
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
  modelValue: [String, Number, Array],
})

const emit = defineEmits(['change', 'update:modelValue'])

const unassignedValue = 0
const list = ref([])
const selectedEventName = 'configSelected'

const options = computed(() => list.value)

onMounted(async () => {
  try {
    const { items } = await getIncomingEmailConfigsApi()

    const currentValue = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

    const exists = items.filter((v) => currentValue.includes(v.id))
    if (exists.length === 0) {
      emit('change', 0)
    }

    list.value = items.map((t) => ({ ...t, key: t.id }))
  } catch (err) {
    console.error('Failed to load configs:', err)
  }
})
</script>
