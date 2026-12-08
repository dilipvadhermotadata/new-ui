<template>
  <div>
    <FlotoFormItem
      :validation-label="t('workflowModule.action')"
      rules="required"
      :model-value="actions"
    >
      <UpdateActionList
        ref="actionListRef"
        v-bind="$attrs"
        v-model="actions"
        :action-options="actionOptions"
        :show-labels="true"
        :use-description="true"
        :module-name="moduleName"
        :sub-module-name="subModuleName"
        :value-size="6"
        :action-size="6"
        @description-change="handleDescriptionChange"
      />
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { ref, computed, inject } from 'vue'
import { formatSetDescriptions } from '../set-description'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import UpdateActionList from '../update-action/update-action-list.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

defineOptions({ name: 'AddTaskActionInput' })

const props = defineProps({
  modelValue: { type: Object, required: true },
  showLabels: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
  selectedExecutionReferenceOutput: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:modelValue', 'description-change'])

const { t } = useI18n()
const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const actionListRef = ref(null)
const allActions = ref([])

const actions = computed({
  get() {
    return props.modelValue.actions || []
  },
  set(value) {
    emit('update:modelValue', {
      ...props.modelValue,
      actions: value,
      actionType: 'createRecordAction',
    })
  },
})

const node = computed(() => canvasContext.selectedNode)

const subModuleName = computed(() => workflowContext.subModuleName)

const sourceNodeModel = computed(() => {
  const model =
    props.selectedExecutionReferenceOutput.assetModel ||
    props.selectedExecutionReferenceOutput.model ||
    props.moduleName

  return model
})

const actionOptions = computed(() => {
  const filtered = allActions.value.filter((action) => {
    if (!action.supportedGroupTypes?.includes('create_entry') && action.propKey !== 'create_entry')
      return false

    if (!action.supportedModules || action.supportedModules.length === 0) {
      return true
    }

    const isIncluded = action.supportedModules.includes(sourceNodeModel.value)

    return isIncluded
  })

  return filtered
})

// created lifecycle - fetch supported actions
fetchSupportedActions()

function fetchSupportedActions() {
  getSupportedActionsDataApi(constants.TASK, null, null, true)
    .then((actions) => {
      allActions.value = actions
    })
    .catch(() => {
      allActions.value = []
    })
}

function handleDescriptionChange(descriptions) {
  emit('description-change', formatSetDescriptions(descriptions))
}
</script>
