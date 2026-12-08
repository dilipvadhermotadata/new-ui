<template>
  <IntegrationPluginActionInput
    v-model="formData"
    :available-keywords="supportedDataForKeywords.keywords"
    :module-name="node?.moduleName"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
    keyword-placement="bottomLeft"
    :allowed-keyword="allowedKeyword"
  />
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import IntegrationPluginActionInput from './integration-plugin-action-input.vue'

defineOptions({ name: 'IntegrationPluginActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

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
    ).find((a) => a.propKey === node.value?.attributes?.nodeActionPropKey) || {}
  )
})

const fieldActionTypeMap = computed(() => {
  return selectedAction.value.fieldActionTypeMap || {}
})

const fieldDetailsMap = computed(() => {
  return selectedAction.value.fieldDetailsMap || {}
})

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
})

const formData = useActionFormData(props, emit, {
  actionType: 'integration_plugin',
  serverActionType: 'IntegrationPluginAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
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
    model: 'integration_plugin',
    type: 'json',
  })
})
</script>
