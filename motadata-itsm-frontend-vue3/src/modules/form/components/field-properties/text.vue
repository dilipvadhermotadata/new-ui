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
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.minLength"
          :label="t('min_character_required')"
          :placeholder="t('min_character_required')"
          :rules="minLengthValidationRules"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem
          v-model="modelValue.maxLength"
          :label="t('max_character_required')"
          :placeholder="t('max_character_required')"
          :rules="validationRules"
        />
      </MCol>
    </MRow>
    <template #additional-content>
      <RegexValidation
        :model-value="modelValue"
        @update:model-value="$emit('update:modelValue', $event)"
      />
    </template>
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'
import RegexValidation from './regex-validation.vue'

defineOptions({
  name: 'TextFieldProperties',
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
const defaultValueValidationRules = computed(() => {
  let rules = {
    min: props.modelValue.minLength || 0,
    max: props.modelValue.maxLength || 255,
  }
  return rules
})

const validationRules = computed(() => {
  let rules = {
    min_max_valid_input: true,
  }
  if (+props.modelValue.maxLength <= +props.modelValue.minLength) {
    rules.min_value = props.modelValue.minLength
  }
  if (props.modelValue.inputType === 'text') {
    rules.max_value = 255
  }
  return rules
})

const minLengthValidationRules = computed(() => {
  let rules = {
    min_max_valid_input: true,
    max_value: 255,
  }
  return rules
})
</script>
