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
          <MCol :size="6">
            <FlotoFormItem
              id="fetchFromDomain-input"
              :label="__tc('fetch_from_domain')"
              :placeholder="__tc('fetch_from_domain')"
            >
              <MSwitch
                v-model="formData.fetchFromDomain"
                :disabled="Boolean(formData.id)"
                size="small"
              />
            </FlotoFormItem>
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
                  required: true,
                  nonzero: true,
                }"
              >
                <PollerConfigPicker
                  v-model="formData.pollerId"
                  as-input
                  @change="handleChange({ pollerId: $event })"
                />
              </FlotoFormItem>
            </div>
          </MCol>
        </MRow>
        <MRow>
          <MCol :size="12">
            <FlotoFormItem
              id="credential-profile-picker"
              v-model="formData.credentialProfileId"
              :validation-label="tc('agent_credential_profile')"
              :rules="{
                required: isOptedAgentServerSecureCommunication ? true : false,
              }"
            >
              <template v-slot:label>
                <div class="flex items-center">
                  <label
                    class="text-neutral"
                    :class="{
                      'field-lable-required': isOptedAgentServerSecureCommunication,
                    }"
                    >{{ tc('agent_credential_profile') }}</label
                  >
                  <MTooltip v-if="!isOptedAgentServerSecureCommunication">
                    <template v-slot:trigger>
                      <MIcon class="text-primary mx-1" name="info-circle" size="small" />
                    </template>
                    {{ t('keep_this_field_blank_for_agent_installation_with_activation_code') }}
                  </MTooltip>
                </div>
              </template>
              <CredentialProfilePicker
                v-model="formData.credentialProfileId"
                allow-only-enabled-option
                as-input
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
          <MRow>
            <MCol :size="12">
              <FlotoFormItem id="communication-type" :label="tc('communication_type')">
                <MRadioGroup
                  v-model="formData.pollerCommunication"
                  :options="pollerCommunicationOptions"
                />
              </FlotoFormItem>
            </MCol>
          </MRow>
          <MRow>
            <MCol v-if="formData.pollerCommunication" :size="12">
              <FlotoFormItem
                id="poller-communication-input"
                v-model="formData.host"
                :label="tc('poller_url')"
                :placeholder="tc('poller_url')"
                rules="ip_or_host|required"
              />
            </MCol>
          </MRow>
        <MRow v-if="formData.fetchFromDomain" :gutter="0">
          <MCol :lg="12" :sm="12" auto-size>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  id="domain-controller-name-input"
                  v-model="formData.domainControllerName"
                  :placeholder="__t('domain_controller_name')"
                  rules="required|short_text"
                  :label="__t('domain_controller_name')"
              /></MCol>
              <MCol :size="6">
                <FlotoFormItem
                  id="domain-name-input"
                  v-model="formData.domainName"
                  :placeholder="__t('domain_name')"
                  rules="required|short_text"
                  :label="__t('domain_name')"
                />
              </MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <FlotoFormItem
                  id="ou-input"
                  v-model="formData.ou"
                  :placeholder="__t('ou')"
                  :label="__t('ou')"
                />
              </MCol>
              <MCol :size="6">
                <FlotoFormItem
                  id="username-input"
                  v-model="formData.userName"
                  :placeholder="t('user_name')"
                  rules="required|short_text"
                  :label="t('user_name')"
              /></MCol>
            </MRow>
            <MRow>
              <MCol :size="6">
                <PasswordInput
                  id="password-input"
                  v-model="formData.password"
                  :label="t('password')"
                  vid="password"
                  rules="required|short_text"
                  :wrapper-col="{ xs: 5 }"
                  :placeholder="t('password')"
                />
              </MCol>
            </MRow>
            <MRow>
              <MCol>
                <AgentNetworkScanComputerSelectionComponent
                  id="add-computer-component"
                  v-model="formData.ipList"
                  :form-data="formData"
                  :validate-add-computer="validateAddComputer"
                />
              </MCol>
            </MRow>
            <MRow>
              <MCol>
                <div class="flex flex-1 justify-end">
                  <span class="ml-1 action-menu-text">
                    {{ __t('dns_configuration_required_note') }}</span
                  >
                </div>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
        <MRow v-else :gutter="0">
          <MCol :lg="12" :sm="12" auto-size>
            <MRow>
              <MCol :size="12">
                <FlotoFormItem id="ip-range-type-input" :label="t('scan_type')">
                  <MRadioGroup
                    v-model="formData.ipRangeType"
                    rules="required|short_text"
                    :options="ipRangeTypeOptions"
                    :disabled="Boolean(formData.id)"
                  /> </FlotoFormItem
              ></MCol>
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
              /></MCol>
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
              /></MCol>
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
              /></MCol>
            </MRow>
            <MRow>
              <MCol :size="12">
                <div :style="{ position: 'relative' }">
                  <CredentialDrawer
                    style="position: absolute; z-index: 9"
                    :style="isRtl ? { left: '0' } : { right: '0' }"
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
                      :omitted-types="['aws', 'azure', 'oauth']"
                      multiple
                      as-input
                    />
                  </FlotoFormItem>
                </div>
              </MCol>
            </MRow>
            <MRow v-if="formData.hostResolutionType === 'dhcp'">
              <MCol>
                <div class="flex flex-1 justify-end">
                  <span class="mx-1 action-menu-text">
                    {{ __t('dns_configuration_required_note') }}</span
                  >
                </div>
              </MCol>
            </MRow>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useAuthComputed } from '@/state/auth/helpers'
