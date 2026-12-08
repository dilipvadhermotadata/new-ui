<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :multiple="multiple"
    :mandatory="mandatory"
    :validate-archived-value="validateArchivedValue"
    :searchable="searchable"
    :model-value="modelValue"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, useAttrs } from 'vue'
import { useRiskTypeComputed, useRiskTypeMethods } from '@/state/risk-type'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getRiskTypesApi } from '@/modules/change-management/change-management-api'

defineOptions({
  name: 'FlotoRiskTypePicker',
})

// Props
const props = defineProps({
  searchable: { type: Boolean, default: true },
  modelValue: { type: [Number, Array, String], default: undefined },
  mandatory: { type: Boolean, default: false },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'set-default-value'])

// Composables
const { riskTypeOptions, isRiskTypeLoadedOption } = useRiskTypeComputed()
const { fetchRiskTypes } = useRiskTypeMethods()

// Data
const unassignedValue = 0
const archivedOptions = ref([])
const attrs = useAttrs()

// Computed

const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const optionsList = riskTypeOptions.value || []
  const filteredOptions = optionsList.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

  const selectedOptions = value.length
    ? optionsList.filter((o) => value.indexOf(o.id) >= 0).map((o) => ({ ...o, disabled: true }))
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

// Methods
const handleUpdate = (value) => {
  emit('update:modelValue', value)
}

const setDefaultValue = async () => {
  if (!props.multiple && !props.modelValue && props.mandatory && isRiskTypeLoadedOption.value) {
    const def = options.value.find((v) => v.default) || options.value[0]
    if (def) {
      await nextTick()
      emit('update:modelValue', def.key)
      emit('set-default-value', def.key)
    }
  }
}

const fetchMissingItems = async (missingItems) => {
  if (!isRiskTypeLoadedOption.value || !missingItems.length) {
    return
  }
  try {
    const data = await getRiskTypesApi(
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
    console.error('Error fetching missing risk type items:', error)
  }
}

const checkForMissingItems = () => {
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const optionsList = options.value
    const additionalOptions = attrs['additional-options'] || []
    const availableOptions = additionalOptions.length
      ? additionalOptions.concat(optionsList)
      : optionsList

    const allAvailableServiceIds = availableOptions.map((u) => u.id)
    const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)

    if (missingItems.length) {
      if (props.validateArchivedValue && !props.multiple) {
        emit('update:modelValue', unassignedValue)
      } else {
        fetchMissingItems(missingItems)
      }
    }
  }
}

// Lifecycle
onMounted(async () => {
  if (!isRiskTypeLoadedOption.value) {
    await fetchRiskTypes()
  } else {
    setDefaultValue()
  }
  checkForMissingItems()
})

// Watchers
watch(isRiskTypeLoadedOption, () => {
  setDefaultValue()
})

watch(
  () => props.modelValue,
  () => {
    checkForMissingItems()
    if (
      (props.modelValue === undefined || props.modelValue === null || props.modelValue === '') &&
      options.value.length
    ) {
      setDefaultValue()
    }
  }
)
</script>
