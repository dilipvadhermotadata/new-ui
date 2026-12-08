<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    @update:model-value="handleUpdate"
  />
</template>
<script setup>
import { computed, watch, reactive, onMounted, getCurrentInstance, nextTick } from 'vue'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { getReleaseTypesApi } from '@/modules/release-management/api/release-type-api'
import { useReleaseTypeComputed, useReleaseTypeMethods } from '@/state/release-type'

defineOptions({
  name: 'ReleaseTypePicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, Array],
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
})

// Emits
const emit = defineEmits(['update:modelValue'])

// Data / Reactive State
const state = reactive({
  unassignedValue: 0,
  archivedOptions: [],
})

const { releaseTypeOptions, isReleaseTypeLoadedOption: isReleaseTypeLoaded } =
  useReleaseTypeComputed()

const { fetchReleaseTypes } = useReleaseTypeMethods()

// Computed options
const options = computed(() => {
  // @TODO when value is given and total is more than 1000 then we need to use search api to get items
  const options = releaseTypeOptions.value
  const filteredOptions = options.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? options.filter((o) => value.indexOf(o.id) >= 0).map((o) => ({ ...o, disabled: true }))
    : []
  let avialableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.id)
    avialableOptions = avialableOptions.concat(
      selectedOptions.filter((o) => availableIds.indexOf(o.id) === -1)
    )
  }
  return avialableOptions.concat(state.archivedOptions)
})

// Methods
const setDefaultValue = () => {
  if (isReleaseTypeLoaded.value && !props.modelValue && props.mandatory) {
    const defaultValue = options.value[0]
    if (defaultValue) {
      nextTick(() => {
        emit('update:modelValue', defaultValue.key)
      })
    }
  }
}

const fetchMissingItems = (missingItems) => {
  if (!isReleaseTypeLoaded.value || !missingItems.length) {
    return
  }
  getReleaseTypesApi(
    {
      quals: [buildRelationalQualificationStructure('id', 'in', missingItems, 'long', 'db')],
    },
    undefined,
    undefined,
    { archived: true }
  ).then((data) => {
    state.archivedOptions = Object.freeze(
      (data.items || []).map((c) => ({
        ...c,
        disabled: c.archived || c.disabled,
      }))
    )
  })
}

// Watchers
watch(isReleaseTypeLoaded, setDefaultValue)

// On mounted lifecycle
onMounted(() => {
  if (!isReleaseTypeLoaded.value) {
    fetchReleaseTypes()
  } else {
    setDefaultValue()
  }

  if (props.modelValue) {
    const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    const instance = getCurrentInstance()
    const additionalOptions = instance?.vnode?.props?.['additional-options'] || []
    const avialableOptions = additionalOptions.concat(options.value)
    const allAvailableServiceIds = avialableOptions.map((u) => u.id)
    const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)
    if (missingItems.length) {
      if (props.validateArchivedValue && !instance?.vnode?.props?.multiple) {
        emit('update:modelValue', state.unassignedValue)
      } else {
        fetchMissingItems(missingItems)
      }
    }
  }
})
const handleUpdate = (val) => {
  emit('update:modelValue', val)
}
</script>
