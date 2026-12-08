<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :search-fn="searchFn"
    :disabled="disabled"
    :as-input="asInput"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformManager"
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
import { ref, watch } from 'vue'
import { getManagersApi, getGlobalUserApi } from '@/modules/users/users-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ManagerPicker',
})

// Props
const props = defineProps({
  modelValue: {
    type: [Number, String, Array],
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  asInput: {
    type: Boolean,
    default: true,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  userId: {
    type: Number,
    required: true,
  },
  immediateSearch: {
    type: Boolean,
    default: true,
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue', 'selected'])

// Composables
const { t } = useI18n()

// State
const unassignedValue = 0
const isDirty = ref(false)
const selectedValueOptions = ref([])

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
const transformManager = ({ items }) => {
  return items.map((t) => ({
    ...t,
    id: t.id,
    key: t.id,
    text: t.email ? `${t.name} (${t.email})` : t.name,
    archived: t.archived,
  }))
}

const searchFn = async (name, selectedItems) => {
  let selectedItemNames = selectedItems.map((i) => i.text)

  if (props.modelValue && !isDirty.value) {
    try {
      const data = await getGlobalUserApi(props.modelValue, {
        archived: true,
      })
      selectedValueOptions.value = [data]
      isDirty.value = true
      return { items: [data] }
    } catch (error) {
      console.error('Error fetching global user:', error)
      return { items: [] }
    }
  }

  try {
    const data = await getManagersApi(
      props.userId,
      {
        name,
        selectedName: selectedItemNames,
      },
      100,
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
    console.error('Error searching managers:', error)
    return { items: [] }
  }
}
</script>
