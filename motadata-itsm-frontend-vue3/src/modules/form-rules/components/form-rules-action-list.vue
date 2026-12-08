<template>
  <div class="flex flex-col">
    <TransitionGroup name="placeholder">
      <template v-for="action in actions" :key="action.guid">
        <div class="flex flex-col p-2 bg-neutral-lightest">
          <ActionInput
            :model-value="action"
            :action-keys="actionKeysOptions(action.action)"
            :qualification-options="qualificationOptions"
            :tab-keys="tabKeys"
            :show-labels="showLabels"
            :action-size="actionSize"
            :value-size="valueSize"
            :module-name="moduleName"
            :form-fields="formFields"
            v-bind="$attrs"
            @update:model-value="handleChange(action.guid, $event)"
            @remove="handleRemoveAction(action.guid)"
          >
          </ActionInput>
        </div>
        <MDivider />
      </template>
    </TransitionGroup>
    <div class="flex items-center mb-2">
      <MButton
        v-if="maxAllowedAction ? actions.length < maxAllowedAction : true"
        variant="primary"
        outline
        class="!flex items-center"
        @click="addNewAction"
      >
        <MIcon class="mx-1" name="plus-circle" /> {{ t('add_action') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import FindIndex from 'lodash/findIndex'
import { actionOptions } from '@data/form-rules'
import ActionInput from './form-rules-action-input.vue'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'
import { getActionFields } from '../helpers/action-field-utils'

defineOptions({ name: 'FormActionList' })

const { ensurePickerData } = useWorkflowPickerDataLoader()

const props = defineProps({
  modelValue: { type: Array, required: true },
  moduleName: { type: String, default: undefined },
  actionKeys: { type: Array, required: true },
  tabKeys: {
    type: Array,
    default() {
      return []
    },
  },
  useDescription: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: false },
  actionSize: { type: Number, default: 4 },
  valueSize: { type: Number, default: 8 },
  useEmailContent: { type: Boolean, default: true },
  useSmsContent: { type: Boolean, default: true },
  maxAllowedAction: { type: Number, default: undefined },
  formFields: { type: Array, required: true },
  qualificationOptions: { type: Array, required: true },
})

const emit = defineEmits(['update:modelValue'])

const { t } = useI18n()

const actions = ref(props.modelValue || [])
let isInternalUpdate = false

// Pre-load picker data based on field inputTypes in formFields
const basicInputTypes = ['dropdown', 'text', 'textarea', 'number']

watch(
  () => props.formFields,
  (fields) => {
    if (!fields?.length || !props.moduleName) return
    const actionFields = getActionFields(props.moduleName, fields)
    const inputTypes = [
      ...new Set(
        actionFields.map((f) => f.inputType).filter((t) => t && !basicInputTypes.includes(t))
      ),
    ]
    if (inputTypes.length > 0) {
      ensurePickerData(inputTypes, props.moduleName)
    }
  },
  { immediate: true }
)

watch(actions, (newActions) => {
  isInternalUpdate = true
  emit('update:modelValue', newActions)
  nextTick(() => {
    isInternalUpdate = false
  })
})

watch(
  () => props.modelValue,
  (newValue) => {
    if (!isInternalUpdate) {
      actions.value = newValue || []
    }
  }
)

const collectActions = () => {
  return actions.value
}

const handleRemoveAction = (guid) => {
  actions.value = actions.value.filter((t) => t.guid !== guid)
}

const handleChange = (guid, change) => {
  const index = FindIndex(actions.value, { guid })
  if (index !== -1) {
    actions.value = [
      ...actions.value.slice(0, index),
      { ...actions.value[index], ...change },
      ...actions.value.slice(index + 1),
    ]
  }
}

const addNewAction = () => {
  actions.value = [...actions.value, { guid: generateId() }]
}

const actionKeysOptions = (currentAction) => {
  let options = props.actionKeys
  if (actions.value.length && currentAction) {
    const reverseAction = actionOptions().find((a) => a.key === currentAction)
    const reverse = reverseAction?.reverse
    const reversActionValue = actions.value.find((a) => a.action === reverse)
    options = options.map((o) => {
      return {
        ...o,
        disabled:
          reversActionValue &&
          reversActionValue.value &&
          reversActionValue.value.indexOf(o.key) >= 0,
      }
    })
    return options
  }
  return options
}
</script>