import { getDecryptedPassword } from '@/utils/password'
import PasswordInput from '@/components/password-input.vue'
import CredentialsPicker from '@/components/data-picker/credentials-picker.vue'
import CredentialProfilePicker from '@/components/data-picker/credential-profile-picker.vue'
import CredentialDrawer from '@/components/item-creation-forms/credential-drawer.vue'
import AgentNetworkScanComputerSelectionComponent from './agent-network-scan-computer-selection-component.vue'
import CommaSeparatedIpAddress from '@/components/comma-separated-ip-address.vue'
import PollerConfigPicker from '@/components/data-picker/poller-config-picker.vue'

defineOptions({ name: 'AgentNetworkScanForm' })

const { t, tc, __t, __tc } = useI18n()
const { isRtl } = useAuthComputed()
const { availableModules } = useLicenseComputed()

const props = defineProps({
  formData: { type: Object, required: true },
  isOptedAgentServerSecureCommunication: { type: Boolean, default: false },
})

const pollerCommunicationOptions = [
  { text: tc('direct_communication'), value: false },
  { text: tc('poller_communication'), value: true },
]

const ipRangeTypeOptions = [
  { text: __t('entire_network'), value: 'entire_network' },
  { text: __t('specific_range'), value: 'specific_range' },
  { text: __t('comma_separated_ips'), value: 'comma_separated_ips' },
]

const agentTypeOptions = [
  { text: tc('discovery'), value: 'discovery' },
  { text: tc('mesh_rdp'), value: 'rdp' },
  {
    text: t('discovery_with_rdp'),
    value: 'discovery_with_rdp',
  },
]

const credentialRenderCount = ref(1)

const validateAddComputer = computed(() => {
  if (
    props.formData &&
    props.formData.domainControllerName &&
    props.formData.domainName &&
    props.formData.userName &&
    !props.formData.pollerId &&
    getDecryptedPassword(props.formData.password)
  ) {
    return true
  }
  return false
})

const handleChange = (change) => {
  // Emit is not needed here as this was previously just $emit('change', change)
  // The parent accesses formData directly via props
}

// TFS-40290: Auto-select the newly-created credential from the Create
// Credentials drawer. Multi-select picker — append to selection.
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
