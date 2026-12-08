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
        :size="12"
      >
        <FlotoFormItem
          v-model="modelValue.defaultValue"
          type="textarea"
          :label="t('default_value')"
          :placeholder="t('default_value')"
          :rules="defaultValueValidationRules"
        />
      </MCol>
      <!-- <MCol :size="6">
        <FlotoFormItem
          v-model="rows"
          rules="required|min_value:1"
          :label="t('rows')"
          type="number"
          :precision="0"
        />
      </MCol> -->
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
  </GenericForm>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'TextAreaFieldProperties',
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
    min: 0,
  }
  if (
    +props.modelValue.minLength >= 0 &&
    +props.modelValue.minLength <= +props.modelValue.maxLength
  ) {
    rules.min = props.modelValue.minLength
  }
  if (+props.modelValue.maxLength > 0) {
    rules.max = props.modelValue.maxLength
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
  return rules
})

const minLengthValidationRules = computed(() => {
  let rules = {
    min_max_valid_input: true,
  }
  return rules
})
</script>
