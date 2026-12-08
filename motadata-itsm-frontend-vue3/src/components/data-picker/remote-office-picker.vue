<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchRemoteOffice"
    :disabled="disabled"
    :as-input="asInput"
    :placeholder="placeholder"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformVendor"
    :text-only="textOnly"
    v-bind="$attrs"
    @show="refreshRemoteOffices"
    @update:model-value="emit('update:model-value', $event || unassignedValue)"
    @selected="emit('selected', $event)"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData"> </slot>
    </template>
    <template v-slot:no-data>
      <h5 class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light">
        <MIcon name="search" class="mr-2" />
        {{ tc('type_to_search') }}
      </h5>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRemoteOfficeMethods } from '@/state/remote-office/helpers'

// Component name
defineOptions({
  name: 'RemoteOfficePicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: { type: [Number, Array, String], default: undefined },
  disabled: { type: Boolean, default: false },
  immediateSearch: { type: Boolean, default: false },
  placeholder: { type: String, default: undefined },
  textOnly: { type: Boolean, default: false },
  asInput: { type: Boolean, default: true },
})

// Emits
const emit = defineEmits(['update:model-value', 'selected'])

const { tc } = useI18n()

// Data
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

// Methods
const transformVendor = ({ items }) => {
  return items.map((m) => ({ ...m, text: m.name, key: m.id }))
}

const { loadRemoteOfficePage, resolveRemoteOffices, searchRemoteOffices, refreshRemoteOffices } =
  useRemoteOfficeMethods()

const searchRemoteOffice = async (name, selectedItems) => {
  let selectedItemNames = selectedItems.map((i) => i.text)

  try {
    if (name && name.trim()) {
      return await searchRemoteOffices(
        { name: name, selectedName: selectedItemNames },
        props.immediateSearch ? 1000 : 10
      )
    }

    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadRemoteOfficePage()
        selectedValueOptions.value = await resolveRemoteOffices(ids)
        return {
          items: [...selectedValueOptions.value, ...page.filter((i) => ids.indexOf(i.id) < 0)],
        }
      }
    }

    // The throttled mount search fires a trailing call once the value resolves,
    // asking for the names we already hold. Nothing to look up, so answer from
    // what the id branch already resolved.
    if (!name && selectedItemNames.length) {
      const knownNames = selectedValueOptions.value.map((i) => i.name)
      if (selectedItemNames.every((n) => knownNames.indexOf(n) >= 0)) {
        return { items: selectedValueOptions.value }
      }
    }

    const page = await loadRemoteOfficePage()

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
