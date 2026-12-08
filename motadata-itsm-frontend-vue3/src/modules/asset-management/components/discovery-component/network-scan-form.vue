<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow :gutter="0">
      <MCol>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              id="name-input"
              v-model="formData.name"
              :placeholder="t('name')"
              rules="required|short_text"
              :label="t('name')"
            />
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoFormItem id="ip-range-type-input" :label="__t('ip_range_type')">
              <MRadioGroup
                v-model="formData.ipRangeType"
                rules="required|short_text"
                :options="ipRangeTypeOptions"
                :disabled="Boolean(formData.id)"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow :gutter="0">
          <MCol :size="12">
            <FlotoFormItem
              id="authentication-preference-input"
              :label="tc('authentication_preference', 2)"
            >
              <MRadioGroup v-model="formData.authPreference" :options="authPreferenceOptions" />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem
              v-if="
                formData.ipRangeType === 'entire_network' ||
                formData.ipRangeType === 'specific_range'
              "
              id="ip-range-start-input"
              v-model="formData.ipRangeStart"
              :placeholder="__t('ip_palaceholder')"
              rules="required|ip"
              :label="__t('ip_range_start')"
            />
          </MCol>
          <MCol :size="6">
            <FlotoFormItem
              v-if="formData.ipRangeType === 'specific_range'"
              id="ip-range-end-input"
              v-model="formData.ipRangeEnd"
              :placeholder="__t('ip_palaceholder')"
              :rules="{
                required: true,
                ip: true,
                ip_range: formData.ipRangeStart,
              }"
              :label="__t('ip_range_end')"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <CommaSeparatedIpAddress
              v-if="formData.ipRangeType === 'comma_separated_ips'"
              id="ip-list-input"
              v-model="formData.ipList"
              rules="required"
              :label="__t('ip_addresses')"
              :placeholder="__t('comma_separated_ip_palaceholder')"
            />
          </MCol>
        </MRow>
        <MRow :size="12">
          <MCol :size="6">
            <FlotoFormItem id="location-picker" :label="tc('location')">
              <FlotoLocationPicker
                v-model="formData.location"
                :placeholder="tc('location')"
                class="w-full"
              />
            </FlotoFormItem>
          </MCol>
          <MCol :size="6">
            <FlotoFormItem id="department-picker" :label="__t('department')">
              <FlotoDepartmentPicker v-model="formData.department" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="enableMsp">
          <MCol :size="6">
            <FlotoFormItem id="company-picker" :label="tc('company')">
              <CompanyPicker v-model="formData.companyId" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="formData.ipRangeType !== 'comma_separated_ips'" :size="12">
          <MCol>
            <CommaSeparatedIpAddress
              id="exclude-ip-list-in-scan-input"
              v-model="formData.excludeIpListInScan"
              :label="__t('exclude_ips')"
              :placeholder="__t('comma_separated_ip_palaceholder')"
            />
          </MCol>
        </MRow>
        <MRow :size="12">
          <MCol>
            <FlotoFormItem id="host-resolution-type-input" :label="__t('protocol_type')">
              <MRadioGroup
                v-model="formData.hostResolutionType"
                :options="protocolTypeOptions"
                :disabled="Boolean(formData.id)"
                rules="required|short_text"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="description-input"
              v-model="formData.description"
              :placeholder="t('description')"
              rules="description"
              :label="t('description')"
              type="textarea"
              :rows="5"
            />
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <div
              v-if="formData.authPreference === Constants.CREDENTIAL_BASED"
              :style="{ position: 'relative' }"
            >
              <CredentialDrawer
                :style="
                  isRtl
                    ? { position: 'absolute', left: '0', zIndex: '9' }
                    : { position: 'absolute', right: '0', zIndex: '9' }
                "
                @refresh="handleCredentialCreated"
              />
              <FlotoFormItem id="credential-ids-picker" :label="tc('credentials')">
                <CredentialsPicker
                  :key="credentialRenderCount"
                  v-model="formData.credentialIds"
                  :omitted-types="['aws', 'azure', 'nutanix', 'oauth']"
                  multiple
                  as-input
                />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <div :style="{ position: 'relative' }">
              <FlotoFormItem
                id="poller-ids-picker"
                v-model="formData.pollerId"
                :label="tc('poller')"
                :rules="{
                  required: isSaasApplication,
                  nonzero: isSaasApplication,
                }"
              >
                <PollerConfigPicker
                  v-model="formData.pollerId"
                  :show-nmap-poller="formData.authPreference === Constants.CREDENTIAL_LESS"
                  as-input
                  @change="handleChange({ pollerId: $event })"
                />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
        <MRow v-if="formData.hostResolutionType === 'dhcp'">
          <MCol>
            <div class="flex flex-1 justify-end">
              <span class="ml-1 action-menu-text">
                {{ __t('dns_configuration_required_note') }}
              </span>
            </div>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import CredentialsPicker from '@/components/data-picker/credentials-picker.vue'
import CredentialDrawer from '@/components/item-creation-forms/credential-drawer.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import CommaSeparatedIpAddress from '@/components/comma-separated-ip-address.vue'

defineOptions({ name: 'NetworkScanForm' })

const { t, tc, __t } = useI18n()
const { isSaasApplication } = useLicenseComputed()
const { isRtl } = useAuthComputed()
const { enableMsp } = useMspConfigComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const emit = defineEmits(['change'])

const credentialRenderCount = ref(1)

const ipRangeTypeOptions = [
  { text: __t('entire_network'), value: 'entire_network' },
  { text: __t('specific_range'), value: 'specific_range' },
  { text: __t('comma_separated_ips'), value: 'comma_separated_ips' },
]

const authPreferenceOptions = [
  {
    text: __t('credential_based'),
    value: Constants.CREDENTIAL_BASED,
  },
  {
    text: __t('credential_less'),
    value: Constants.CREDENTIAL_LESS,
  },
]

const protocolTypeOptions = [
  { text: __t('static'), value: 'static' },
  { text: __t('dhcp'), value: 'dhcp' },
]

watch(
  () => props.formData.authPreference,
  () => {
    props.resetForm({
      ...props.formData,
      credentialIds: [],
      pollerId: null,
    })
  }
)

const handleChange = (change) => {
  emit('change', change)
}

// TFS-40290: When a credential is created via the Create Credentials drawer,
// auto-select it in the multi-select credentials picker (append to selection).
const handleCredentialCreated = (newCredential) => {
  credentialRenderCount.value = credentialRenderCount.value + 1
  if (!newCredential || !newCredential.id) {
    return
  }
  const existing = Array.isArray(props.formData.credentialIds)
    ? props.formData.credentialIds
    : []
  if (!existing.includes(newCredential.id)) {
    props.formData.credentialIds = [...existing, newCredential.id]
  }
}
</script>
