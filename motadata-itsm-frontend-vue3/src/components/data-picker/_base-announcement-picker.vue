<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :placeholder="placeholder"
    :search-fn="searchAnnouncements"
    :transform-options-fn="transformOptions"
    immediate-search
    @update:model-value="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref } from 'vue'
import { getAnnouncementsInfoApi } from '@/modules/organization/announcement-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'

defineOptions({
  name: 'FlotoAnnouncementPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: { type: [Number, String, Array], default: undefined },
  placeholder: { type: String, default: undefined },
})

defineEmits(['update:modelValue'])

const resolvedSelection = ref(false)

function transformOptions({ items }) {
  return (items || []).map((a) => ({ text: a.name, key: a.id }))
}

function searchAnnouncements(name = undefined, selectedItems = []) {
  const ids = (Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]).filter(
    Boolean
  )
  // A saved id can't be found by a name search, so resolve it by id on the first call —
  // otherwise a reopened form shows an empty trigger for a value that is set.
  if (!resolvedSelection.value && ids.length) {
    resolvedSelection.value = true
    return getAnnouncementsInfoApi(
      undefined,
      { quals: [buildRelationalQualificationStructure('id', 'in', ids, 'long', 'db')] },
      ids.length,
      0
    )
  }
  const selected = selectedItems.filter(Boolean).map((i) => ({ id: i.key, name: i.text }))
  return getAnnouncementsInfoApi(undefined, {
    quals: name
      ? [buildRelationalQualificationStructure('name', 'contains', name, 'string', 'db')]
      : [],
  }).then((data) => ({
    // Keep the current selection in the list — a narrower query would drop it and blank
    // the trigger label.
    items: [...selected, ...(data.items || []).filter((a) => !selected.some((s) => s.id === a.id))],
  }))
}
</script>
