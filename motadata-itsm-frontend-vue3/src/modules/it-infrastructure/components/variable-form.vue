<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="propkey-input"
            v-model="formData.propKey"
            :disabled="formData.id && !formData.canUpdate"
            rules="required|short_text"
            :placeholder="tc('key')"
            :label="tc('key')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="variable-input"
            v-model="formData.variable"
            rules="required|short_text"
            :placeholder="tc('value')"
            :label="tc('value')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="variable-name-input"
            v-model="formData.variableName"
            disabled
            rules="required|short_text"
            :placeholder="tc('variable_name')"
            :label="tc('variable_name')"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'VariableForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { tc } = useI18n()

watch(
  () => props.formData.propKey,
  (newValue) => {
    if (!props.formData.id) {
      props.resetForm({
        ...props.formData,
        variableName: newValue.replace(/[^A-Z0-9]/gi, '_'),
      })
    }
  }
)
</script>
