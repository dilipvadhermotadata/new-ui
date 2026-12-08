<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :modelValue="modelValue"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
    :mandatory="mandatory"
    :multiple="multiple"
    @update:modelValue="handleChange"
  />
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { getDropdownItemValue } from '@/utils/value'
import { useLeaveTypeComputed, useLeaveTypeMethods } from '@/state/leave-type/helpers'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getLeaveTypesApi } from '@/modules/organization/leave-management/leave-type-api'

defineOptions({
  name: 'LeaveTypePicker',
})

const props = defineProps({
  modelValue: [String, Number, Array],
  searchable: { type: Boolean, default: true },
  mandatory: { type: Boolean, default: false },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: true },
  additionalOptions: { type: Array, default: () => [] },
})

const emit = defineEmits(['change', 'update:modelValue'])

const unassignedValue = 0

const handleChange = (value) => {
  emit('update:modelValue', value)
  emit('change', value)
}
const archivedOptions = ref([])

const { leaveTypeOptions, isLeaveTypeLoaded } = useLeaveTypeComputed()
const { fetchLeaveTypes } = useLeaveTypeMethods()

const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const baseOptions = leaveTypeOptions.value || []
  const filteredOptions = baseOptions.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? baseOptions.filter((o) => value.indexOf(o.id) >= 0).map((o) => ({ ...o, disabled: true }))
    : []
  let availableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.id)
    availableOptions = availableOptions.concat(
      selectedOptions.filter((o) => availableIds.indexOf(o.id) === -1)
    )
  }
  return availableOptions.concat(archivedOptions.value)
})

const fetchMissingItems = async (missingItems) => {
  if (!isLeaveTypeLoaded.value || !missingItems.length) {
    return
  }
  try {
    const data = await getLeaveTypesApi(
      {
        quals: [buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db')],
      },
      undefined,
      undefined,
      { archived: true }
    )
    archivedOptions.value = Object.freeze(
      (data.items || []).map((c) => ({
        ...c,
        disabled: c.archived || c.disabled,
      }))
    )
  } catch (error) {
    console.error('Failed to fetch missing items:', error)
  }
}

onMounted(() => {
  if (!isLeaveTypeLoaded.value) {
    fetchLeaveTypes()
  }
})

watch(
  () => props.modelValue,
  (newValue) => {
    if (newValue) {
      const v = Array.isArray(newValue) ? newValue : [newValue]
      const additionalOptions = props.additionalOptions || []
      const availableOptions = additionalOptions.concat(options.value)
      const allAvailableServiceIds = availableOptions.map((u) => getDropdownItemValue(u))
      const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)
      if (missingItems.length) {
        if (props.validateArchivedValue && !props.multiple) {
          emit('change', unassignedValue)
        } else {
          fetchMissingItems(missingItems)
        }
      }
    }
  },
  { immediate: true }
)
</script>
