<template>
  <MRow class="flex-1">
    <MCol :size="12">
      <FlotoFormItem v-if="field.fieldType === 'dropdown'" :label="field.displayName">
        <FlotoDropdownPicker
          :model-value="getValue"
          as-input
          :allow-clear="false"
          :options="(field.optionList || []).map((o) => ({ text: o, key: String(o) }))"
          @update:model-value="handleChange({ key: field.name, value: $event })"
        />
      </FlotoFormItem>
      <FlotoFormItem v-else-if="field.fieldType === 'radio'" :label="field.displayName">
        <MRadioGroup
          :model-value="getValue"
          :options="
            (field.optionList || []).map((o) => ({
              text: o,
              key: String(o),
              value: String(o),
            }))
          "
          @update:model-value="handleChange({ key: field.name, value: $event })"
        />
      </FlotoFormItem>
      <FlotoFormItem v-else-if="field.fieldType === 'password'" :label="field.displayName">
        <PasswordInput
          :model-value="getValue"
          :enabled-encryption="false"
          @update:model-value="handleChange({ key: field.name, value: $event })"
        />
      </FlotoFormItem>
      <FlotoFormItem
        v-else-if="field.fieldType === 'textarea'"
        :label="field.displayName"
        :model-value="getValue"
        type="textarea"
        :rows="1"
        @update:model-value="handleChange({ key: field.name, value: $event })"
      />
      <FlotoFormItem
        v-else
        :label="field.displayName"
        :model-value="getValue"
        @update:model-value="handleChange({ key: field.name, value: $event })"
      />
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'ConfigurationControl' })

import { computed } from 'vue'
import PasswordInput from '@components/password-input.vue'

const props = defineProps({
  modelValue: { type: Array, required: true },
  field: { type: Object, required: true },
})

const emit = defineEmits(['update:modelValue'])

const getValue = computed(() => {
  return ((props.modelValue || []).find((v) => v.key === props.field.name) || {}).value
})

function handleChange(change) {
  const c = (props.modelValue || []).find((v) => v.key === change.key) || {}
  emit('update:modelValue', { ...c, ...change })
}
</script>
