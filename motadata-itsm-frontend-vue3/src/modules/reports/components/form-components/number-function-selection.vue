<template>
  <MRow>
    <MCol>
      <slot name="before-content" />
      <h5 class="text-primary">{{ t('summary_type') }}</h5>
      <ColumnSelectionList
        v-model="selectedValues"
        :columns="availableValues"
        :disabled="disabled"
      />
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ColumnSelectionList from './column-selection-list.vue'

defineOptions({ name: 'NumberFunctionSelection' })

const { t } = useI18n()

const props = defineProps({
  availableValues: { type: Array, required: true },
  disabled: { type: Boolean, default: false },
  modelValue: { type: Array, default: undefined },
})

const emit = defineEmits(['update:model-value'])

const selectedValues = computed({
  get() {
    return props.modelValue || []
  },
  set(v) {
    emit('update:model-value', v)
  },
})
</script>
