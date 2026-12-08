<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import UniqBy from 'lodash/uniqBy'
import { useAttrs } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getMessengerAppConfigApi } from '@src/modules/it-infrastructure/api/ai-bot-api.js'
import { isPortalLogin } from '@/utils/auth'

defineOptions({
  name: 'MessengerAppConfigPicker',
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
  asInput: { type: Boolean, default: true },
  modelValue: {
    type: [Number, String, Object, Array, Boolean],
    default: undefined,
  },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:modelValue', 'change'])

// Composables
const attrs = useAttrs()
const { tc } = useI18n()

// State
const unassignedValue = ref(null)
const list = ref([])
const archivedOptions = ref([])

// Computed
const internalValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})

const options = computed(() => {
  const filteredOptions = list.value.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length ? list.value.filter((o) => value.indexOf(o.id) >= 0) : []
  let availableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.key)
    availableOptions = availableOptions.concat(
      selectedOptions.filter((o) => availableIds.indexOf(o.key) === -1)
    )
  }
  return UniqBy(availableOptions.concat(archivedOptions.value), 'key')
})

// Methods
const fetchMissingItems = (missingItems) => {
  getMessengerAppConfigApi(undefined, undefined, { archived: true }).then(({ items }) => {
    archivedOptions.value = Object.freeze(
      (items || []).map((c) => ({
        ...c,
        key: c.id,
        text: c.archived ? `${c.name} (${tc('archived')})` : c.name,
        archived: true,
      }))
    )
  })
}

// Watchers
watch(
  options,
  (newValue) => {
    if (props.modelValue && newValue.length) {
      const v = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      const availableOptions = attrs['additional-options']
        ? (attrs['additional-options'] || []).concat(newValue)
        : newValue
      const allAvailableServiceIds = availableOptions.map((u) => u.key)
      const missingItems = v.filter((id) => allAvailableServiceIds.indexOf(id) === -1)
      if (missingItems.length) {
        if (props.validateArchivedValue && !props.multiple) {
          emit('change', unassignedValue.value)
          emit('update:modelValue', unassignedValue.value)
        } else {
          fetchMissingItems(missingItems)
        }
      }
    }
  },
  { immediate: true }
)

// Lifecycle
onMounted(() => {
  if (isPortalLogin()) {
    return
  }
  getMessengerAppConfigApi(undefined, undefined, {}).then(({ items }) => {
    list.value = items.map((m) => ({
      key: m.id,
      text: m.name,
      disabled: !m.enabled,
    }))
  })
})
</script>

<template>
  <FlotoDropdownPicker
    v-model="internalValue"
    :searchable="searchable"
    :as-input="asInput"
    :options="options"
    :validate-archived-value="validateArchivedValue"
    :multiple="multiple"
    :unassigned-value="unassignedValue"
    v-bind="$attrs"
    @change="$emit('change', $event)"
  />
</template>
