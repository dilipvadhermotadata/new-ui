<template>
  <AddTaskActionInput
    v-model="formData"
    :module-name="node?.moduleName"
    :selected-execution-reference-output="selectedExecutionReferenceOutput"
    @description-change="$emit('description-change', $event)"
  />
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import constants from '@/constants'
import AddTaskActionInput from './addtask-action-input.vue'

defineOptions({ name: 'AddTaskActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const node = computed(() => canvasContext?.selectedNode)

onMounted(() => {
  emit('output-change', {
    model: constants.TASK,
    type: 'record',
  })
})
</script>
