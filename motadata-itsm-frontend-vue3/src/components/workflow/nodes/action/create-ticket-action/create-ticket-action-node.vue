<template>
  <CreateTicketActionInput
    v-model="formData"
    :available-keywords="supportedDataForKeywords.keywords"
    :module-name="node?.moduleName"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
    :target-module-name="targetModuleName"
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
    keyword-placement="bottomLeft"
    @description-change="$emit('description-change', $event)"
  />
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import CreateTicketActionInput from './create-ticket-action-input.vue'

defineOptions({ name: 'CreateTicketActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: true },
  useEmailContent: { type: Boolean, default: true },
  useCcEmail: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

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

const targetModuleName = computed(() => {
  return (selectedAction.value || {}).crossModuleActionModuleName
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
  actionType: 'create_ticket',
  serverActionType: 'createTicketAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
  fallback: () => ({
    actions: [],
  }),
})

// created
if (
  workflowContext?.workflow?.moduleName === constants.SERVICE_CATALOG &&
  workflowContext?.parentId
) {
  getServiceCatalogKeywordsApi(workflowContext.parentId).then((data) => {
    supportedDataForKeywords.value = data
  })
}

onMounted(() => {
  emit('output-change', {
    model: targetModuleName.value || node.value?.moduleName,
    type: 'record',
  })
})
</script>
