<template>
  <MRadioGroup v-model="currentType" as-button :options="currentOptions" :disabled="disabled" />
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ExportFormat',
})

// Props
const props = defineProps({
  value: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  options: { type: Array, default: undefined },
})

// Emits
const emit = defineEmits(['change'])

// Composables
const { t } = useI18n()

// Computed
const currentOptions = computed(() => {
  return (
    props.options || [
      { text: t('pdf'), value: 'pdf' },
      { text: t('excel'), value: 'excel' },
    ]
  )
})

const currentType = computed({
  get() {
    return props.value
  },
  set(value) {
    emit('change', value)
  },
})
</script>
