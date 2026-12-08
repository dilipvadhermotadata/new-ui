<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchTargetEnvironments"
    :disabled="disabled"
    :multiple="multiple"
    :validate-archived-value="validateArchivedValue"
    as-input
    immediate-search
    :transform-options-fn="transformTargetEnvironment"
    v-bind="$attrs"
    @update:model-value="$emit('update:modelValue', $event || 0)"
  />
</template>

<script setup>
import { ref, useAttrs } from 'vue'
import { getTargetEnvironmentsApi } from '@modules/change-management/change-management-api'

defineOptions({
  name: 'FlotoTargetEnvironmentPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Number, String, Array], default: undefined },
  disabled: { type: Boolean, default: false },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])
const attrs = useAttrs()

const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

const transformTargetEnvironment = ({ items }) => {
  if (
    items.length > 0 &&
    props.modelValue &&
    props.validateArchivedValue &&
    !props.multiple &&
    items.filter((i) => i.key === props.modelValue && !i.archived).length === 0
  ) {
    emit('update:modelValue', 0)
  }
  return items.map((f) => ({
    text: f.name,
    key: f.id,
    id: f.id,
    archived: f.archived,
  }))
}

const searchTargetEnvironments = (name, selectedItems) => {
  let selectedItemNames = selectedItems.map((i) => i.text)
  let excludedName = []
  if (attrs['additional-options']) {
    excludedName = (attrs['additional-options'] || []).map((o) => o.text || o.name || o.label)
  }
  let excludedId = []
  if (attrs['additional-options']) {
    excludedId = (attrs['additional-options'] || []).map((o) => o.key || o.id || o.value)
  }
  selectedItemNames = selectedItemNames.filter((s) => excludedName.indexOf(s) === -1)
  if (props.modelValue && !isDirty.value) {
    let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
    if (excludedId.length) {
      ids = ids.filter((i) => excludedId.indexOf(i) === -1) || []
    }
    return getTargetEnvironmentsApi({ ids }, ids.length || 10, 0, {
      archived: true,
    }).then((data) => {
      selectedValueOptions.value = data.items
      isDirty.value = true
      return data
    })
  }
  return getTargetEnvironmentsApi(
    {
      name,
      selectedName: selectedItemNames,
    },
    undefined,
    undefined,
    { archived: !!props.modelValue }
  ).then((data) => {
    const ids = selectedValueOptions.value.map((i) => i.id)
    return {
      items: [
        ...data.items.filter(({ id }) => ids.indexOf(id) === -1),
        ...selectedValueOptions.value,
      ],
    }
  })
}
</script>
