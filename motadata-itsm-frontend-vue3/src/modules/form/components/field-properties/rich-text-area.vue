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
        <FlotoFormItem :label="t('default_value')">
          <FlotoRichEditor v-model="modelValue.defaultValue" :affix-toolbar="false" />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </GenericForm>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { useBaseFieldProperties } from '../../composables/useBaseFieldProperties'

defineOptions({
  name: 'RichTextAreaFieldProperties',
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
