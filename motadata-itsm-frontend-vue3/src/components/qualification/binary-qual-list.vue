<template>
  <div class="flex flex-col">
    <TransitionGroup name="placeholder">
      <div v-for="(q, index) in groups" :key="q.operands[0].guid">
        <div
          class="flex flex-col p-2 rounded relative"
          :class="{ 'bg-neutral-lightest': !disabled }"
        >
          <QualificationInput
            :disabled="disabled"
            :model-value="q.operands[0]"
            :qualification-options="qualificationOptions"
            v-bind="$attrs"
            :use-description="useDescription"
            :show-labels="showLabels"
            :condition-size="conditionSize"
            :operator-size="operatorSize"
            :value-size="valueSize"
            @update:model-value="handleChange(index, q.operands[0].guid, $event)"
            @remove="handleRemoveQualification(index, q.operands[0].guid)"
          >
            <template v-slot:actions>
              <MTooltip v-if="!disabled && q.operands.length < 2" placement="bottomRight">
                <template v-slot:trigger>
                  <a
                    :disabled="disabled"
                    class="add-action"
                    @click="handleAddConditionToGroup(index)"
                  >
                    <MIcon id="add-condition-to-group-icon" name="plus-circle" size="lg" />
                  </a>
                </template>
                {{ t('add_condition_to') }}
                {{ t('group') }}
              </MTooltip>
            </template>
          </QualificationInput>
          <MRow v-if="q.operands.length > 1">
            <MCol class="my-2" style="max-width: 150px">
              <MSelect
                v-model="groups[index].operator"
                :disabled="disabled"
                size="small"
                :allow-clear="false"
                as-input
                :options="[
                  { value: 'and', text: t('and') },
                  { value: 'or', text: t('or') },
                ]"
                @update:model-value="emit('change', collectQualifications())"
              />
            </MCol>
          </MRow>
          <QualificationInput
            v-if="q.operands.length > 1"
            :disabled="disabled"
            :value="q.operands[1]"
            :qualification-options="qualificationOptions"
            v-bind="$attrs"
            :show-labels="showLabels"
            :use-description="useDescription"
            :condition-size="conditionSize"
            :operator-size="operatorSize"
            :value-size="valueSize"
            @update:model-value="handleChange(index, q.operands[1].guid, $event)"
            @remove="handleRemoveQualification(index, q.operands[1].guid)"
          />
        </div>
        <div class="flex flex-col">
          <MDivider
            v-if="index !== groups.length - 1"
            class="material-input"
            style="display: flex; align-items: center"
          >
            <MSelect
              v-model="groupOperators[index]"
              :disabled="disabled"
              :allow-clear="false"
              class="no-border transparent"
              as-input
              :options="[
                { value: 'and', text: t('and') },
                { value: 'or', text: t('or') },
              ]"
              @update:model-value="emit('change', collectQualifications())"
            />
          </MDivider>
        </div>
      </div>
    </TransitionGroup>
    <div class="flex items-center my-2">
      <MButton
        v-if="!disabled"
        id="add-condition-group-btn"
        variant="primary"
        class="mx-2 !flex items-center"
        outline
        @click="handleAddConditionGroup"
      >
        <MIcon name="plus-circle" class="mr-1" /> {{ t('add_condition') }}
        {{ t('group') }}
      </MButton>
      <MButton
        v-if="!disabled && groups.length"
        id="remove-all-condition-btn"
        variant="error"
        class="!flex items-center"
        outline
        @click="removeAllGroup"
      >
        <MIcon name="times-circle" class="mr-1" />
        {{ t('remove_all_condition') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@utils/id'
import QualificationInput from './qualification-input.vue'
import FindIndex from 'lodash/findIndex'
import CloneDeep from 'lodash/cloneDeep'

defineOptions({
  name: 'BinaryQualificationList',
})

// Props
const props = defineProps({
  modelValue: { type: [Array, Object], required: true },
  operators: {
    type: Array,
    default() {
      return []
    },
  },
  qualificationOptions: { type: Array, required: true },
  useDescription: { type: Boolean, default: false },
  showLabels: { type: Boolean, default: false },
  conditionSize: { type: Number, default: 3 },
  operatorSize: { type: Number, default: 3 },
  valueSize: { type: Number, default: 6 },
  disabled: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:model-value', 'change'])

// Composables
const { t } = useI18n()
const attrs = useAttrs()

// Reactive data
const groups = ref(
  CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
)
const groupOperators = ref(
  CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) || []
)

// Watchers
watch(
  () => props.modelValue,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
  },
  { deep: true }
)

watch(
  () => props.operators,
  () => {
    groups.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.modelValue : props.modelValue.groups) || []
    groupOperators.value =
      CloneDeep(Array.isArray(props.modelValue) ? props.operators : props.modelValue.operators) ||
      []
  },
  { deep: true }
)

// Methods
const collectQualifications = () => {
  return {
    groups: groups.value,
    operators: groupOperators.value,
    qualType: 'binaryQual',
  }
}

const handleRemoveQualification = (groupIndex, guid) => {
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
  emit('update:model-value', collectQualifications())
}

const handleAddConditionToGroup = (groupIndex) => {
  groups.value = [
    ...groups.value.slice(0, groupIndex),
    {
      ...groups.value[groupIndex],
      operands: [...groups.value[groupIndex].operands, { guid: generateId() }],
      operator: 'and',
    },
    ...groups.value.slice(groupIndex + 1),
  ]
  // emit change event after groups update
  emit('update:model-value', collectQualifications())
}

const handleChange = (groupIndex, guid, change) => {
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
  emit('update:model-value', collectQualifications())
}

const handleAddConditionGroup = () => {
  if (groups.value.length) {
    groupOperators.value = [...(groupOperators.value || []), 'and']
  }
  groups.value = [
    ...groups.value,
    {
      guid: generateId(),
      operands: [{ guid: generateId() }],
      operator: undefined,
    },
  ]
  emit('update:model-value', collectQualifications())
}

const removeAllGroup = () => {
  groupOperators.value = []
  groups.value = []
  emit('update:model-value', collectQualifications())
}

// Expose methods
defineExpose({
  collectQualifications,
})
</script>
