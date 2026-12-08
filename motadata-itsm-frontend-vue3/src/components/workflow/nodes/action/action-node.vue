<template>
  <FlotoContentLoader :loading="loading">
    <template
      v-if="
        !loading &&
        (Object.keys(selectedAction).length > 0 ||
          [
            'create_entry',
            'create_incident',
            'update_incident',
            'update_entry',
            'get_record',
            'get_records',
            'get_service_request',
            'get_service_requests',
            'archive_entry',
            'create_service_request',
            'update_service_request',
            'ask_for_approval',
            'request_signature',
            'create_announcement',
            ...ANNOUNCEMENT_STATE_ACTIONS,
          ].includes(node?.attributes?.nodeActionPropKey))
      "
    >
      <UserActionNode
        v-if="
          node?.attributes?.nodeActionCategory?.key === 'user' &&
          ['create_entry', 'update_entry'].includes(node?.attributes?.nodeActionPropKey)
        "
        v-model="formData"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <UpdateActionNode
        v-else-if="
          node?.attributes?.nodeActionPropKey === 'update_entry' ||
          node?.attributes?.nodeActionPropKey === 'update_incident'
        "
        v-model="formData"
        :available-asset-type="availableAssetType"
        :selected-execution-reference-output="selectedExecutionReferenceOutput"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <EmailActionNode
        v-else-if="selectedAction.type === 'email'"
        v-model="formData"
        :use-cc-email="useCcEmail"
        :selected-execution-reference-output="selectedExecutionReferenceOutput"
        :use-description="useDescription"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <SmsActionNode
        v-else-if="selectedAction.type === 'sms'"
        v-model="formData"
        @description-change="$emit('description-change', $event)"
        @output-change="$emit('output-change', $event)"
      />
      <PluginActionNode
        v-else-if="selectedAction.type === 'plugin'"
        v-model="formData"
        :selected-execution-reference-output="selectedExecutionReferenceOutput"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <APIActionNode
        v-else-if="selectedAction.type === 'api'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <TaskActionNode
        v-else-if="selectedAction.type === 'task'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <AddTaskActionNode
        v-else-if="selectedAction.type === 'addtask'"
        v-model="formData"
        :selected-execution-reference-output="selectedExecutionReferenceOutput"
        @description-change="$emit('description-change', $event)"
        @output-change="$emit('output-change', $event)"
      />
      <SmartFieldActionNode
        v-else-if="selectedAction.type === 'smart_field'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <DeployPackageActionNode
        v-else-if="selectedAction.type === 'deploye_package'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <AppActionNode
        v-else-if="selectedAction.type === 'app'"
        v-model="formData"
        :selected-execution-reference-node="selectedExecutionReferenceNode"
        @output-change="$emit('output-change', $event)"
      />
      <CreateTicketActionNode
        v-else-if="selectedAction.type === 'create_ticket'"
        v-model="formData"
      />
      <!-- TODO: pending refactor action type -->
      <IntegrationPluginActionNode
        v-else-if="selectedAction.type === 'integration_plugin'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <ModuleRelationActionNode
        v-else-if="selectedAction.type === 'module_relation'"
        v-model="formData"
        @description-change="$emit('description-change', $event)"
        @output-change="$emit('output-change', $event)"
      />
      <AnnouncementActionNode
        v-else-if="isAnnouncementAction"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <CreateRecordNode
        v-else-if="
          node?.attributes?.nodeActionPropKey === 'create_entry' ||
          node?.attributes?.nodeActionPropKey === 'create_incident'
        "
        v-model="formData"
        :available-asset-type="availableAssetType"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <CreateServiceRequestActionNode
        v-else-if="
          node?.attributes?.nodeActionPropKey === 'create_service_request' ||
          node?.attributes?.nodeActionPropKey === 'update_service_request'
        "
        v-model="formData"
        :type="
          node?.attributes?.nodeActionPropKey === 'create_service_request' ? 'create' : 'update'
        "
        :available-asset-type="availableAssetType"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <!-- TODO: Need to handle create service request -->
      <NoInputActionNode
        v-else-if="
          [
            'approval_reminder',
            'user',
            'sync_rule',
            'priority_matrix',
            'generate_barcode',
            'relation',
            'approval',
            'update_eosl_data',
          ].indexOf(selectedAction.type) >= 0
        "
        v-model="formData"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <AutoAssignmentActionNode
        v-else-if="selectedAction.type === 'custom_field'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <GetRecordNode
        v-else-if="
          ['get_record', 'get_service_request'].indexOf(node?.attributes?.nodeActionPropKey) >= 0
        "
        v-model="formData"
        :available-asset-type="availableAssetType"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <GetRecordsNode
        v-else-if="ARRAY_OUTPUT_ACTION_KEYS.includes(node?.attributes?.nodeActionPropKey)"
        v-model="formData"
        :available-asset-type="availableAssetType"
        @output-change="$emit('output-change', $event)"
        @description-change="$emit('description-change', $event)"
      />
      <ArchiveActionNode
        v-else-if="node?.attributes?.nodeActionPropKey === 'archive_entry'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <WarrantySyncActionNode
        v-else-if="selectedAction.type === 'warranty'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <AskForApprovalActionNode
        v-else-if="node?.attributes?.nodeActionPropKey === 'ask_for_approval'"
        v-model="formData"
        @output-change="$emit('output-change', $event)"
      />
      <RequestSignatureActionNode
        v-else-if="selectedAction.type === 'request_signature'"
        v-model="formData"
        :selected-execution-reference-output="selectedExecutionReferenceOutput"
        @output-change="$emit('output-change', $event)"
      />
      <FlotoNoData v-else />
    </template>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, inject, onMounted } from 'vue'
