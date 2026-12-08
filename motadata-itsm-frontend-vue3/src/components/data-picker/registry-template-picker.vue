<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchProduct"
    :disabled="disabled"
    :as-input="asInput"
    :multiple="multiple"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformProduct"
    :text-only="textOnly"
    v-bind="$attrs"
    @change="handleChange"
    @selected="handleSelected"
  >
    <template #no-data>
      <h5 class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light">
        <MIcon name="search" class="mr-2" />
        {{ tc('type_to_search') }}
      </h5>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { registryTemplateSearchByApi } from '@/modules/registry-template/registry-template-api'

defineOptions({
  name: 'RegistryTemplatePicker',
})

const props = defineProps({
  modelValue: { type: [Number, Array, String], default: undefined },
  disabled: { type: Boolean, default: false },
  textOnly: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  immediateSearch: { type: Boolean, default: false },
  asInput: { type: Boolean, default: true },
})

const emit = defineEmits(['change', 'selected', 'update:modelValue'])

const { tc } = useI18n()
const attrs = useAttrs()

const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

const transformProduct = ({ items }) => {
  return items.map((m) => ({ ...m, text: m.name, key: m.id }))
}

const searchProduct = (name, selectedItems) => {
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
    return registryTemplateSearchByApi({ ids }, ids.length || 10, 0, {
      archived: true,
    }).then((data) => {
      selectedValueOptions.value = data.items
      isDirty.value = true
      return data
    })
  }

  return registryTemplateSearchByApi(
    {
      name,
      selectedName: selectedItemNames,
    },
    props.immediateSearch ? undefined : 100,
    0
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

const handleChange = (value) => {
  emit('change', value || 0)
  emit('update:modelValue', value || 0)
}

const handleSelected = (value) => {
  emit('selected', value)
}
</script>
