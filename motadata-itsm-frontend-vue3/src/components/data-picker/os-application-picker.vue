<template>
  <FlotoDropdownPicker
    v-bind="attrs"
    :model-value="modelValue"
    :search-fn="searchOsApplication"
    :disabled="disabled"
    :as-input="asInput"
    :placeholder="placeholder"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformVendor"
    :text-only="textOnly"
    @change="emit('change', $event || unassignedValue)"
    @update:model-value="emit('update:modelValue', $event || unassignedValue)"
    @selected="emit('selected', $event)"
  >
    <template v-slot:no-data>
      <h5 class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light">
        <MIcon name="search" class="mr-2" />
        {{ t('type_to_search') }}
      </h5>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, useAttrs, watch } from 'vue'
import { searchOsApplicationApi } from '@/modules/patch/patch-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'OsApplicationPicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, Array, String],
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  immediateSearch: {
    type: Boolean,
    default: false,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  textOnly: {
    type: Boolean,
    default: false,
  },
  asInput: {
    type: Boolean,
    default: true,
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue', 'selected'])

// Composables
const attrs = useAttrs()
const { t } = useI18n()

// State
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

// Watchers
watch(
  () => props.modelValue,
  (newValue, oldValue) => {
    if (newValue !== oldValue) {
      isDirty.value = false
      selectedValueOptions.value = []
    }
  }
)

// Methods
const transformVendor = ({ items }) => {
  return items.map((m) => ({ ...m, text: m.name, key: m.id }))
}

const searchOsApplication = async (name, selectedItems) => {
  let selectedItemNames = selectedItems.map((i) => i.text)

  if (props.modelValue && !isDirty.value) {
    const ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue] || []
    const filteredIds = ids.filter((id) => /^\d+$/.test(id))

    try {
      const data = await searchOsApplicationApi(
        { ids: filteredIds },
        undefined,
        ids.length || 10,
        0,
        undefined,
        {
          archived: true,
        }
      )
      selectedValueOptions.value = data.items
      isDirty.value = true
      return data
    } catch (error) {
      console.error('Error fetching OS applications:', error)
      return { items: [] }
    }
  }

  try {
    const data = await searchOsApplicationApi(
      { name, selectedName: selectedItemNames },
      undefined,
      props.immediateSearch ? undefined : 10,
      0
    )

    const ids = selectedValueOptions.value.map((i) => i.id)
    return {
      items: [
        ...data.items.filter(({ id }) => ids.indexOf(id) === -1),
        ...selectedValueOptions.value,
      ],
    }
  } catch (error) {
    console.error('Error searching OS applications:', error)
    return { items: [] }
  }
}
</script>
