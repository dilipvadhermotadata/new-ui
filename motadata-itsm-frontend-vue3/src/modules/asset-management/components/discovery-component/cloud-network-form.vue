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
          <MCol v-if="type === 'private_cloud_network'" :size="6">
            <FlotoFormItem
              id="timeout-input"
              v-model="formData.timeout"
              :label="t('connection_timeout')"
              rules="min_value:60|max_value:120"
            >
              <MInput
                v-model="formData.timeout"
                :min="60"
                :max="120"
                type="number"
                :precision="0"
                :placeholder="t('connection_timeout')"
              >
                <template #suffix>{{ tc('seconds', 2) }}</template>
              </MInput>
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="type === 'private_cloud_network'" :size="12">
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
            <FlotoFormItem id="department-picker" :label="t('department')">
              <FlotoDepartmentPicker v-model="formData.department" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="type === 'private_cloud_network' && enableMsp">
          <MCol :size="6">
            <FlotoFormItem id="company-picker" :label="tc('company')">
              <CompanyPicker v-model="formData.companyId" as-input />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow v-if="type === 'private_cloud_network'" :size="12">
          <MCol>
            <CommaSeparatedIpAddress
              id="ip-list-input"
              v-model="formData.ipList"
              rules="required"
              :label="__t('ip_addresses')"
              :placeholder="__t('comma_separated_ip_palaceholder')"
            />
          </MCol>
        </MRow>
        <MRow v-if="type === 'cloud_network'" :gutter="0">
          <MCol :size="12">
            <FlotoFormItem id="cloud-type-input" :label="t('cloud_type')">
              <MRadioGroup
                v-model="formData.cloudType"
                rules="required"
                :options="cloudTypeOptions"
                :disabled="Boolean(formData.id)"
                @change="credentialRenderCount = credentialRenderCount + 1"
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
            <div :style="{ position: 'relative' }">
              <CredentialDrawer
                :style="
                  isRtl
                    ? { position: 'absolute', left: '0', zIndex: '9' }
                    : { position: 'absolute', right: '0', zIndex: '9' }
                "
                @refresh="handleCredentialCreated"
              />
              <FlotoFormItem
                id="credential-ids-picker"
                v-model="formData.credentialIds"
                :label="tc('credentials')"
                rules="required"
              >
                <CredentialsPicker
                  :key="credentialRenderCount"
                  v-model="formData.credentialIds"
                  multiple
                  :discovery-type="
                    type === 'cloud_network' ? formData.cloudType : formData.privateCloudType
                  "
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
                <PollerConfigPicker v-model="formData.pollerId" as-input />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
        <MRow v-if="formData.cloudType !== 'azure'">
          <MCol :size="12">
            <div :style="{ position: 'relative' }">
              <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
                <ProxyServerPicker
                  v-model="formData.proxyConfigId"
                  as-input
                  searchable
                  :placeholder="t('proxy_server')"
                />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import { useLicenseComputed } from '@/state/license/helpers'
import CredentialsPicker from '@/components/data-picker/credentials-picker.vue'
import CredentialDrawer from '@/components/item-creation-forms/credential-drawer.vue'
import CommaSeparatedIpAddress from '@/components/comma-separated-ip-address.vue'
import CompanyPicker from '@/components/data-picker/company-picker.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'

defineOptions({ name: 'CloudNetworkForm' })

const { t, tc, __t } = useI18n()
const { isRtl } = useAuthComputed()
const { enableMsp } = useMspConfigComputed()
const { isSaasApplication } = useLicenseComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  type: { type: String, required: true },
})

const cloudTypeOptions = [
  { text: t('aws'), value: 'aws' },
  { text: t('azure'), value: 'azure' },
]

const credentialRenderCount = ref(1)

// TFS-40290: Auto-select the credential just created from the drawer.
// Appends the new credential id to the multi-select credentialIds array
// so it is selected immediately without manual lookup.
const handleCredentialCreated = (newCredential) => {
  credentialRenderCount.value = credentialRenderCount.value + 1
  if (!newCredential || !newCredential.id) {
    return
  }
  const existing = Array.isArray(props.formData.credentialIds) ? props.formData.credentialIds : []
  if (!existing.includes(newCredential.id)) {
    props.formData.credentialIds = [...existing, newCredential.id]
  }
}
</script>
