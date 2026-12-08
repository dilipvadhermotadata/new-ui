<template>
  <PackageDeploymentForm
    v-model="formData.packageDeploymentFormData"
    :with-submit="false"
    :hidden-columns="['osArchitecture', 'fileType']"
    disable-computer-selection
    :module-name="constants.PACKAGES_REMOTE_DEPLOYMENT"
    :workflow-module="node?.moduleName"
    :available-keywords="supportedDataForKeywords.keywords"
    :allowed-keyword="allowedKeyword"
  />
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import constants from '@/constants'
import { getServiceCatalogKeywordsApi } from '@state/keyword/api'
import PackageDeploymentForm from './deploy-package-action-input.vue'

defineOptions({ name: 'DeployPackageActionNode' })

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const supportedDataForKeywords = ref({})

const node = computed(() => canvasContext?.selectedNode)

const allowedKeyword = computed(() => {
  return workflowContext?.workflow?.moduleName !== constants.ADMIN
})

const formData = useActionFormData(props, emit, {
  actionType: 'deploye_package',
  serverActionType: 'DeploymentAction',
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

// created
if (!props.modelValue.actions || props.modelValue.actions.length === 0) {
  emit('update:modelValue', {
    actions: [
      {
        actionType: 'deploye_package',
        action: node.value?.attributes?.nodeActionPropKey,
        packageDeploymentFormData: {
          action: 'install',
          configType: 'packages',
        },
      },
    ],
    actionType: 'DeploymentAction',
  })
}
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
    model: constants.REMOTE_DEPLOYMENT,
    type: 'record',
    entityId: node.value?.id,
  })
})
</script>
