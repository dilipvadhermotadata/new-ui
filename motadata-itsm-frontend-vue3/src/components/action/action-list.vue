<template>
  <div class="flex flex-col">
    <TransitionGroup name="placeholder">
      <template v-for="action in actions" :key="action.guid">
        <div class="flex flex-col px-2 pt-3 bg-gradient bordered border-neutral-light rounded">
          <ActionInput
            :model-value="action"
            :action-options="actionOptions"
            :show-labels="showLabels"
            :use-description="useDescription"
            :action-size="actionSize"
            :value-size="valueSize"
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :use-cc-email="useCcEmail"
            :use-email-content="useEmailContent"
            :use-sms-content="useSmsContent"
            v-bind="$attrs"
            @change="handleChange(action.guid, $event)"
            @remove="handleRemoveAction(action.guid)"
          />
        </div>
        <MDivider />
      </template>
    </TransitionGroup>
    <div class="flex mb-2">
      <MButton
        v-if="maxAllowedAction ? actions.length < maxAllowedAction : true"
        variant="primary"
        outline
        class="!flex items-center"
        @click="addNewAction"
      >
        <MIcon class="mx-1" name="plus-circle" /> {{ t('add_module', { module: tc('action') }) }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import FindIndex from 'lodash/findIndex'
import ActionInput from './action-input.vue'
import { useWorkflowPickerDataLoader } from '@/components/workflow/composables/useWorkflowPickerDataLoader'

defineOptions({ name: 'ActionList' })

const { t, tc } = useI18n()
const { ensurePickerData } = useWorkflowPickerDataLoader()

const props = defineProps({
  modelValue: { type: Array, required: true },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  actionOptions: { type: Array, required: true },
  useDescription: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: false },
  actionSize: { type: Number, default: 4 },
  valueSize: { type: Number, default: 4 },
  useEmailContent: { type: Boolean, default: true },
  useSmsContent: { type: Boolean, default: true },
  maxAllowedAction: { type: Number, default: undefined },
  useCcEmail: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const actions = ref(props.modelValue || [])

// Pre-load picker data only when left-side action types change (not right-side values)
const basicInputTypes = ['dropdown', 'text', 'textarea', 'number']

watch(
  () => (actions.value || []).map((a) => a.action),
  (actionKeys) => {
    if (!actionKeys.length || !props.moduleName) return
    const inputTypes = [
      ...new Set(
        actionKeys
          .map((key) => props.actionOptions.find((o) => o.value === key)?.inputType)
          .filter((t) => t && !basicInputTypes.includes(t))
      ),
    ]
    if (inputTypes.length > 0) {
      ensurePickerData(inputTypes, props.moduleName)
    }
  },
  { immediate: true }
)

watch(actions, (newVal) => {
  emit('update:modelValue', newVal)
})

watch(
  () => props.modelValue,
  (newVal) => {
    actions.value = newVal || []
  }
)

function collectActions() {
  return actions.value
}

function handleRemoveAction(guid) {
  actions.value = actions.value.filter((t) => t.guid !== guid)
}

function handleChange(guid, change) {
  const index = FindIndex(actions.value, { guid })
  if (index !== -1) {
    actions.value = [
      ...actions.value.slice(0, index),
      { ...actions.value[index], ...change },
      ...actions.value.slice(index + 1),
    ]
  }
}

function addNewAction() {
  actions.value = [...actions.value, { guid: generateId() }]
}

defineExpose({ collectActions })
</script>
