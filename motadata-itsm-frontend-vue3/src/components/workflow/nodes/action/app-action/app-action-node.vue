<template>
  <AppActionInput
    v-model="formData"
    :available-keywords="supportedDataForKeywords.keywords"
    :module-name="(selectedExecutedNode && selectedExecutedNode.moduleName) || node?.moduleName"
    :app-action-supported-data="selectedAction.appActionDetails"
    :sub-module-name="
      node?.moduleName === constants.ASSET ? workflowContext?.subModuleName : undefined
    "
    :parent-id="parentId"
    :supported-app-actions="supportedAppActions"
    :use-email-content="useEmailContent"
    :field-action-type-map="fieldActionTypeMap"
    :field-details-map="fieldDetailsMap"
    :selected-app-action="selectedAppActionKey"
    keyword-placement="bottomLeft"
  />
</template>

<script setup>
import { ref, computed, inject, watch, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import { useSupportedData } from '../../../composables/useSupportedData'
import { useRoute } from 'vue-router'
import constants from '@/constants'
import { getNotificationSupportedDataApi } from '@modules/advanced-workflow/advanced-workflow-api'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import AppActionInput from './app-action-input.vue'

defineOptions({ name: 'AppActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  useEmailContent: { type: Boolean, default: true },
  selectedExecutionReferenceNode: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const route = useRoute()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

const node = computed(() => canvasContext?.selectedNode)

const selectedAppActionKey = computed(() => node.value?.attributes?.nodeActionPropKey)

const selectedExecutedNode = computed(() => {
  const nodes = canvasContext.getAllNodes()
  return nodes.find((n) => n.nodeIdentifier === props.selectedExecutionReferenceNode)
})

// Notification support data for the referenced record's module. Watching the
// moduleName rather than the whole node: the fetch only ever used that field,
// so a deep watch just refetched identical data on unrelated node edits.
const { data: supportedAppActions } = useSupportedData(
  () => selectedExecutedNode.value?.moduleName,
  (moduleName) => getNotificationSupportedDataApi(moduleName, selectedAppActionKey.value),
  { initial: () => ({}) }
)

const parentId = computed(() => {
  if (!selectedExecutedNode.value) return undefined
  const hasServiceCatalogId =
    selectedExecutedNode.value.configuration &&
    'serviceCatalogId' in selectedExecutedNode.value.configuration
  if (hasServiceCatalogId || selectedExecutedNode.value.moduleName === constants.SERVICE_CATALOG) {
    return Number(route.params.id)
  }
  return undefined
})

const formData = useActionFormData(props, emit, {
  actionType: 'app',
  serverActionType: 'appAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
  extra: () => ({ appActionType: selectedAppActionKey.value }),
  preserveModel: true,
})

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
    noOutput: true,
  })
})
</script>
