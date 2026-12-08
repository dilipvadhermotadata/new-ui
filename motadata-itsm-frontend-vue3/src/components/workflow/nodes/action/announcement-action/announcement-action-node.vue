<template>
  <AnnouncementToggleInput v-if="isToggleAction" v-model="formData" />
  <AnnouncementActionInput
    v-else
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
import AnnouncementActionInput from './announcement-action-input.vue'
import AnnouncementToggleInput from './announcement-toggle-input.vue'

const TOGGLE_ACTIONS = ['enable_announcement', 'disable_announcement']

defineOptions({ name: 'AnnouncementActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

const node = computed(() => canvasContext.selectedNode)

const isToggleAction = computed(() =>
  TOGGLE_ACTIONS.includes(node.value?.attributes?.nodeActionPropKey)
)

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
  actionType: () => (isToggleAction.value ? 'announcement_state' : 'announcement'),
  serverActionType: () => (isToggleAction.value ? 'AnnouncementStateAction' : 'AnnouncementAction'),
  action: () => node.value.attributes.nodeActionPropKey,
})

// created
if (workflowContext.workflow.moduleName === constants.SERVICE_CATALOG && workflowContext.parentId) {
  getServiceCatalogKeywordsApi(workflowContext.parentId).then((data) => {
    supportedDataForKeywords.value = data
  })
}

onMounted(() => {
  if (isToggleAction.value) {
    formData.value = { ...formData.value }
  }
  emit('output-change', {
    model: constants.ANNOUNCEMENT,
    type: 'record',
    entityId: node.value.id,
  })
})
</script>
