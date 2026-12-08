<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <FlotoFormItem
            id="company-name-input"
            v-model="formData.name"
            :placeholder="tc('support_portal_name')"
            rules="required|short_text"
            :label="tc('support_portal_name')"
          />
        </MCol>
        <MCol v-if="!formData.id" :size="6">
          <FlotoFormItem
            id="company-picker"
            :model-value="formData.companyId"
            :label="tc('company')"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="formData.companyId"
              as-input
              searchable
              :options="companyOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="support-portal-url-input"
            v-model="formData.supportPortalUrl"
            rules="url|required"
            :placeholder="tc('support_portal_url')"
            :label="tc('support_portal_url')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem id="identity-provider-id" :label="tc('identity_provider')">
            <SsoConfigPicker v-model="formData.ssoConfigId" as-input searchable />
          </FlotoFormItem>
        </MCol>
        <MCol :size="12">
          <FlotoFormItem
            id="enforce-sso-login-only"
            :label="__t('enforce_authenticate_with_single_signon_only')"
          >
            <MSwitch
              :checked="formData.enforceSsoLoginOnly"
              :size="switchSize"
              :disabled="!formData.ssoConfigId"
              @change="
                (v) => {
                  formData.enforceSsoLoginOnly = v
                }
              "
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import SsoConfigPicker from '@/components/data-picker/sso-config-picker.vue'
import { getCompaniesApi } from '@/modules/organization/company-api.js'
import { getSupportPortalsApi } from '@/modules/it-infrastructure/api/support-portal-crud-api'

defineOptions({ name: 'SupportPortalForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { tc, __t } = useI18n()

const switchSize = 'small'
const companyOptions = ref([])

// created logic
let companyIds = []
let filters = {}
getSupportPortalsApi().then((data) => {
  companyIds = data.items.map((item) => item.companyId)
  if (!props.formData.id) {
    filters = { companyIds }
  }
  getCompaniesApi(filters).then(({ items }) => {
    companyOptions.value = items.map((t) => ({
      ...t,
      key: t.id,
      text: t.displayName,
    }))
  })
})

watch(
  () => props.formData.ssoConfigId,
  (newValue, preValue) => {
    if (newValue !== preValue && !newValue) {
      props.resetForm({
        ...props.formData,
        enforceSsoLoginOnly: false,
      })
    }
  }
)
</script>
