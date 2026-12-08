<template>
  <div class="w-full flex-1 flex flex-col">
    <div class="flex-1 overflow-auto">
      <div class="wf-approval-card rounded-lg px-3 py-2 relative">
        <!-- Remove Stage Button -->
        <div
          v-if="canRemove"
          class="justify-end absolute z-10 mx-2 my-1 top-0 right-[7px] left-[7px]"
        >
          <MTooltip placement="bottomRight">
            <template v-slot:trigger>
              <a class="text-secondary-red remove-action" @click="$emit('remove-stage')">
                <MIcon name="times-circle" size="lg" />
              </a>
            </template>
            {{ t('remove_stage') }}
          </MTooltip>
        </div>

        <!-- Stage Configuration -->
        <div class="w-full">
          <!-- Stage Subject -->
          <div class="editor-container-parent mb-3">
            <FlotoFormItem
              v-model="subject"
              :label="t('subject')"
              type="text"
              rules="required"
              :placeholder="t('enter_subject')"
            />
          </div>

          <!-- Stage Description -->
          <div class="editor-container-parent mb-3">
            <FlotoFormItem
              v-model="description"
              :label="tc('approval_description')"
              type="textarea"
              :rows="3"
              :placeholder="t('enter_description')"
            />
          </div>

          <!-- Approval Type -->
          <FlotoFormItem
            :label="t('set_decision')"
            class="approval-type-radio-group mb-3"
            :model-value="approvalType"
          >
            <MRadioGroup
              v-model="approvalType"
              as-button
              class="wf-segment"
              :options="approvalTypeOptions"
            />
          </FlotoFormItem>

          <!-- Requester Group -->
          <FlotoFormItem
            class="!mb-0.5"
            :rules="requesterGroupRules"
            :label="t('requester_group')"
            :model-value="requesterGroups"
          >
            <MultipleSelectorComboInput
              :key="`requester-${modelValue.guid}`"
              v-model="requesterGroups"
              :label="t('requester_group')"
              direct-component="FlotoRequesterGroupPicker"
              :direct-component-props="{
                multiple: true,
                asInput: true,
                mandatorySelection: true,
              }"
              is-array
              value-type="long"
              input-type="requester_group"
              skip-array-type-check
            />
          </FlotoFormItem>

          <!-- Technician Group -->
          <FlotoFormItem
            class="!mb-0.5"
            :rules="technicianGroupRules"
            :label="t('technician_group')"
            :model-value="technicianGroups"
          >
            <MultipleSelectorComboInput
              :key="`technician-${modelValue.guid}`"
              v-model="technicianGroups"
              :label="t('technician_group')"
              direct-component="FlotoTechnicianGroupPicker"
              :direct-component-props="{
                multiple: true,
                asInput: true,
                mandatorySelection: true,
              }"
              is-array
              value-type="long"
              input-type="technician_group"
              skip-array-type-check
            />
          </FlotoFormItem>

          <!-- Approver (Users) -->
          <FlotoFormItem
            class="!mb-0.5"
            :rules="usersRules"
            :label="t('set_users')"
            :model-value="users"
          >
            <MultipleSelectorComboInput
              :key="`users-${modelValue.guid}`"
              v-model="users"
              :label="tc('approver', 2)"
              direct-component="FlotoRequesterPicker"
              :direct-component-props="{
                multiple: true,
                asInput: true,
                mandatorySelection: true,
              }"
              is-array
              value-type="long"
              :input-type="['requester', 'technician']"
              skip-array-type-check
            />
          </FlotoFormItem>
        </div>
      </div>
    </div>

    <!-- Add Stage Button -->
    <div v-if="canAdd" class="flex my-2 mt-4">
      <MButton
        id="wf-add-btn"
        variant="neutral-lighter"
        :shadow="false"
        shape="circle"
        class="!px-2 wf-add-btn"
        @click="$emit('add-stage')"
      >
        <MIcon name="plus" size="sm" aria-hidden="true" />
        {{ t('add_stage') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { ApprovalTypeOptions } from '@data/approval'
import { generateId } from '@utils/id'
import MultipleSelectorComboInput from '../multiple-selector-combo-input.vue'

defineOptions({ name: 'AskForApprovalStage' })

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
  stageNumber: {
    type: Number,
    required: true,
  },
  canRemove: {
    type: Boolean,
    default: false,
  },
  canAdd: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'remove-stage', 'add-stage'])

const { t, tc } = useI18n()

const canvasContext = inject('canvasContext', null)

onMounted(() => {
  if (canvasContext?.ensurePickerData) {
    canvasContext.ensurePickerData(['technician_group', 'requester_group', 'technician'])
  }
})

const approvalTypeOptions = ApprovalTypeOptions()

// A group/user row counts as "filled" when its value array is non-empty, or its
// scalar value is a non-blank string.
function groupHasValue(g) {
  return Array.isArray(g.value) ? g.value.length > 0 : !!(g.value && g.value.trim())
}

// requester / technician / user models share one shape: read modelValue[key], seed a
// single empty row when absent, pass through already-guid'd rows, else wrap the legacy
// flat value with its origin type.
function makeGroupModel(key, originTypeKey) {
  return computed({
    get() {
      const groups = props.modelValue[key]
      if (!Array.isArray(groups) || groups.length === 0) {
        return [{ guid: generateId(), value: [], valueOriginType: 'direct' }]
      }
      if (groups[0]?.guid) {
        return groups.map((g) => ({ ...g }))
      }
      return [
        {
          guid: generateId(),
          value: groups,
          valueOriginType: props.modelValue[originTypeKey] || 'direct',
        },
      ]
    },
    set(items) {
      emit('update:modelValue', { ...props.modelValue, [key]: items })
    },
  })
}

const requesterGroups = makeGroupModel('requesterGroups', 'requesterGroupsValueOriginType')
const technicianGroups = makeGroupModel('technicianGroups', 'technicianGroupsValueOriginType')
const users = makeGroupModel('users', 'usersValueOriginType')

const isRequesterGroupEmpty = computed(() => !requesterGroups.value.some(groupHasValue))
const isTechnicianGroupEmpty = computed(() => !technicianGroups.value.some(groupHasValue))
const isUsersEmpty = computed(() => !users.value.some(groupHasValue))

// A group is required only when BOTH other approver sources are empty (at least one
// approver source must be provided).
function requiredWhenBothEmpty(a, b) {
  const isRequired = a && b
  return { required_collection: isRequired, required: isRequired }
}
const requesterGroupRules = computed(() =>
  requiredWhenBothEmpty(isTechnicianGroupEmpty.value, isUsersEmpty.value)
)
const technicianGroupRules = computed(() =>
  requiredWhenBothEmpty(isRequesterGroupEmpty.value, isUsersEmpty.value)
)
const usersRules = computed(() =>
  requiredWhenBothEmpty(isRequesterGroupEmpty.value, isTechnicianGroupEmpty.value)
)

const approvalType = computed({
  get() {
    return props.modelValue.approvalType
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, approvalType: value })
  },
})

const subject = computed({
  get() {
    return props.modelValue.subject
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, subject: value })
  },
})

const description = computed({
  get() {
    return props.modelValue.description
  },
  set(value) {
    emit('update:modelValue', { ...props.modelValue, description: value })
  },
})
</script>

<style lang="less" scoped src="./ask-for-approval-stage.less"></style>
