<template>
  <FlotoFormItem id="excluded-technicians" :label="tc('excluded_technician', 2)">
    <FlotoTechnicianPicker v-model="technicians" as-input multiple />
  </FlotoFormItem>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'RoundRobinForm' })

const { tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const technicians = computed({
  get() {
    return props.modelValue && props.modelValue.excludedTechnicians
  },
  set(excludedTechnicians) {
    emit('update:modelValue', { ...props.modelValue, excludedTechnicians })
  },
})
</script>
