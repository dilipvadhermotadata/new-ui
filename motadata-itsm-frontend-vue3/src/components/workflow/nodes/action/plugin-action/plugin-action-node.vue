<template>
  <PluginActionInput
    v-model="formData"
    :action-options="actionOptions"
    :output-mapping-key-options="outputMappingKeyOptions"
    :module-name="node?.moduleName"
    :available-keywords="availableKeywords"
    :allowed-keyword="allowedKeyword"
  />
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import PluginActionInput from './plugin-action-input.vue'

defineOptions({ name: 'PluginActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

const node = computed(() => canvasContext?.selectedNode)

const formData = useActionFormData(props, emit, {
  actionType: 'plugin',
  serverActionType: 'PluginAction',
  action: () => node.value?.attributes?.nodeActionPropKey,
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

const actionOptions = computed(() => {
  return (
    canvasContext?.actionNodeSupportedActions?.[node.value?.attributes?.nodeActionCategory?.key] ||
    []
  )
})

const outputMappingKeyOptions = computed(() => {
  return (canvasContext?.supportValueReferenceData?.options || []).map((i) => ({
    text: i.label,
    key: i.value,
  }))
})

const availableKeywords = computed(() => {
  return supportedDataForKeywords.value.keywords
})

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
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
    model: 'plugin',
    type: 'json',
  })
})
</script>
