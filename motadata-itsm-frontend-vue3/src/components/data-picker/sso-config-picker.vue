<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :model-value="modelValue"
    :multiple="multiple"
    :validate-archived-value="validateArchivedValue"
    @update:modelValue="(val) => emit('update:modelValue', val)"
    @change="(val) => emit('change', val)"
  />
</template>

<script setup>
import { ref, computed, watch, onMounted, useAttrs } from 'vue'
import UniqBy from 'lodash/uniqBy'
import { searchSsoConfigApi } from '@modules/it-infrastructure/api/sso-config-api'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'SsoConfigPicker',
})

const { tc } = useI18n()

const props = defineProps({
  modelValue: {
    type: [String, Number, Array],
    default: null,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
  validateArchivedValue: {
    type: Boolean,
    default: false,
  },
  multiple: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue', 'change'])
const attrs = useAttrs()

const unassignedValue = ref()
const list = ref([])
const archivedOptions = ref([])
const selectedEventName = 'configSelected'

const options = computed(() => {
  const allOptions = list.value
  const filteredOptions = allOptions.filter((c) => !c.archived)
  const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
  const selectedOptions = value.length
    ? allOptions.filter((o) => value.includes(o.id)).map((o) => ({ ...o, disabled: true }))
    : []

  let availableOptions = filteredOptions
  if (selectedOptions.length) {
    const availableIds = filteredOptions.map((f) => f.key)
    availableOptions = availableOptions.concat(
      selectedOptions.filter((o) => !availableIds.includes(o.key))
    )
  }

  const additional = Array.isArray(attrs['additional-options']) ? attrs['additional-options'] : []

  return UniqBy([...availableOptions, ...archivedOptions.value, ...additional], 'key')
})

watch(
  options,
  (newValue) => {
    if (props.modelValue && newValue.length) {
      const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      const allAvailableServiceIds = newValue.map((u) => u.key)
      const missingItems = value.filter((id) => !allAvailableServiceIds.includes(id))

      if (missingItems.length) {
        if (props.validateArchivedValue && !props.multiple) {
          emit('change', unassignedValue.value)
        } else {
          fetchMissingItems(missingItems)
        }
      }
    }
  },
  { immediate: true }
)

onMounted(() => {
  searchSsoConfigApi({}).then(({ items }) => {
    list.value = items.map((t) => ({ ...t, key: t.id, text: t.name }))
  })
})

function fetchMissingItems(missingItems) {
  searchSsoConfigApi({ ids: missingItems }, undefined, undefined, { archived: true }).then(
    (data) => {
      archivedOptions.value = Object.freeze(
        (data.items || []).map((c) => ({
          ...c,
          key: c.id,
          text: c.archived ? `${c.name} (${tc('archived')})` : c.name,
          disabled: true,
          archived: true,
        }))
      )
    }
  )
}
</script>
