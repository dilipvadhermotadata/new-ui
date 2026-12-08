<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :model-value="modelValue"
    :multiple="multiple"
    :validate-archived-value="validateArchivedValue"
    :mandatory="mandatory"
    @update:model-value="handleUpdate"
  />
</template>

<script setup>
import { ref, computed, onMounted, watch, nextTick, useAttrs } from 'vue'
import {
  useReleaseReasonTypeComputed,
  useReleaseReasonTypeMethods,
} from '@/state/release-reason-type/helpers'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getReasonTypesApi } from '@/modules/release-management/api/reason-type-api'

defineOptions({
  name: 'ReleaseReasonTypePicker',
})

// Props
const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
  modelValue: {
    type: [Number, Array, String],
    default: undefined,
  },
  mandatory: {
    type: Boolean,
    default: false,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'set-default-value'])

// Attrs
const attrs = useAttrs()

// Composables
const { releaseReasonTypeOptions, isReleaseReasonTypeLoadedOption } = useReleaseReasonTypeComputed()
const { fetchReleaseReasonTypes } = useReleaseReasonTypeMethods()

// Data
const unassignedValue = 0
const archivedOptions = ref([])

// Computed
const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const optionsList = releaseReasonTypeOptions.value || []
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
  if (isReleaseReasonTypeLoadedOption.value && !props.modelValue && props.mandatory) {
    const defaultValue = options.value[0]
    if (defaultValue) {
      await nextTick()
      emit('update:modelValue', defaultValue.key)
      emit('set-default-value', defaultValue.key)
    }
  }
}

const fetchMissingItems = async (missingItems) => {
  if (!isReleaseReasonTypeLoadedOption.value || !missingItems.length) {
    return
  }

  try {
    const data = await getReasonTypesApi(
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
    console.error('Error fetching missing release reason type items:', error)
  }
}

const checkForMissingItems = () => {
  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const optionsList = options.value
    // Check if there are additional options from attrs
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
  if (!isReleaseReasonTypeLoadedOption.value) {
    await fetchReleaseReasonTypes()
  } else {
    setDefaultValue()
  }
  checkForMissingItems()
})

// Watchers
watch(isReleaseReasonTypeLoadedOption, () => {
  setDefaultValue()
})

watch(
  () => props.modelValue,
  () => {
    checkForMissingItems()
  }
)
</script>
