<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    @update:model-value="$emit('update:model-value', $event)"
  />
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useDeploymentPolicyStore } from '@/state/deployment-policy/deploymentPolicyStore'

defineOptions({ name: 'DeploymentPolicyPicker' })

const props = defineProps({
  modelValue: {
    type: [String, Number, Array],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:model-value'])

const store = useDeploymentPolicyStore()
const unassignedValue = null

const options = computed(() => store.options)

const handleUpdate = (value) => {
  emit('update:modelValue', value)
}

onMounted(async () => {
  await store.fetch()
})
</script>
