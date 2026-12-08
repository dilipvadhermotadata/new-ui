<template>
  <FlotoDropdownPicker
    :model-value="modelValue"
    :search-fn="searchComputerGroup"
    :disabled="disabled"
    as-input
    :multiple="multiple"
    :placeholder="placeholder"
    :text-only="textOnly"
    :immediate-search="immediateSearch"
    v-bind="$attrs"
    @show="refreshComputerGroups"
    :transform-options-fn="transformComputerGroup"
    @update:model-value="$emit('update:modelValue', $event || unassignedValue)"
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
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useComputerGroupMethods } from '@/state/computer-group/helpers'

defineOptions({
  name: 'ComputerGroupPicker',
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
    default: true,
  },
  additionaParams: {
    type: Object,
    default: () => ({}),
  },
  immediateSearch: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

defineModel({
  event: 'change',
})

// Data properties
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

const { tc } = useI18n()

// Methods
const transformComputerGroup = ({ items }) => {
  return items.map((m) => ({ ...m, key: m.id }))
}

const {
  loadComputerGroupPage,
  resolveComputerGroups,
  searchComputerGroups,
  refreshComputerGroups,
} = useComputerGroupMethods()

const searchComputerGroup = async (name, selectedItems) => {
  const selectedItemNames = selectedItems.map((i) => i.text)
  // Params vary per instance, so each set gets its own page and id batch.
  const scope = JSON.stringify(
    Object.entries(props.additionaParams || {}).sort(([a], [b]) => (a < b ? -1 : 1))
  )

  try {
    if (name && name.trim()) {
      return await searchComputerGroups(
        { name, selectedName: selectedItemNames },
        100,
        scope,
        props.additionaParams
      )
    }

    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadComputerGroupPage(scope, props.additionaParams)
        selectedValueOptions.value = await resolveComputerGroups(ids, scope, props.additionaParams)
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

    const page = await loadComputerGroupPage(scope, props.additionaParams)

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
