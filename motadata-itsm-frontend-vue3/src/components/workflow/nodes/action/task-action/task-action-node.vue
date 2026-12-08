<template>
  <CreateTaskActionInput
    v-model="formData"
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
  />
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { defaultTaskForWorkflow } from '@data/task'
import CreateTaskActionInput from './create-task-action-input.vue'

defineOptions({ name: 'TaskActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const formData = useActionFormData(props, emit, {
  actionType: 'addtask',
  serverActionType: 'createTaskAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
  fallback: () => ({ ...defaultTaskForWorkflow }),
})

const node = computed(() => canvasContext?.selectedNode)

const selectedAction = computed(() => {
  return (
    (
      (canvasContext?.actionNodeSupportedActions || {})[
        node.value?.attributes?.nodeActionCategory?.key
      ] || []
    ).find((a) => a.supportedGroupTypes?.includes(node.value?.attributes?.nodeActionPropKey)) || {}
  )
})

const fieldActionTypeMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldActionTypeMap || {}
  }
  return {}
})

const fieldDetailsMap = computed(() => {
  if (selectedAction.value) {
    return selectedAction.value.fieldDetailsMap || {}
  }
  return {}
})

onMounted(() => {
  emit('output-change', {
    model: constants.TASK,
    type: 'record',
  })
})
</script>
