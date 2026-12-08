<template>
  <MRow class="flex-1">
    <MCol :size="12">
      <AppInstanceFields
        :model-value="instanceData"
        @update:model-value="instanceData = $event"
        :fields="fields"
      />
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'AppInstanceFieldConfiguration' })

import { computed } from 'vue'
import AppInstanceFields from './app-instance-fields.vue'

const props = defineProps({
  resource: {
    type: Object,
    default() {
      return {}
    },
  },
  modelValue: {
    type: Object,
    required: true,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const fields = computed(() => {
  return (props.resource.dynamicProperties || []).filter((p) => p.fieldType === 'form_field')
})

const instanceData = computed({
  get() {
    return props.modelValue || {}
  },
  set(instanceData) {
    emit('update:modelValue', { ...props.modelValue, ...instanceData })
  },
})
</script>
