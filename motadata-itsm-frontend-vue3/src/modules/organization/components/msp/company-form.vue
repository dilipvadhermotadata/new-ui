<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="company-name-input"
            v-model="formData.displayName"
            :placeholder="t('company_name')"
            rules="required|short_text"
            :label="t('company_name')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="tc('description')"
            type="textarea"
            :rows="3"
            :label="tc('description')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem id="company-domain-picker" :label="tc('company_domain')">
            <FlotoTagsPicker
              v-model="formData.domains"
              type="company_domain"
              :auto-complete-search="false"
              :rules="{
                company_domain: true,
                max: 50,
              }"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <div class="-mx-2">
        <FormConsumer
          v-if="customFields.length"
          v-model="formData.fieldValueDetails"
          :module-name="Constants.MSP_COMPANY"
          :avoid-default-value="Boolean(formData.id)"
          :form-fields="customFields"
          :with-submit="false"
        />
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useFormComputed } from '@/state/form/helpers'
import FormConsumer from '@components/form-consumer.vue'

defineOptions({ name: 'CompanyForm' })

const { t, tc } = useI18n()
const formComputed = useFormComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const customFields = computed(() => {
  return (formComputed.companyForm?.value || {}).fields || []
})
</script>
