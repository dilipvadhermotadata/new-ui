<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :searchable="searchable"
    :unassigned-value="unassignedValue"
    :model-value="modelValue"
    @update:modelValue="emit('update:modelValue', $event)"
    @change="emit('change', $event)"
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getScheduleSurveysApi } from '@/modules/user-survey/user-survey-api'

defineOptions({
  name: 'ScheduleSurveyPicker',
})

const props = defineProps({
  modelValue: {
    type: [String, Number],
    default: undefined,
  },
  searchable: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits(['update:modelValue', 'change', 'is-archived'])

const unassignedValue = ref()
const selectedEventName = 'scheduleSurveySelected'
const loadedScheduleSurvey = ref([])

const options = computed(() => loadedScheduleSurvey.value)

onMounted(() => {
  getScheduleSurveysApi().then(({ items }) => {
    loadedScheduleSurvey.value = items.map((t) => ({ ...t, key: t.id }))
    const ids = items.map((t) => t.id)

    if (ids.indexOf(props.modelValue) === -1 && props.modelValue !== unassignedValue.value) {
      emit('is-archived', true)
    }
  })
})
</script>
