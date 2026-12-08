<template>
  <FlotoFormItem :label="t('auto_assignment_strategy')" :model-value="selectedAction">
    <FlotoDropdownPicker
      v-model="selectedAction"
      as-input
      searchable
      :options="autoAssignmentOptions"
    />
  </FlotoFormItem>

  <div v-if="isDefaultAutoAssignment" class="wf-trigger-banner mb-4">
    <MIcon name="info-circle" size="md" class="wf-trigger-banner__icon" />
    <span>{{ t('auto_assignment_via_admin_settings_notice') }}</span>
  </div>

  <FlotoFormItem
    v-if="showExcludedTechnicians"
    id="excluded-technicians"
    :label="tc('excluded_technician', 2)"
  >
    <FlotoTechnicianPicker v-model="excludedTechnicianIds" as-input multiple />
  </FlotoFormItem>
</template>

<script setup>
import { ref, computed, watch, inject, onMounted, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'AutoAssignmentActionNode' })

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'output-change', 'description-change'])

const { t, tc } = useI18n()

const canvasContext = inject('canvasContext')

const isInitializing = ref(true)

const node = computed(() => canvasContext?.selectedNode)

const ACTIONS_SUPPORTING_EXCLUSION = [
  'set_auto_assignment_round_robin',
  'set_auto_assignment_round_robin_login_technicians',
  'set_auto_assignment_smart_balance',
  'set_auto_assignment_smart_balance_login_technicians',
]

const autoAssignmentOptions = computed(() => {
  const actions =
    canvasContext?.actionNodeSupportedActions?.[node.value?.attributes?.nodeActionCategory?.key] ||
    []

  return actions.filter((a) => a.supportedGroupTypes?.includes('set_auto_assignment'))
})

const currentAction = computed(
  () => (props.modelValue && props.modelValue.actions && props.modelValue.actions[0]) || {}
)

function emitAction(patch) {
  const next = { ...currentAction.value, ...patch, actionType: 'custom_field' }
  if (!ACTIONS_SUPPORTING_EXCLUSION.includes(next.action)) {
    delete next.excludedTechnicianIds
  }
  emit('update:modelValue', {
    actions: [next],
    actionType: 'CustomFieldAction',
  })
}

const selectedAction = computed({
  get() {
    return currentAction.value.action || ''
  },
  set(value) {
    emitAction({ action: value })
  },
})

const showExcludedTechnicians = computed(() =>
  ACTIONS_SUPPORTING_EXCLUSION.includes(selectedAction.value)
)

const isDefaultAutoAssignment = computed(() => selectedAction.value === 'set_auto_assignment')

const excludedTechnicianIds = computed({
  get() {
    return currentAction.value.excludedTechnicianIds || []
  },
  set(value) {
    emitAction({ excludedTechnicianIds: Array.isArray(value) ? value : [] })
  },
})

watch(selectedAction, () => {
  if (isInitializing.value) return
  emitDescription()
})

function emitDescription() {
  const strategy = autoAssignmentOptions.value.find((o) => o.value === selectedAction.value)?.label

  if (strategy && strategy.trim()) {
    const strategyLabel = strategy
    const description = `${strategyLabel}`
    emit('description-change', description)
  }
}

onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['technician'])
  }
  if (!currentAction.value.action) {
    selectedAction.value = autoAssignmentOptions.value[0]?.value
  }
  emit('output-change', {
    noOutput: true,
  })
  nextTick(() => {
    isInitializing.value = false
  })
})
</script>
