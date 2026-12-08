<template>
  <FlotoDropdownPicker
    v-bind="attrs"
    :model-value="modelValue"
    :options="options"
    :disabled="disabled"
    :multiple="multiple"
    :mandatory="mandatory"
    :validate-archived-value="validateArchivedValue"
    :searchable="searchable"
    :placeholder="placeholder"
    :as-input="asInput"
    :text-only="textOnly"
    overlay-class-name="picker-overlay"
    @change="handleChange"
    @update:model-value="handleChange"
    @selected="emit('selected', $event)"
  >
    <template v-if="$slots.trigger" v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, watch, onMounted, nextTick, useAttrs } from 'vue'
import { useProjectRiskTypeStore } from '@/state/project-risk-type/projectRiskTypeStore'
import { useProjectRiskTypeComputed } from '@/state/project-risk-type/helpers'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getRiskTypesApi } from '@/modules/project-management/project-management-api'

defineOptions({
  name: 'ProjectRiskTypePicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String, Array],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  mandatory: {
    type: Boolean,
    default: false,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  asInput: {
    type: Boolean,
    default: false,
  },
  textOnly: {
    type: Boolean,
    default: false,
  },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change', 'selected'])

// Composables
const attrs = useAttrs()
const projectRiskTypeStore = useProjectRiskTypeStore()
const { projectRiskTypes, isProjectRiskTypeLoadedOption: isProjectRiskTypeLoaded } =
  useProjectRiskTypeComputed()

// State
const unassignedValue = 0
const archivedOptions = ref([])

// Computed
const projectRiskTypeOptions = computed(() => projectRiskTypes.value)

const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const options = projectRiskTypeOptions.value
  const filteredOptions = options.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? options.filter((o) => value.indexOf(o.id) >= 0).map((o) => ({ ...o, disabled: true }))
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
const fetchProjectRiskTypes = async () => {
  await projectRiskTypeStore.fetch()
}

const setDefaultValue = () => {
  if (isProjectRiskTypeLoaded?.value && !props.modelValue && props.mandatory) {
    const defaultValue = options.value[0]
    if (defaultValue) {
      nextTick(() => {
        handleChange(defaultValue.key)
      })
    }
  }
}

const fetchMissingItems = async (missingItems) => {
  if (!isProjectRiskTypeLoaded?.value || !missingItems.length) {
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
    console.error('Error fetching missing project risk types:', error)
  }
}

const handleChange = (value) => {
  const finalValue = value || unassignedValue
  emit('update:modelValue', finalValue)
  emit('change', finalValue)
}

// Watchers
watch(isProjectRiskTypeLoaded, () => {
  setDefaultValue()
})

// Lifecycle
onMounted(async () => {
  if (!isProjectRiskTypeLoaded?.value) {
    await fetchProjectRiskTypes()
  } else {
    setDefaultValue()
  }

  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const optionsList = options.value
    const availableOptions = attrs['additional-options']
      ? (attrs['additional-options'] || []).concat(optionsList)
      : optionsList
    const allAvailableServiceIds = availableOptions.map((u) => u.id)
    const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)
    if (missingItems.length) {
      if (props.validateArchivedValue && !props.multiple) {
        handleChange(unassignedValue)
      } else {
        await fetchMissingItems(missingItems)
      }
    }
  }
})
</script>
