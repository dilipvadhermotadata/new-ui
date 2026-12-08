<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="currentValue"
    :search-fn="searchFolders"
    :disabled="disabled"
    :multiple="multiple"
    as-input
    immediate-search
    :transform-options-fn="transformFolder"
    @update:modelValue="handleChange"
    @change="handleChange"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useAttrs } from 'vue'
import { searchFoldersApi } from './folder/folder-api'
import constants from '@/constants'

defineOptions({ name: 'FolderPicker' })

const props = defineProps({
  modelValue: { type: [Number, Array], default: undefined },
  value: { type: [Number, Array], default: undefined }, // backward compatibility
  disabled: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

const emit = defineEmits(['change', 'update:modelValue'])

const attrs = useAttrs()

// State
const isDirty = ref(false)
const selectedValueOptions = ref([])

// Current value supports both v-model and legacy value prop
const currentValue = computed(() =>
  props.modelValue !== undefined ? props.modelValue : props.value
)

function transformFolder({ items }) {
  return items.filter((f) => !f.isTrash).map((f) => ({ text: f.name, key: f.id }))
}

function handleChange(val) {
  emit('update:modelValue', val)
  emit('change', val)
}

function searchFolders(name, selectedItems) {
  const selectedItemNames = (selectedItems || []).map((i) => i.text)
  const immediateSearch =
    attrs['immediate-search'] !== undefined || attrs.immediateSearch !== undefined

  if (currentValue.value && !isDirty.value && !immediateSearch) {
    const ids = Array.isArray(currentValue.value) ? currentValue.value : [currentValue.value]
    return searchFoldersApi(constants.KNOWLEDGE, { ids }, ids.length || 100, 0, {
      archived: true,
    }).then((data) => {
      selectedValueOptions.value = data.items
      isDirty.value = true
      return data
    })
  }

  return searchFoldersApi(constants.KNOWLEDGE, {
    name,
    selectedName: selectedItemNames,
  }).then((data) => {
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

<style scoped></style>
