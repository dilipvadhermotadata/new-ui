<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :model-value="modelValue"
    :options="options"
    :unassigned-value="state.unassignedValue"
    :searchable="searchable"
    :selected-event-name="state.selectedEventName"
    @change="$emit('change', $event)"
    @update:modelValue="$emit('update:modelValue', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import { getSupportPortalsApi } from '@/modules/it-infrastructure/api/support-portal-crud-api'

defineOptions({
  name: 'SupportPortalPicker',
  inheritAttrs: false,
})

const props = defineProps({
  modelValue: {
    type: [Array, String, Number],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['change', 'update:modelValue'])

const state = reactive({
  unassignedValue: 0,
  selectedEventName: 'configSelected',
})

const list = ref([])

const options = computed(() => list.value)

onMounted(() => {
  getSupportPortalsApi().then(({ items }) => {
    const optionsData = items.map((t) => ({
      archived: !t.enabled,
      key: t.supportPortalUrl.toLowerCase(),
      text: t.name,
    }))

    list.value = optionsData

    if (props.modelValue) {
      const value = Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
      const archivedValue = value.filter((v) => optionsData.map((o) => o.key).indexOf(v) === -1)
      if (archivedValue.length) {
        const v = value.filter((v) => optionsData.map((o) => o.key).indexOf(v) >= 0)
        emit('change', v)
      }
    }
  })
})
</script>
