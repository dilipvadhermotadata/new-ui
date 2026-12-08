<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchItem"
    :disabled="disabled"
    :placeholder="placeholder"
    :text-only="textOnly"
    :immediate-search="immediateSearch"
    :transform-options-fn="transformOptions"
    overlay-class-name="picker-overlay wide-picker-overlay"
    v-bind="$attrs"
    @show="refreshContracts"
    @selected="$emit('selected', $event)"
    @change="$emit('change', $event || unassignedValue)"
  >
    <template v-slot:no-data>
      <h5 class="text-center mt-4 font-normal flex justify-center items-center text-neutral-light">
        <MIcon name="search" class="mr-2" />
        {{ tc('type_to_search') }}
      </h5>
    </template>
    <template v-slot:trigger="{ currentItem }">
      <slot :current-item="currentItem" />
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useContractMethods } from '@/state/contract/helpers'

// Define component name (for dev tools)
defineOptions({
  name: 'ContractPicker',
  inheritAttrs: false,
})

// Props
const props = defineProps({
  modelValue: { type: [Number, Array], default: undefined },
  placeholder: { type: String, default: undefined },
  textOnly: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  exludedIds: { type: Array, default: undefined },
  exludedParentIds: { type: Array, default: undefined },
  exludedRenewalParentIds: { type: Array, default: undefined },
  immediateSearch: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['selected', 'change'])

// Reactive data
const isDirty = ref(false)

const { tc } = useI18n()

// Constants
const unassignedValue = 0
let selectedValueOptions = []

// Methods
const transformOptions = ({ items }) => {
  return items.map((m) => ({
    text: `${m.name}: ${m.displayName}`,
    key: m.id,
    vendorId: m.vendorId,
    onlyName: m.displayName,
  }))
}

const { loadContractPage, resolveContracts, searchContracts, refreshContracts } =
  useContractMethods()

const hasExclusions = () =>
  [props.exludedIds, props.exludedParentIds, props.exludedRenewalParentIds].some((a) => a?.length)

// The shared page can't carry per-instance exclusions, so fetch directly when set.
const openPage = async () =>
  hasExclusions()
    ? (
        await searchContracts(
          {
            contractStatus: ['not_started', 'active'],
            exludedParentIds: props.exludedParentIds,
            exludedRenewalParentIds: props.exludedRenewalParentIds,
            exludedIds: props.exludedIds,
          },
          1000
        )
      ).items
    : loadContractPage()

const searchItem = async (name, selectedItems) => {
  let selectedItemNames = selectedItems.map(
    (i) => i.onlyName || i.text || i.name || i.displayName || i.label
  )

  try {
    if (name && name.trim()) {
      return await searchContracts(
        {
          displayName: name,
          selectedName: selectedItemNames,
          contractStatus: ['not_started', 'active'],
          exludedParentIds: props.exludedParentIds,
          exludedRenewalParentIds: props.exludedRenewalParentIds,
          exludedIds: props.exludedIds,
        },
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
        const page = await openPage()
        selectedValueOptions = await resolveContracts(ids)
        return {
          items: [...selectedValueOptions, ...page.filter((i) => ids.indexOf(i.id) < 0)],
        }
      }
    }

    // The throttled mount search fires a trailing call once the value resolves,
    // asking for the names we already hold. Nothing to look up, so answer from
    // what the id branch already resolved.
    if (!name && selectedItemNames.length) {
      const knownNames = selectedValueOptions.map((i) => i.displayName)
      if (selectedItemNames.every((n) => knownNames.indexOf(n) >= 0)) {
        return { items: selectedValueOptions }
      }
    }

    const page = await openPage()

    if (selectedValueOptions.length > 0) {
      const selectedIds = selectedValueOptions.map((i) => i.id)
      return {
        items: [...selectedValueOptions, ...page.filter((i) => !selectedIds.includes(i.id))],
      }
    }

    return { items: page }
  } catch (error) {
    return { items: [] }
  }
}
</script>
