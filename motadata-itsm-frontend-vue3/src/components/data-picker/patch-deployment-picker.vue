<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="unassignedValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getDeploymentPoliciesApi } from '@/modules/patch-management/api/deployment-policy-api'

defineOptions({ name: 'PatchDeploymentPicker' })

const props = defineProps({
  modelValue: {
    type: [String, Number, Array],
    default: undefined,
  },
})

const emit = defineEmits(['update:modelValue'])

const patchDeploymentOptions = ref([])
const unassignedValue = null

const options = patchDeploymentOptions

const handleUpdate = (value) => {
  emit('update:modelValue', value)
}

onMounted(async () => {
  try {
    const { items } = await getDeploymentPoliciesApi({})
    patchDeploymentOptions.value = items.map((d) => ({
      key: d.id,
      text: d.name,
      value: d.id,
    }))
  } catch (error) {
    console.error('Failed to fetch deployment policies:', error)
  }
})
</script>
