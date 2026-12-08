<template>
  <div>
    <FlotoFormItem
      :validation-label="t('workflowModule.action')"
      rules="required"
      :model-value="modelValue.branches"
    >
      <BranchList
        ref="branchList"
        :model-value="modelValue.branches"
        :supported-qualification-data="supportedQualificationData"
        :available-asset-type="availableAssetType"
        :source-node-model="sourceNodeModel"
        :show-labels="true"
        @update:model-value="handleBranchesChange"
      />
    </FlotoFormItem>
    <!-- Default Branch Section -->
    <div
      class="branch-input-container px-3 pt-3 pb-1.5 mb-2 rounded-lg bg-[var(--accordion-bg-hover)]"
    >
      <div class="font-medium mb-1">{{ __t('default_branch') }}</div>
      <div class="mb-2 text-sm text-neutral-light">
        {{ __t('executed_when_no_branch_conditions_are_met') }}
      </div>
      <FlotoFormItem
        v-model="defaultBranchFormData.description"
        :label="tc('name')"
        rules="required"
        class="mb-0"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, watch, inject } from 'vue'
import { generateId } from '@utils/id'
import { useI18n } from '@/composables/useI18n'
import BranchList from './branch-list.vue'

defineOptions({ name: 'BranchNode' })

const { t, tc, __t } = useI18n()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({
      branches: [],
      defaultBranch: { branchId: generateId(), description: '' },
    }),
  },
  supportedQualificationData: { type: Array, default: () => [] },
  availableAssetType: { type: String, default: '' },
  sourceNodeModel: { type: String, default: '' },
})

const emit = defineEmits(['update:modelValue'])

const defaultBranchFormData = computed(
  () =>
    props.modelValue.defaultBranch || { branchId: generateId(), description: __t('default_branch') }
)

watch(
  () => props.modelValue,
  (val) => {
    let needsUpdate = false
    const updated = { ...val }
    if (!updated.defaultBranch) {
      updated.defaultBranch = {
        branchId: generateId(),
        description: '',
      }
      needsUpdate = true
    }
    if (!updated.branches || updated.branches.length === 0) {
      updated.branches = [
        {
          branchId: generateId(),
          description: __t('branch_number', { number: 1 }),
          conditionType: 'qualification',
          condition: { groups: [], operators: [], qualType: 'batchQual' },
        },
      ]
      needsUpdate = true
    }
    if (needsUpdate) {
      emit('update:modelValue', updated)
    }
  },
  { immediate: true, deep: true }
)

function handleBranchesChange(branches) {
  emit('update:modelValue', { ...props.modelValue, branches })
}
</script>
