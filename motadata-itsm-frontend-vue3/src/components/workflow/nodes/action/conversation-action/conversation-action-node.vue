<template>
  <ConversationActionInput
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
import { ref, computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import ConversationActionInput from './conversation-action-input.vue'

defineOptions({ name: 'ConversationActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: true },
  useEmailContent: { type: Boolean, default: true },
  useCcEmail: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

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

const formData = useActionFormData(props, emit, {
  actionType: 'conversation',
  serverActionType: 'ConversationAction',
  action: () => node.value.attributes.nodeActionPropKey,
  fallback: () => ({
    emails: [],
    ccEmails: [],
    subject: '',
    emailContent: '',
  }),
})

// created
if (workflowContext.workflow.moduleName === constants.SERVICE_CATALOG && workflowContext.parentId) {
  getServiceCatalogKeywordsApi(workflowContext.parentId).then((data) => {
    supportedDataForKeywords.value = data
  })
}

onMounted(() => {
  emit('output-change', {
    noOutput: true,
  })
})
</script>
