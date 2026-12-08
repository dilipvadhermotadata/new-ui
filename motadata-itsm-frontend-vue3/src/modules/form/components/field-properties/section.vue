<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    hide-required
    hide-requester-can-edit
    hide-hint-text
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <template v-slot:appearance>
      <span />
    </template>
    <template v-slot:appearance-header>
      <span />
    </template>
    <template v-slot:behaviour>
      {{ t('section_field_note') }}
    </template>
  </GenericForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'SectionFieldProperties',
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
