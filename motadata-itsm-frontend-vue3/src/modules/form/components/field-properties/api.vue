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
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.attributes.buttonText"
          :label="t('button_text')"
          :placeholder="t('button_text')"
          rules="required"
        />
      </MCol>
    </MRow>

    <template v-slot:additional-content>
      <APIFieldDetails
        v-model="modelValue.apiFieldDetails"
        :parent-id="route.params.id"
        :disabled="Boolean(modelValue.id)"
        :module-name="moduleName"
      />
    </template>
  </GenericForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useRoute } from 'vue-router'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import APIFieldDetails from './api-field-details/api-field-details.vue'

defineOptions({
  name: 'ApiFieldProperties',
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
const route = useRoute()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)
</script>
