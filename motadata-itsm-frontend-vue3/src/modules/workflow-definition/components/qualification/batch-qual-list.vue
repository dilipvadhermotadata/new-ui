<template>
  <div class="flex flex-col">
    <TransitionGroup name="placeholder">
      <div v-for="(q, index) in groups" :key="(q.operands[0] || {}).guid">
        <div
          class="flex flex-col p-2 rounded relative"
          :class="{ 'bg-gradient bordered border-neutral-light': !disabled }"
        >
          <div v-for="(operand, operandIndex) in q.operands" :key="operand.guid">
            <QualificationInput
              class="p-2 rounded"
              :disabled="disabled"
              :model-value="operand"
              v-bind="$attrs"
              :show-labels="showLabels"
              :condition-size="conditionSize"
              :operator-size="operatorSize"
              :value-size="valueSize"
              @update:model-value="handleChange(index, operand.guid, $event)"
              @remove="handleRemoveQualification(index, operand.guid)"
            />
            <MRow v-if="operandIndex !== q.operands.length - 1">
              <MCol class="!my-2" style="max-width: 150px">
                <MRadioGroup
                  :model-value="groups[index].operator"
                  :disabled="disabled || operandIndex !== 0"
                  as-button
                  :options="[
                    { value: 'and', text: t('and') },
                    { value: 'or', text: t('or') },
                  ]"
                  @update:model-value="emit('update:modelValue', collectQualifications())"
                />
              </MCol>
            </MRow>
            <div
              v-if="!disabled && operandIndex === q.operands.length - 1"
              class="flex items-center !my-2"
            >
              <MTooltip placement="bottomRight">
                <template v-slot:trigger>
                  <MButton
                    :disabled="disabled"
                    variant="neutral-lighter"
                    style="background-color: var(--page-background-color) !important"
                    class="add-action flex items-center"
                    @click="handleAddConditionToGroup(index)"
                  >
                    <MIcon
                      id="add-condition-to-group-icon"
                      class="text-neutral"
                      name="plus-circle"
                    />
                    <span class="text-neutral">
                      {{ t('add_condition') }}
                    </span>
                  </MButton>
                </template>
                {{ t('add_condition_to_group') }}
              </MTooltip>
            </div>
          </div>
        </div>
        <!-- Group end and add operator between groups -->
        <div v-if="index !== groups.length - 1" class="flex flex-col !my-2">
          <MDivider light-variant style="display: flex; align-items: center">
            <div class="flex items-center justify-center">
              <MRadioGroup
                :model-value="groupOperators[0]"
                :disabled="disabled || index !== 0"
                as-button
                :options="[
                  { value: 'and', text: t('and') },
                  { value: 'or', text: t('or') },
                ]"
                @update:model-value="handleGroupOperatorChange"
              />
            </div>
          </MDivider>
        </div>
      </div>
    </TransitionGroup>
    <div class="!flex items-center !my-2">
      <template v-if="!maxAllowedGroups || groups.length < maxAllowedGroups">
        <MButton
          v-if="!disabled"
          id="add-condition-group-btn"
          variant="primary"
          outline
          class="!flex items-center"
          @click="handleAddConditionGroup"
        >
          <MIcon class="!mx-1" name="plus-circle" /> {{ t('add_condition_group') }}
        </MButton>
      </template>
      <MButton
        v-if="!disabled && groups.length"
        id="remove-all-condition-btn"
        variant="error"
        class="!mx-1 !flex items-center"
        outline
        @click="removeAllGroup"
      >
        <MIcon class="!mx-1" name="times-circle" />
        {{ t('remove_all_condition') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import FindIndex from 'lodash/findIndex'
import CloneDeep from 'lodash/cloneDeep'
import { generateId } from '@/utils/id'
import QualificationInput from './qualification-input.vue'

defineOptions({ name: 'BatchQualificationList' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: [Array, Object], required: true },
  operators: {
    type: Array,
    default() {
      return []
    },
  },
  showLabels: { type: Boolean, default: false },
  conditionSize: { type: Number, default: 3 },
  operatorSize: { type: Number, default: 3 },
  valueSize: { type: Number, default: 6 },
  disabled: { type: Boolean, default: false },
  maxAllowedGroups: { type: Number, default: 0 },
})

const emit = defineEmits(['update:modelValue'])

const groups = ref(
  CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
)
const groupOperators = ref(
  CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) || []
)

watch(
  () => props.modelValue,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
  }
)

watch(
  () => props.operators,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
  }
)

function collectQualifications() {
  return {
    groups: groups.value,
    operators: groupOperators.value,
    qualType: 'batchQual',
  }
}

function handleGroupOperatorChange(value) {
  groupOperators.value = groupOperators.value.map(() => value)
  emit('update:modelValue', collectQualifications())
}

function handleRemoveQualification(groupIndex, guid) {
  const updatedGroup = {
    ...groups.value[groupIndex],
    operands: groups.value[groupIndex].operands.filter((o) => o.guid !== guid),
  }
  if (updatedGroup.operands.length) {
    groups.value = [
      ...groups.value.slice(0, groupIndex),
      updatedGroup,
      ...groups.value.slice(groupIndex + 1),
    ]
  } else {
    groups.value = [...groups.value.slice(0, groupIndex), ...groups.value.slice(groupIndex + 1)]
    const operatorIndex = groupIndex - 1
    groupOperators.value = [
      ...groupOperators.value.slice(0, operatorIndex),
      ...groupOperators.value.slice(operatorIndex + 1),
    ]
  }
  emit('update:modelValue', collectQualifications())
}

function handleAddConditionToGroup(groupIndex) {
  groups.value = [
    ...groups.value.slice(0, groupIndex),
    {
      ...groups.value[groupIndex],
      operands: [...groups.value[groupIndex].operands, { guid: generateId() }],
      operator: (groups.value[groupIndex] || {}).operator || 'and',
    },
    ...groups.value.slice(groupIndex + 1),
  ]
  emit('update:modelValue', collectQualifications())
}

function handleChange(groupIndex, guid, change) {
  if (!change) {
    return
  }
  const currentUpdatedGroup = groups.value[groupIndex]
  const updatingIndex = FindIndex(currentUpdatedGroup.operands, { guid })
  const updatedGroup = {
    ...currentUpdatedGroup,
    operands: [
      ...currentUpdatedGroup.operands.slice(0, updatingIndex),
      change,
      ...currentUpdatedGroup.operands.slice(updatingIndex + 1),
    ],
  }
  groups.value = [
    ...groups.value.slice(0, groupIndex),
    updatedGroup,
    ...groups.value.slice(groupIndex + 1),
  ]
  emit('update:modelValue', collectQualifications())
}

function handleAddConditionGroup() {
  if (groups.value.length) {
    groupOperators.value = [
      ...(groupOperators.value || []),
      (groupOperators.value || [])[0] || 'and',
    ]
  }
  groups.value = [
    ...groups.value,
    {
      guid: generateId(),
      operands: [{ guid: generateId() }],
      operator: 'and',
    },
  ]
  emit('update:modelValue', collectQualifications())
}

function removeAllGroup() {
  groupOperators.value = []
  groups.value = []
  emit('update:modelValue', collectQualifications())
}

defineExpose({ collectQualifications })
</script>

<style lang="less" scoped>
.qualification-input {
  background: var(--page-background-color);
}
</style>
