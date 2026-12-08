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
    overlay-class-name="picker-overlay wide-picker-overlay"
    v-bind="$attrs"
    @show="refreshProducts"
    @change="handleChange"
    @update:model-value="handleUpdateModelValue"
    @selected="handleSelected"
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
import { useI18n } from '@/composables/useI18n'
import { ref, useAttrs } from 'vue'
import { useAuthComputed } from '@/state/auth/helpers'
import { useProductMethods } from '@/state/product/helpers'
const { t, tc } = useI18n()
// Define component name (for debugging purposes)
defineOptions({
  name: 'ProductPicker',
  inheritAttrs: false,
})

const { isRtl } = useAuthComputed()
// Props definition
const props = defineProps({
  modelValue: {
    type: [Number, Array, String],
    default: undefined,
  },
  disabled: {
    type: Boolean,
    default: false,
  },
  textOnly: {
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
  asInput: {
    type: Boolean,
    default: true,
  },
})

// Emits definition
const emit = defineEmits(['change', 'update:modelValue', 'selected'])

// Get attrs for accessing additional-options
const attrs = useAttrs()

// Reactive data
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

// Methods
const transformProduct = ({ items }) => {
  return items.map((m) => ({ ...m, text: m.text, key: m.id }))
}

const { loadProductPage, resolveProducts, searchProducts, refreshProducts } = useProductMethods()

const searchProduct = async (name, selectedItems) => {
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
      return await searchProducts(
        { displayName: name, selectedName: selectedItemNames },
        props.immediateSearch ? 1000 : 100
      )
    }

    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      ids = ids.filter((i) => excludedId.indexOf(i) === -1)

      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadProductPage()
        selectedValueOptions.value = await resolveProducts(ids)
        return {
          items: [...selectedValueOptions.value, ...page.filter((i) => ids.indexOf(i.id) < 0)],
        }
      }
    }

    // The throttled mount search fires a trailing call once the value resolves,
    // asking for the names we already hold. Nothing to look up, so answer from
    // what the id branch already resolved.
    if (!name && selectedItemNames.length) {
      const knownNames = selectedValueOptions.value.map((i) => i.text)
      if (selectedItemNames.every((n) => knownNames.indexOf(n) >= 0)) {
        return { items: selectedValueOptions.value }
      }
    }

    const page = await loadProductPage()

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

// Event handlers
const handleChange = (event) => {
  emit('change', event || 0)
}

const handleUpdateModelValue = (event) => {
  emit('update:modelValue', event || 0)
}

const handleSelected = (event) => {
  emit('selected', event)
}
</script>
