<template>
  <APIFieldDetails
    v-model="formData"
    is-action-input
    :parent-id="parentId"
    :action-options="actionOptions"
    :module-name="node?.moduleName"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
    :allowed-keyword="allowedKeyword"
  />
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import APIFieldDetails from './api-field-details/api-field-details.vue'

defineOptions({ name: 'APIActionNode' })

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

const actionOptions = computed(() => {
  return canvasContext?.actionNodeSupportedActions?.[workflowContext?.workflow?.moduleName]
})

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
})

const parentId = computed(() => {
  return workflowContext?.workflow?.moduleName === constants.SERVICE_CATALOG
    ? workflowContext.parentId
    : undefined
})

const formData = useActionFormData(props, emit, {
  actionType: 'api',
  serverActionType: 'APIAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
})

onMounted(() => {
  emit('output-change', {
    model: 'api',
    type: 'json',
  })
})
</script>
