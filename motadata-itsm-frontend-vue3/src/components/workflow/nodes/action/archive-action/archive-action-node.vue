<template>
  <span></span>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'

defineOptions({ name: 'ArchiveActionNode' })

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')

const node = computed(() => canvasContext?.selectedNode)

onMounted(() => {
  // Initialize the archive action with proper action type
  emit('update:modelValue', {
    ...props.modelValue,
    actions: [],
    actionType: 'archiveRecordAction',
  })
  emit('output-change', {
    model: node.value?.moduleName,
    type: 'record',
  })
})
</script>