import { ARRAY_OUTPUT_ACTION_KEYS } from '../../helpers/module-rules'
import UpdateActionNode from './update-action/update-action-node.vue'
import CreateRecordNode from './create-record/create-record-node.vue'
import CreateServiceRequestActionNode from './create-service-request-action/create-service-request-node.vue'
import EmailActionNode from './email-action/email-action-node.vue'
import SmsActionNode from './sms-action/sms-action-node.vue'
import PluginActionNode from './plugin-action/plugin-action-node.vue'
import APIActionNode from './api-action/api-action-node.vue'
import TaskActionNode from './task-action/task-action-node.vue'
import AddTaskActionNode from './addtask-action/addtask-action-node.vue'
import SmartFieldActionNode from './smart-field-action/smart-field-action-node.vue'
import DeployPackageActionNode from './deploy-package-action/deploy-package-action-node.vue'
import AppActionNode from './app-action/app-action-node.vue'
import CreateTicketActionNode from './create-ticket-action/create-ticket-action-node.vue'
import IntegrationPluginActionNode from './integration-plugin-action/integration-plugin-action-node.vue'
import ModuleRelationActionNode from './module-relation-action/module-relation-action-node.vue'
import NoInputActionNode from './no-input-action-node/no-input-action-node.vue'
import AnnouncementActionNode from './announcement-action/announcement-action-node.vue'
import ArchiveActionNode from './archive-action/archive-action-node.vue'
import GetRecordNode from './get-record/get-record-node.vue'
import GetRecordsNode from './get-records/get-records-node.vue'
import AutoAssignmentActionNode from './auto-assignment-action/auto-assignment-action-node.vue'
import WarrantySyncActionNode from './warranty-sync-action/warranty-sync-action-node.vue'
import AskForApprovalActionNode from './ask-for-approval-action/ask-for-approval-action-node.vue'
import RequestSignatureActionNode from './request-signature-action/request-signature-action-node.vue'
import UserActionNode from './user-action/user-action-node.vue'

defineOptions({ name: 'ActionNode' })

// The backend's supported-action list may not describe these yet, so `selectedAction`
// comes back empty — match on the node's own action key, which is always set.
const ANNOUNCEMENT_STATE_ACTIONS = ['enable_announcement', 'disable_announcement']

const props = defineProps({
  modelValue: { type: Object, required: true },
  availableAssetType: { type: String, default: '' },
  selectedExecutionReferenceNode: { type: String, default: '' },
  useCcEmail: { type: Boolean, default: false },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
  // eslint-disable-next-line
  useDescription: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const canvasContext = inject('canvasContext')

const loading = ref(true)

const formData = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const node = computed(() => canvasContext.selectedNode)

const selectedAction = computed(() => {
  if (
    !node.value?.attributes?.nodeActionCategory?.key ||
    !node.value?.attributes?.nodeActionPropKey
  ) {
    return {}
  }

  const categoryKey = node.value.attributes.nodeActionCategory.key
  const propKey = node.value.attributes.nodeActionPropKey

  const supportedActions = (canvasContext.actionNodeSupportedActions || {})[categoryKey] || []

  if (Array.isArray(supportedActions)) {
    return supportedActions.find((a) => a.supportedGroupTypes?.includes(propKey)) || {}
  }

  return {}
})

const isAnnouncementAction = computed(
  () =>
    ['announcement', 'announcement_state'].includes(selectedAction.value.type) ||
    ANNOUNCEMENT_STATE_ACTIONS.includes(node.value?.attributes?.nodeActionPropKey)
)

function getSupportedActions() {
  if (
    !node.value?.attributes?.nodeActionCategory?.key ||
    !node.value?.attributes?.nodeActionPropKey
  ) {
    loading.value = false
    return
  }

  const categoryKey = node.value.attributes.nodeActionCategory.key
  const propKey = node.value.attributes.nodeActionPropKey

  const supportedActions = (canvasContext.actionNodeSupportedActions || {})[categoryKey] || []

  if (
    Array.isArray(supportedActions) &&
    supportedActions.find((a) => a.supportedGroupTypes?.includes(propKey))
  ) {
    loading.value = false
    return supportedActions.find((a) => a.supportedGroupTypes?.includes(propKey))
  }

  canvasContext.setActionNodeSupportedActions(categoryKey).then(() => {
    loading.value = false
  })
}

onMounted(() => {
  getSupportedActions()
})
</script>
