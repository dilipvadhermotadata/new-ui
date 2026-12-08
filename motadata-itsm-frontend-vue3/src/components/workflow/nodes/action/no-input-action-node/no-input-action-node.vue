<template>
  <FlotoFormItem v-if="showClearDetailsOnArchive" :label="__t('clear_details_on_archive')">
    <MCheckboxGroup v-model="clearDetailsOnArchive" class="w-full !mt-0.5">
      <MCheckbox
        v-for="option in clearDetailOptions"
        :key="option.value"
        :value="option.value"
        class="!w-fit"
      >
        {{ option.text }}
      </MCheckbox>
    </MCheckboxGroup>
  </FlotoFormItem>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'

defineOptions({ name: 'NoInputActionNode' })

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { tc, __t } = useI18n()
const canvasContext = inject('canvasContext')

const showClearDetailsOnArchive = computed(
  () => canvasContext?.selectedNode?.attributes?.nodeActionPropKey === 'archive_user'
)

const clearDetailOptions = computed(() => [
  { text: tc('logon_name'), value: 'userLogOnName' },
  { text: tc('email', 1), value: 'email' },
])

const clearDetailsOnArchive = computed({
  get() {
    return props.modelValue.actions?.[0]?.clearDetailsOnArchive || []
  },
  set(value) {
    const [action = {}] = props.modelValue.actions || []
    emit('update:modelValue', {
      ...props.modelValue,
      actions: [{ ...action, clearDetailsOnArchive: value }],
    })
  },
})

const actionTypeMap = {
  approval_reminder: 'ApprovalReminderAction',
  user: 'UserAction',
  sync_rule: 'ExecuteSyncRuleAction',
  priority_matrix: 'UpdatePriorityByPriorityMatrixAction',
  generate_barcode: 'GenerateBarcodeAction',
  relation: 'RelationAction',
  approval: 'ApprovalWorkflowAction',
  update_eosl_data: 'UpdateEoslDataAction',
}

function emitDescription() {
  const node = canvasContext.selectedNode
  if (node?.attributes?.nodeActionPropKey) {
    const actionLabel = __t(node.attributes.nodeActionPropKey)
    emit('description-change', actionLabel)
  }
}

onMounted(() => {
  const node = canvasContext.selectedNode
  if (
    !node ||
    !node.attributes ||
    !node.attributes.nodeActionCategory ||
    !node.attributes.nodeActionPropKey
  ) {
    return
  }
  const selectedAction =
    (
      (canvasContext.actionNodeSupportedActions || {})[node.attributes.nodeActionCategory.key] || []
    ).find((a) => a.supportedGroupTypes?.includes(node.attributes.nodeActionPropKey)) || {}
  const actionType = actionTypeMap[selectedAction.type]
  const savedClearDetails = props.modelValue.actions?.[0]?.clearDetailsOnArchive
  emit('update:modelValue', {
    ...props.modelValue,
    actions: [
      {
        actionType: selectedAction.type,
        action: node.attributes.nodeActionPropKey,
        ...(savedClearDetails ? { clearDetailsOnArchive: savedClearDetails } : {}),
      },
    ],
    actionType: actionType,
  })
  if (selectedAction.type === 'user') {
    emit('output-change', {
      model: constants.USER,
      type: 'record',
    })
  } else {
    emit('output-change', {
      noOutput: true,
    })
  }
  emitDescription()
})
</script>
