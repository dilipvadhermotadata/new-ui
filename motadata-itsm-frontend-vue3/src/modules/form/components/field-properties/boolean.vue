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
          v-model="modelValue.tLabel"
          rules="required|subject"
          :label="t('label_for_yes')"
          :placeholder="t('label_for_yes')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.fLabel"
          rules="required|subject"
          :label="t('label_for_no')"
          :placeholder="t('label_for_no')"
        />
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'BooleanFieldProperties',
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
</script>
