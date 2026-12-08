<template>
  <SmartFieldActionInput
    v-model="formData"
    :module-name="node?.moduleName"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
  />
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import SmartFieldActionInput from './smart-field-action-input.vue'

defineOptions({ name: 'SmartFieldActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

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

const formData = useActionFormData(props, emit, {
  actionType: 'smart_field',
  serverActionType: 'SmartFieldAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
})

onMounted(() => {
  emit('output-change', {
    noOutput: true,
  })
})
</script>
