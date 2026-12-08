<template>
  <MRow>
    <MCol :size="12">
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="first-name-input"
            v-model="formData.firstNameField"
            :placeholder="t('first_name')"
            :rules="firstNameValidation"
            :label="t('first_name')"
        /></MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="last-name-input"
            v-model="formData.lastNameField"
            :placeholder="t('last_name')"
            :rules="lastNameValidation"
            :label="t('last_name')"
        /></MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="email-field-input"
            v-model="formData.emailField"
            :wrapper-col="{ xs: 5 }"
            rules="short_text"
            :placeholder="tc('email')"
            :label="tc('email')"
          />
        </MCol>
        <MCol v-for="field in supportedAttributes" :key="field.key" :size="6">
          <FlotoFormItem
            :id="field.value"
            v-model="(formData.attributes || {})[field.key]"
            :placeholder="field.value"
            :label="field.value"
        /></MCol>
      </MRow>
      <!-- <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="manager-input"
            v-model="formData.manager"
            :wrapper-col="{ xs: 5 }"
            :placeholder="__t('manager')"
            :label="__t('manager')"
        /></MCol>
      </MRow> -->
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'Mapping' })

const props = defineProps({
  formData: { type: Object, required: true },
  supportedAttributes: { type: Array, required: true },
})

const { t, tc } = useI18n()

const firstNameValidation = computed(() => {
  const rules = { required: false }
  if (!props.formData.lastNameField) {
    rules.required = true
  }
  return rules
})

const lastNameValidation = computed(() => {
  const rules = { required: false }
  if (!props.formData.firstNameField) {
    rules.required = true
  }
  return rules
})
</script>
