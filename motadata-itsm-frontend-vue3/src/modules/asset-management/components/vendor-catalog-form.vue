<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="display-name-input"
            v-model="formData.displayName"
            :placeholder="t('name')"
            :label="t('name')"
            rules="required|short_text"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="email-input"
            v-model="formData.email"
            :placeholder="tc('email')"
            :label="tc('email')"
            rules="email"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="contact-person-input"
            v-model="formData.contactPerson"
            :placeholder="tc('primary_contact_person')"
            :label="tc('primary_contact_person')"
            rules="short_text"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="contact-no-input"
            v-model="formData.contactNo"
            class="ltr-field"
            :placeholder="t('contact_no')"
            :label="t('contact_no')"
            rules="contact_number"
          />
        </MCol>
      </MRow>
      <FlotoFormItem
        id="description-input"
        v-model="formData.description"
        :placeholder="t('description')"
        :label="t('description')"
        :rows="3"
        type="textarea"
      />
      <h6>{{ t('address') }}</h6>
      <MDivider class="mt-0 mb-1" />
      <AddressForm v-model="formData.address" />
      <div class="-mx-2">
        <FormConsumer
          v-if="customFields.length"
          v-model="formData.fieldValueDetails"
          :form-fields="customFields"
          :avoid-default-value="Boolean(formData.id)"
          :with-submit="false"
        />
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import FormConsumer from '@/components/form-consumer.vue'
import AddressForm from '@/components/address-form.vue'
import { useFormComputed, useFormMethods } from '@/state/form/helpers'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()
const { fetchVendorForm } = useFormMethods()
const { vendorForm } = useFormComputed()

const props = defineProps({
  formData: { type: Object, required: true },
})

const customFields = computed(() => (vendorForm.value || {}).fields || [])

onMounted(() => {
  fetchVendorForm()
})
</script>
