<template>
  <RequestSignatureActionInput v-model="formData" :module-name="moduleName" />
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import RequestSignatureActionInput from './request-signature-action-input.vue'

defineOptions({ name: 'RequestSignatureActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const node = computed(() => canvasContext.selectedNode)

const moduleName = computed(() => {
  if (props.selectedExecutionReferenceOutput?.serviceCatalogId) {
    return constants.SERVICE_CATALOG
  }
  return (
    props.selectedExecutionReferenceOutput?.assetModel ||
    props.selectedExecutionReferenceOutput?.model ||
    workflowContext?.workflow?.moduleName ||
    node.value?.moduleName
  )
})

const formData = useActionFormData(props, emit, {
  actionType: 'request_signature',
  serverActionType: 'RequestSignatureAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
})

if (!props.modelValue.actions || props.modelValue.actions.length === 0) {
  emit('update:modelValue', {
    actions: [
      {
        actionType: 'request_signature',
        templateConfigId: null,
        action: node.value?.attributes?.nodeActionPropKey,
      },
    ],
    actionType: 'RequestSignatureAction',
  })
}

onMounted(() => {
  emit('output-change', { noOutput: true })
})
</script>
