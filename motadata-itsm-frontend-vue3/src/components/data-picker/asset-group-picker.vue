<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    @show="refreshAssetGroups"
    :model-value="modelValue"
    :search-fn="searchAssetGroups"
    :disabled="disabled"
    :size="size"
    :multiple="multiple"
    :as-input="asInput"
    :immediate-search="true"
    :transform-options-fn="transformAssetGroup"
    overlay-class-name="picker-overlay wide-picker-overlay"
    @change="emit('change', $event || 0)"
    @update:model-value="emit('update:modelValue', $event || 0)"
    @selected="emit('selected', $event)"
  >
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData"> </slot>
    </template>
  </FlotoDropdownPicker>
</template>

<script setup>
import { ref, computed, useAttrs, watch } from 'vue'
import { customFieldAttributesModuleName } from '@/modules/asset/helpers/asset-custom-fields'
import { useI18n } from '@/composables/useI18n'
import constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import { useAssetGroupMethods } from '@/state/asset-group/helpers'
defineOptions({
  name: 'AssetGroupPicker',
})
const { isRtl } = useAuthComputed()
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
  size: {
    type: String,
    default: undefined,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
  asInput: {
    type: Boolean,
    default: true,
  },
  moduleName: {
    type: String,
    default: constants.ASSET,
  },
  keepUnassigned: {
    type: Boolean,
    default: true,
  },
})

// Emits
const emit = defineEmits(['change', 'update:modelValue', 'selected'])

// Composables
const attrs = useAttrs()
const { t, tc } = useI18n()

// State
const unassignedValue = 0
const selectedValueOptions = ref([])
const isDirty = ref(false)

// Computed
const derivedModuleName = computed(() => {
  return customFieldAttributesModuleName(props.moduleName)
})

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
const transformAssetGroup = ({ items }) => {
  return [
    ...(props.keepUnassigned
      ? [
          {
            text: tc('unassigned'),
            key: 0,
            label: tc('unassigned'),
            value: 0,
            id: 0,
          },
        ]
      : []),
  ].concat(
    items.map((f) => ({
      text: `${f.name} ${f.archived ? `(${tc('deleted')})` : ''} `,
      key: f.id,
      disabled: f.archived,
      id: f.id,
      archived: f.archived,
    }))
  )
}

const {
  loadAssetGroupPage,
  resolveAssetGroups,
  searchAssetGroups: fetchAssetGroups,
  refreshAssetGroups,
} = useAssetGroupMethods()

const searchAssetGroups = async (name, selectedItems) => {
  let selectedItemNames = selectedItems.map((i) => i.text)
  let excluded = []
  let excludedId = []
  if (attrs['additional-options']) {
    excluded = (attrs['additional-options'] || []).map((o) => o.text || o.name || o.label)
    excludedId = (attrs['additional-options'] || []).map((o) => o.key || o.id || o.value)
  }
  selectedItemNames = selectedItemNames.filter((s) => excluded.indexOf(s.text) === -1)

  try {
    if (name && name.trim()) {
      return await fetchAssetGroups(
        { name, selectedName: selectedItemNames },
        100,
        derivedModuleName.value
      )
    }

    if (props.modelValue && !isDirty.value) {
      let ids = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      if (excludedId.length) {
        ids = ids.filter((i) => excludedId.indexOf(i) === -1) || []
      }

      if (ids.length > 0) {
        // Set before awaiting: the throttled mount search fires a trailing
        // call that must not re-enter this branch mid-flight.
        isDirty.value = true
        // Page first, then resolve — ids the page carried cost no second call.
        const page = await loadAssetGroupPage(derivedModuleName.value)
        selectedValueOptions.value = await resolveAssetGroups(ids, derivedModuleName.value)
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

    const page = await loadAssetGroupPage(derivedModuleName.value)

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
