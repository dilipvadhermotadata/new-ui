<template>
  <MergeInput v-model="formData" />
</template>

<script setup>
import { computed, inject } from 'vue'
import MergeInput from './merge-input.vue'

defineOptions({ name: 'MergeNode' })

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue'])

const node = computed(() => canvasContext?.selectedNode)

const formData = computed({
  get() {
    return props.modelValue || {}
  },
  set(value) {
    emit('update:modelValue', {
      maxWaitTime: 0,
      maxWaitTimeUnit: 'hours',
      ...value,
      type: 'merge',
    })
  },
})
</script>
