<template>
  <div class="flex flex-col">
    <div v-for="(action, index) in modelValue" :key="action.guid">
      <div class="flex items-center flex-wrap">
        <span class="mx-4 rounded-counter fill">{{ index + 1 }}</span>
        <div class="flex-1 p-2">
          <ApprovalActionInput
            :model-value="action"
            use-from-value
            use-bg
            use-action
            :module-name="moduleName"
            :sub-module-name="subModuleName"
            :service-catalog-id="serviceCatalogId"
            :action-option="actionOptions[0]"
            @update:model-value="handleChangeAction($event, action.guid)"
            @remove="handleRemoveAction(action.guid)"
          />
        </div>
      </div>
      <div class="w-full">
        <MDivider v-if="index !== modelValue.length - 1" dashed dark-variant />
      </div>
    </div>
    <div v-if="canAddAction" class="flex my-2">
      <MButton variant="primary" outline @click="handleAddAction">
        <MIcon class="mx-1" name="plus-circle" />
        {{ t('add_stage') }}
      </MButton>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useTechnicianComputed } from '@/state/technician/helpers'
import { useUserGroupComputed } from '@/state/user-group/helpers'
import FindIndex from 'lodash/findIndex'
import { generateId } from '@utils/id'
import ApprovalActionInput from './approval-action-input.vue'

defineOptions({ name: 'ApprovalActionList' })

const { t, tc } = useI18n()
const { technicianOptions } = useTechnicianComputed()
const { technicianGroupsOptions } = useUserGroupComputed()

const props = defineProps({
  modelValue: { type: Array, required: true },
  max: { type: Number, default: undefined },
  moduleName: { type: String, default: undefined },
  subModuleName: { type: String, default: undefined },
  serviceCatalogId: { type: Number, default: undefined },
  actionOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:modelValue'])

const canAddAction = computed(() => {
  if (!props.max) {
    return true
  }
  return props.modelValue.length < props.max
})

function getGroupName(groupId) {
  const i = technicianGroupsOptions.value.find((i) => i.key === groupId)
  return (i || {}).text
}

function getTechnicianName(technicianId) {
  const i = technicianOptions.value.find((i) => i.key === technicianId)
  return (i || {}).name
}

function getDescription(i) {
  return {
    technicianGroupDescription:
      i.groupId > 0 ? t('set_technician_group_to', { name: getGroupName(i.groupId) }) : '',
    technicianDescription:
      i.technicianId > 0 ? t('set_technician_to', { name: getTechnicianName(i.technicianId) }) : '',
  }
}

// created() equivalent
if ((props.modelValue || []).length > 0) {
  emit(
    'update:modelValue',
    props.modelValue.map((i) => ({
      ...i,
      ...getDescription(i),
    }))
  )
}

function handleChangeAction(change, guid) {
  const i = FindIndex(props.modelValue, { guid })
  emit('update:modelValue', [
    ...props.modelValue.slice(0, i),
    {
      ...props.modelValue[i],
      ...change,
      ...getDescription(change),
    },
    ...props.modelValue.slice(i + 1),
  ])
}

function handleRemoveAction(guid) {
  emit(
    'update:modelValue',
    props.modelValue.filter((v) => v.guid !== guid)
  )
}

function handleAddAction() {
  emit('update:modelValue', [
    ...(props.modelValue || []),
    { guid: generateId(), approvalType: 'unanimous' },
  ])
}
</script>
