<template>
  <div>
    <div
      class="wf-item-head cursor-pointer rounded-lg px-1 py-0.5 transition-colors hover:bg-(--accordion-bg-hover)"
      @click="onHeaderClick"
    >
      <span class="wf-item-pill !self-center">{{
        __t('branch_number', { number: index + 1 })
      }}</span>
      <div class="wf-item-head-actions flex items-center gap-1">
        <MButton
          variant="transparent"
          class="!px-1 !py-0 !flex !items-center"
          :aria-label="t('collapse')"
          @click="emit('toggle-collapse')"
        >
          <MIcon
            :name="collapsed ? 'chevron-down' : 'chevron-up'"
            class="page-secondary-text-color"
            aria-hidden="true"
          />
        </MButton>
        <MButton
          variant="transparent"
          class="!px-1 !py-0 !flex !items-center"
          :aria-label="t('duplicate')"
          @click="emit('duplicate')"
        >
          <MIcon name="copy" size="md" class="page-secondary-text-color" aria-hidden="true" />
        </MButton>
        <MButton
          v-if="canRemove"
          variant="transparent"
          class="wf-item-delete"
          :aria-label="t('remove')"
          @click="emit('remove')"
        >
          <MIcon name="trash-alt" size="md" class="text-secondary-red" aria-hidden="true" />
        </MButton>
      </div>
    </div>
    <div
      v-if="everExpanded"
      v-show="!collapsed"
      class="px-3 pt-3 pb-1 mb-3 rounded-lg bg-(--accordion-bg-hover)"
    >
      <FlotoFormItem
        v-model="formData.description"
        :label="tc('name')"
        rules="required"
        :vid="`branch-${index}-name`"
      />

      <!-- Condition Type Selector -->
      <FlotoFormItem class="mb-4" :model-value="conditionType">
        <MRadioGroup
          v-model="conditionType"
          as-button
          class="wf-segment"
          :options="conditionTypeOptions"
        />
      </FlotoFormItem>

      <!-- Condition Builder (default) -->
      <FlotoFormItem
        v-if="conditionType === 'qualification'"
        :model-value="formData.condition"
        rules="required_qualification"
        :vid="`branch-${index}-condition`"
      >
        <IfElseList
          qual-type="batchQual"
          :model-value="formData.condition"
          :module-name="workflowContext.workflow.moduleName"
          :sub-module-name="workflowContext.subModuleName"
          :qualification-options="qualificationOptions"
          :available-asset-type="availableAssetType"
          :use-description="true"
          show-labels
          :max-days="365"
          is-branch
          @update:model-value="formData.condition = $event"
        />
      </FlotoFormItem>

      <!-- Expression Input -->
      <FlotoFormItem
        v-else-if="conditionType === 'expression'"
        :label="t('expression')"
        rules="required"
        :vid="`branch-${index}-expression`"
        :model-value="expressionValue"
      >
        <ExpressionBuilder
          v-model="expressionValue"
          :hide-output-type="true"
          @update:model-value="handleExpressionChange"
        />
      </FlotoFormItem>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted, inject, defineAsyncComponent } from 'vue'
import { useI18n } from '@/composables/useI18n'
import IfElseList from '../if_else/if-else-list.vue'

const ExpressionBuilder = defineAsyncComponent(
  () => import('../expression-builder/expressionBuilder.vue')
)

defineOptions({ name: 'BranchInput' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: { type: Object, required: true },
  index: { type: Number, required: true },
  collapsed: { type: Boolean, default: false },
  supportedQualificationData: { type: Array, default: () => [] },
  availableAssetType: { type: String, default: '' },
  sourceNodeModel: { type: String, default: '' },
  canRemove: { type: Boolean, default: true },
})

const emit = defineEmits(['update:modelValue', 'remove', 'duplicate', 'toggle-collapse'])

const formData = reactive({ ...props.modelValue })
const expressionValue = ref('')

function onHeaderClick(event) {
  if (event.target.closest('.wf-item-head-actions')) return
  emit('toggle-collapse')
}

// Latches on first expand and never resets, so the body is built once and then kept by
// v-show — re-opening a branch must not re-pay the qualification builder's mount cost.
const everExpanded = ref(!props.collapsed)
watch(
  () => props.collapsed,
  (c) => (everExpanded.value ||= !c)
)

const isApiModel = computed(() => props.sourceNodeModel === 'api')

const conditionTypeOptions = computed(() => {
  if (isApiModel.value) {
    return [{ text: tc('expression'), value: 'expression' }]
  }
  return [
    { text: tc('condition'), value: 'qualification' },
    { text: tc('expression'), value: 'expression' },
  ]
})

const conditionType = computed({
  get() {
    if (isApiModel.value) {
      return 'expression'
    }
    return formData?.conditionType || 'qualification'
  },
  set(value) {
    handleConditionTypeChange(value)
  },
})

const qualificationOptions = computed(() => {
  const qualifications = (props.supportedQualificationData || []).length
    ? props.supportedQualificationData
    : canvasContext?.supportData?.qualifications || []

  return (qualifications || []).filter(
    (q) =>
      ![
        'request_related_to',
        'request_merged_to',
        'request.id',
        'problem.id',
        'change.id',
        'release.id',
      ].includes(q.value)
  )
})

watch(
  formData,
  () => {
    emit('update:modelValue', { ...formData })
  },
  { deep: true }
)

onMounted(() => {
  expressionValue.value = formData?.expression || ''
})

function handleConditionTypeChange(newType) {
  formData.conditionType = newType

  if (newType === 'qualification') {
    formData.condition = { groups: [], operators: [], qualType: 'batchQual' }
    formData.expression = undefined
    expressionValue.value = ''
  } else if (newType === 'expression') {
    formData.condition = undefined
    formData.expression = expressionValue.value
  }
}

function handleExpressionChange(expression) {
  expressionValue.value = expression
  formData.expression = expressionValue.value
  formData.conditionType = 'expression'
}
</script>

<style lang="less" scoped>
// The branch container is soft grey (--neutral-lightest-fade). Inside it, force the
// condition card (.wf-condition-card, rendered by the nested IfElseList) to WHITE so
// the condition block stands out ON the grey branch card. Scoped to the branch, so
// the if/else node's condition card (which sits on the white drawer) is unaffected.
.branch-input-container :deep(.wf-condition-card) {
  background: var(--page-background-color) !important;
}
</style>
