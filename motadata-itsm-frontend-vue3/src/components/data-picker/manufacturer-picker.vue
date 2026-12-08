<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchManufacturer"
    :disabled="disabled"
    as-input
    :multiple="multiple"
    :placeholder="placeholder"
    :text-only="textOnly"
    :immediate-search="immediateSearch"
    overlay-class-name="picker-overlay wide-picker-overlay"
    v-bind="$attrs"
    @show="refreshManufacturers"
    :transform-options-fn="transformManufacturer"
    @change="handleChange"
    @selected="emit('selected', $event || unassignedValue)"
  >
    <template v-slot:no-data>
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
import { useManufacturerMethods } from '@/state/manufacturer/helpers'

defineOptions({
  name: 'ManufacturerPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Number, Array, String],
    default: undefined,
  },
  placeholder: {
    type: String,
    default: undefined,
  },
  textOnly: {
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
  immediateSearch: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['change', 'selected'])

const attrs = useAttrs()
const { tc } = useI18n()

// Data properties
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

// Methods
const transformManufacturer = ({ items }) => {
  return items.map((m) => ({ text: m.text, key: m.id }))
}

const { loadManufacturerPage, resolveManufacturers, searchManufacturers, refreshManufacturers } =
  useManufacturerMethods()

const searchManufacturer = async (name, selectedItems) => {
  let selectedItemNames = selectedItems?.map((i) => i.text) || []

  let excludedName = []
  let excludedId = []

  if (attrs['additional-options']) {
    excludedName = (attrs['additional-options'] || []).map((o) => o.text || o.name || o.label)
    excludedId = (attrs['additional-options'] || []).map((o) => o.key || o.id || o.value)
  }

  selectedItemNames = selectedItemNames.filter((s) => excludedName.indexOf(s) === -1)

  try {
    if (name && name.trim()) {
      return await searchManufacturers({ displayName: name, selectedName: selectedItemNames }, 100)
    }

    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      ids = ids.filter((i) => excludedId.indexOf(i) === -1)

      // Nothing real left to resolve (value was entirely additional-options) — fall through
      // to the default page rather than fetching an empty id set.
      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadManufacturerPage()
        selectedValueOptions.value = await resolveManufacturers(ids)
        return {
          items: [...selectedValueOptions.value, ...page.filter((i) => ids.indexOf(i.id) < 0)],
        }
      }
    }

    // The throttled mount search fires a trailing call once the value resolves,
    // asking for `displayName in [name]` for a name we already hold. Nothing to
    // look up, so answer from what the id branch already resolved.
    if (!name && selectedItemNames.length) {
      const knownNames = selectedValueOptions.value.map((i) => i.text)
      if (selectedItemNames.every((n) => knownNames.indexOf(n) >= 0)) {
        return { items: selectedValueOptions.value }
      }
    }

    const page = await loadManufacturerPage()

    if (selectedValueOptions.value.length > 0) {
      const selectedIds = selectedValueOptions.value.map((i) => i.id)
      return {
        items: [...selectedValueOptions.value, ...page.filter((i) => !selectedIds.includes(i.id))],
      }
    }

    return { items: page }
  } catch (error) {
    return { items: [] }
  }
}

const handleChange = (event) => {
  emit('change', event || unassignedValue)
}
</script>
