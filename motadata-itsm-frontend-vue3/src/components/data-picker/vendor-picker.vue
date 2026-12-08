<template>
  <FlotoDropdownPicker
    v-bind="attrs"
    @show="refreshVendors"
    :model-value="modelValue"
    :search-fn="searchVendor"
    :disabled="disabled"
    :as-input="asInput"
    :placeholder="placeholder"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformVendor"
    :text-only="textOnly"
    overlay-class-name="picker-overlay wide-picker-overlay"
    @change="emit('change', $event || unassignedValue)"
    @update:model-value="emit('update:modelValue', $event || unassignedValue)"
    @selected="emit('selected', $event)"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData"> </slot>
    </template>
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
import { useVendorMethods } from '@/state/vendor/helpers'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'VendorPicker',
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
    default: true,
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
const { loadVendorPage, resolveVendors, searchVendors, refreshVendors } = useVendorMethods()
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
  return items.map((m) => ({
    ...m,
    text: m.text,
    key: m.id,
  }))
}

const searchVendor = async (name, selectedItems) => {
  let selectedItemNames = selectedItems?.map((i) => i.text) || []
  let excludedName = []
  let excludedId = []

  if (attrs['additional-options']) {
    excludedName = (attrs['additional-options'] || []).map((o) => o.text || o.name || o.label)
    excludedId = (attrs['additional-options'] || []).map((o) => o.key || o.id || o.value)
  }

  selectedItemNames = selectedItemNames.filter((s) => excludedName.indexOf(s) === -1)

  try {
    // Case 1: User is searching by typing
    if (name && name.trim()) {
      return await searchVendors(
        { displayName: name, selectedName: selectedItemNames },
        props.immediateSearch ? 1000 : 100
      )
    }

    // Case 2: Initial load with existing value
    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      ids = ids.filter((i) => excludedId.indexOf(i) === -1)

      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadVendorPage()
        selectedValueOptions.value = await resolveVendors(ids)
        return {
          items: [...selectedValueOptions.value, ...page.filter((i) => ids.indexOf(i.id) < 0)],
        }
      }
    }

    // The throttled mount search fires a trailing call once the value resolves,
    // asking for `displayName in [name]` for a name we already hold — one such
    // request per picker, each returning only what it was given. Nothing to
    // look up, so answer from what Case 2 already resolved.
    if (!name && selectedItemNames.length) {
      const knownNames = selectedValueOptions.value.map((i) => i.text)
      if (selectedItemNames.every((n) => knownNames.indexOf(n) >= 0)) {
        return { items: selectedValueOptions.value }
      }
    }

    // Case 3: Default dropdown open (no search, no initial value OR after initial load)
    const page = await loadVendorPage()

    // If we have previously loaded selected items, merge them with search results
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
</script>
