<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="name-input"
            v-model="formData.name"
            :disabled="disabled"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description_instruction')"
            :label="t('description')"
            :rows="3"
            type="textarea"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="domain-url-input"
            v-model="formData.domainUrl"
            :placeholder="tc('domain_url')"
            rules="required|short_text|url"
            :label="tc('domain_url')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="username-input"
            v-model="formData.username"
            :placeholder="t('username')"
            rules="required|short_text"
            :label="t('username')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <PasswordInput
            id="password-input"
            v-model="formData.password"
            :label="t('password')"
            :placeholder="t('password')"
            rules="required"
            allow-paste
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
defineOptions({ name: 'AppIntegrationForm' })

import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import PasswordInput from '@components/password-input.vue'

const { t, tc } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const disabled = computed(() => {
  if (props.formData.id && !props.formData.canEdit) {
    return true
  }
  return false
})
</script>
