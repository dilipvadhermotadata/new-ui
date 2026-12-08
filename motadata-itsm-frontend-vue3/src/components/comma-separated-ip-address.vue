<template>
  <div :style="{ position: 'relative' }">
    <ImportCsvContainer
      v-if="!disabled"
      :style="
        isRtl
          ? { position: 'absolute', left: '0', zIndex: '9' }
          : { position: 'absolute', right: '0', zIndex: '9' }
      "
      :module-name="Constants.SINGLE_COLUMN"
      field-type="ip_address"
      :submit-button-text="tc('save')"
      :additional-params="{ fieldType: 'ip_address' }"
      @imported="handleImported"
    >
      <template #title> {{ tc('import_label', { label: label }) }} </template>
      <template #trigger="{ open }">
        <a
          id="import-btn"
          class="text-neutral-light flex items-center hover:text-neutral"
          @click="open"
        >
          <MIcon name="plus-circle" class="mx-1" />
          <span> {{ tc('import_label', { label: label }) }} </span>
        </a>
      </template>
    </ImportCsvContainer>
    <FlotoFormItem
      :model-value="modelValue"
      :rules="rules"
      :label="label"
      type="textarea"
      :disabled="disabled"
      :rows="rows"
      :placeholder="placeholder"
      v-bind="$attrs"
      @update="$emit('update:modelValue', $event)"
    />
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useAuthComputed } from '@/state/auth/helpers'
import ImportCsvContainer from '@components/import-csv/import-csv-container.vue'

defineOptions({ name: 'CommaSeparatedIpAddress', inheritAttrs: false })

const props = defineProps({
  modelValue: {
    type: Array,
    default() {
      return []
    },
  },
  label: { type: String, required: true },
  placeholder: { type: String, required: true },
  rows: { type: Number, default: 5 },
  rules: { type: [String, Object], default: undefined },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue'])

const { tc } = useI18n()
const { isRtl } = useAuthComputed()

function handleImported(data) {
  emit('update:modelValue', data.options.join(', '))
}
</script>
