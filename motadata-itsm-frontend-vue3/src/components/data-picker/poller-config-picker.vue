<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :mandatory="mandatory"
    :unassigned-value="unassignedValue"
    :multiple="multiple"
    :validate-archived-value="validateArchivedValue"
    :model-value="modelValue"
    :as-input="true"
    @update:model-value="emit('update:model-value', $event)"
  />
</template>

<script setup>
import { ref, computed, watch, useAttrs } from 'vue'
import IsEqual from 'lodash/isEqual'
import UniqBy from 'lodash/uniqBy'
import { getDiscoverPollerConfigApi } from '@/modules/asset-management/api/discovery-agents-api'

defineOptions({ name: 'PollerConfigPicker' })

const props = defineProps({
  modelValue: [String, Number, Array],
  searchable: { type: Boolean, default: true },
  mandatory: { type: Boolean, default: false },
  showNmapPoller: { type: Boolean, default: false },
  validateArchivedValue: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['update:model-value'])
const $attrs = useAttrs()
const unassignedValue = null
const archivedOptions = ref([])
const list = ref([])

const options = computed(() => {
  const options = list.value
  return UniqBy(options.concat(archivedOptions.value), 'key')
})

const getDiscoverPollerConfig = async () => {
  const { items } = await getDiscoverPollerConfigApi({
    nmapEnabled: props.showNmapPoller,
  })
  list.value = items.map((t) => ({
    ...t,
    text: t.text || t.name,
    key: t.id,
  }))
  setDefaultValue()
}

const fetchMissingItems = async (missingItems) => {
  const { items } = await getDiscoverPollerConfigApi({ ids: missingItems })
  archivedOptions.value = items.map((t) => ({
    ...t,
    text: t.text || t.name,
    key: t.id,
    disabled: true,
  }))
}

const setDefaultValue = () => {
  if (!props.modelValue && props.mandatory && options.value.length) {
    emit('update:model-value', options.value[0].key)
  }
}

watch(
  options,
  (newVal, oldVal) => {
    if (props.modelValue) {
      const selected = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]

      const additionalOptions = ($attrs['additional-options'] || [])?.concat(newVal) ?? newVal

      const allAvailableIds = additionalOptions.map((opt) => opt.key)

      const missingItems = selected.filter((id) => !allAvailableIds.includes(id))

      if (missingItems.length) {
        if (props.validateArchivedValue && !props.multiple) {
          emit('update:model-value', unassignedValue)
        } else if (props.showNmapPoller) {
          fetchMissingItems(missingItems)
        }
      }
    }

    if (!IsEqual(newVal, oldVal)) {
      setDefaultValue()
    }
  },
  { immediate: true }
)

watch(
  () => props.showNmapPoller,
  () => {
    getDiscoverPollerConfig()
  },
  { immediate: true }
)
</script>
