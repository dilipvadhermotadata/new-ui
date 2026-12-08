<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    hide-hint-text
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.minValue"
          type="number"
          :precision="0"
          :rules="minValidationRules"
          :label="t('minimum')"
          :placeholder="t('minimum')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.maxValue"
          type="number"
          :precision="0"
          rules="required|min_value:0|max_value:10|nonzero"
          :label="t('maximum')"
          :placeholder="t('maximum')"
        />
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'SliderFieldProperties',
})

// Props
const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

// Emits
const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

// Composables
const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// Computed properties
const minValidationRules = computed(() => {
  const rules = {
    required: true,
    nonzero: true,
    min_value: 0,
    max_value: 10 && props.modelValue.maxValue,
  }
  return rules
})
</script>
