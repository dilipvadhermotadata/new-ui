<template>
  <div class="flex flex-col">
    <FlotoFormItem
      id="technician-picker"
      v-model="technicians"
      :label="tc('technician', 2)"
      :rules="techniciansValidation"
      :vid="`${guid}-technicians`"
    >
      <div class="flex flex-1">
        <FlotoDropdownPicker
          v-model="technicianSetActionType"
          :style="{ flex: '1 1 30%' }"
          as-input
          :allow-clear="false"
          :placeholder="tc('select')"
          :options="fieldActionTypeMap.technicianIds"
        />
        <FlotoDropdownPicker
          v-if="technicianSetActionType === 'from'"
          v-model="technicians"
          :style="{ flex: '1 1 70%' }"
          as-input
          searchable
          :options="fieldDetailsMap.technicianIds"
        />
        <FlotoTechnicianPicker
          v-else
          v-model="technicians"
          :style="{ flex: '1 1 70%' }"
          as-input
          multiple
        />
      </div>
    </FlotoFormItem>
    <FlotoFormItem
      id="technician-group-picker"
      v-model="technicianGroups"
      :label="t('technician_group')"
      :vid="`${guid}-technicianGroups`"
      :rules="technicianGroupsValidation"
    >
      <div class="flex flex-1">
        <FlotoDropdownPicker
          v-model="groupSetActionType"
          :style="{ flex: '1 1 30%' }"
          as-input
          :allow-clear="false"
          :placeholder="tc('select')"
          :options="fieldActionTypeMap.technicianGroupIds"
        />
        <FlotoDropdownPicker
          v-if="groupSetActionType === 'from'"
          v-model="technicianGroups"
          :style="{ flex: '1 1 70%' }"
          as-input
          searchable
          :options="fieldDetailsMap.technicianGroupIds"
        />
        <FlotoTechnicianGroupPicker
          v-else
          v-model="technicianGroups"
          :style="{ flex: '1 1 70%' }"
          as-input
          multiple
        />
      </div>
    </FlotoFormItem>
  </div>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

defineOptions({ name: 'WatcherActionInput' })

const props = defineProps({
  modelValue: { type: Object, default: undefined },
  fieldActionTypeMap: {
    type: Object,
    default() {
      return {}
    },
  },
  fieldDetailsMap: {
    type: Object,
    default() {
      return {}
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const { t, tc } = useI18n()

const guid = generateId()

const technicians = computed({
  get() {
    return (props.modelValue || {}).technicians
  },
  set(technicians) {
    emit('update:modelValue', { ...(props.modelValue || {}), technicians })
  },
})

const technicianGroups = computed({
  get() {
    return (props.modelValue || {}).technicianGroups
  },
  set(technicianGroups) {
    emit('update:modelValue', { ...(props.modelValue || {}), technicianGroups })
  },
})

const techniciansValidation = computed(() => {
  const rules = {}
  if (((props.modelValue || {}).technicianGroups || []).length === 0) {
    rules.required = true
  } else {
    rules.required = false
  }
  return rules
})

const technicianGroupsValidation = computed(() => {
  const rules = {}
  if (((props.modelValue || {}).technicians || []).length === 0) {
    rules.required = true
  } else {
    rules.required = false
  }
  return rules
})

const technicianSetActionType = computed({
  get() {
    return (props.modelValue || {}).technicianSetActionType
  },
  set(technicianSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      technicianSetActionType,
    })
  },
})

const groupSetActionType = computed({
  get() {
    return (props.modelValue || {}).groupSetActionType
  },
  set(groupSetActionType) {
    emit('update:modelValue', {
      ...(props.modelValue || {}),
      groupSetActionType,
    })
  },
})

watch(groupSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    technicianGroups.value = undefined
  }
})

watch(technicianSetActionType, (newValue, prevValue) => {
  if (newValue !== prevValue) {
    technicians.value = undefined
  }
})
</script>
