<template>
  <TicketWorkActionInput
    v-model="formData"
    :available-keywords="supportedDataForKeywords.keywords"
    :module-name="node.moduleName"
    :sub-module-name="
      node.moduleName === constants.ASSET ? workflowContext.subModuleName : undefined
    "
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
    keyword-placement="bottomLeft"
  />
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import TicketWorkActionInput from './ticket-work-action-input.vue'

defineOptions({ name: 'TicketWorkActionNode' })

const props = defineProps({
  modelValue: { type: Array, required: true },
  showLabels: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})
const formData = ref({ ...((props.modelValue || [])[0] || {}) })

const node = computed(() => canvasContext.selectedNode)

const selectedAction = computed(() => {
  return (
    (
      (canvasContext.actionNodeSupportedActions || {})[
        node.value.attributes.nodeActionCategory.key
      ] || []
    ).find((a) => a.supportedGroupTypes?.includes(node.value.attributes.nodeActionPropKey)) || {}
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

watch(
  formData,
  () => {
    emit('update:modelValue', [formData.value])
  },
  { deep: true }
)

// created
if (workflowContext.workflow.moduleName === constants.SERVICE_CATALOG && workflowContext.parentId) {
  getServiceCatalogKeywordsApi(workflowContext.parentId).then((data) => {
    supportedDataForKeywords.value = data
  })
}
</script>
