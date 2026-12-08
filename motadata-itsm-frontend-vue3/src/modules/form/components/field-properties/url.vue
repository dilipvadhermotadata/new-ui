<template>
  <GenericForm
    :model-value="modelValue"
    :in-progress="inProgress"
    :module-name="moduleName"
    show-system-managed-field
    @submit="handleSubmit"
    @cancel="$emit('cancel')"
    @update:model-value="$emit('update:modelValue', $event)"
  >
    <MRow>
      <MCol
        v-if="
          !modelValue.attributes.systemManagedField ||
          modelValue.attributes.systemManagedField === 'false'
        "
        :size="6"
      >
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          :label="t('default_value')"
          :placeholder="t('default_value')"
          :rules="defaultValueValidationRules"
        />
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'UrlFieldProperties',
})

const props = defineProps({
  modelValue: { type: Object, required: true },
  inProgress: { type: Boolean, required: false, default: false },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['update:modelValue', 'submit', 'cancel'])

const { t } = useI18n()
const { GenericForm, handleSubmit } = useBaseFieldProperties(props, emit)

// The default is stored in the same column as the entered value, so it has to satisfy
// the same rule the form applies (ACF_001 §2.2).
const defaultValueValidationRules = { custom_field_url: true, max: 255 }
</script>
