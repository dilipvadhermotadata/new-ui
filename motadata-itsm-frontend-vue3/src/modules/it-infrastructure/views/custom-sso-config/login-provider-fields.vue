<template>
  <MCol :size="colSize">
    <MRow :gutter="0">
      <MCol class="mx-2">
        <PasswordInput
          v-if="field.inputType === 'password'"
          :model-value="formValue"
          :validation-label="field.displayName"
          :vid="field.key"
          :label="field.displayName"
          disable-show-password
          rules="required"
          @update:model-value="formValue = $event"
        />
        <FlotoFormItem v-else :label="field.displayName" rules="required" v-model="formValue">
          <FlotoDropdownPicker
            v-if="field.inputType === 'dropdown'"
            :model-value="formValue"
            :vid="field.key"
            as-input
            :allow-clear="false"
            :options="(field.optionList || []).map((o) => ({ text: o, key: String(o) }))"
            @update:model-value="formValue = $event"
          />
          <MRadioGroup
            v-else-if="field.inputType === 'radio'"
            v-model="formValue"
            :vid="field.key"
            :options="
              (field.optionList || []).map((o) => ({
                text: o,
                key: String(o),
                value: String(o),
              }))
            "
          />
          <MInput v-else v-model="formValue" :label="field.displayName" />
        </FlotoFormItem>
      </MCol>
    </MRow>
  </MCol>
</template>

<script setup>
import { computed } from 'vue'
import PasswordInput from '@/components/password-input.vue'

defineOptions({ name: 'LoginProviderFields' })

const props = defineProps({
  modelValue: { type: [String], required: true },
  field: { type: Object, required: true },
  colSize: { type: Number, default: 6 },
})

const emit = defineEmits(['update:modelValue'])

const formValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
  },
})
</script>
