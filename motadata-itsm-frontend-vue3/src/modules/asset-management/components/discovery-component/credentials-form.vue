<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="6">
          <!-- Remount on type change: the switch clears this field, and without a fresh
               vee-validate state that reads as the user emptying it — instant "required". -->
          <FlotoFormItem
            :key="formData.discoveryType"
            id="name-input"
            v-model="formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
        <MCol :size="6">
          <FlotoFormItem
            id="discovery-type-input"
            rules="required"
            :model-value="formData.discoveryType"
            :label="__t('credential_type')"
          >
            <FlotoDropdownPicker
              v-model="formData.discoveryType"
              :allow-clear="false"
              :disabled="Boolean(formData.id)"
              :options="discoveryTypeOptions"
              class="w-full"
              as-input
              searchable
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <WMIForm
        v-if="formData.discoveryType === 'wmi'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <SSHForm
        v-if="formData.discoveryType === 'ssh'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <SNMPForm
        v-if="formData.discoveryType === 'snmp'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <SNMPV3Form
        v-if="formData.discoveryType === 'snmp_v3'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <VmWareForm
        v-if="formData.discoveryType === 'vmware'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <AWSForm
        v-if="formData.discoveryType === 'aws'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <AZUREForm
        v-if="formData.discoveryType === 'azure'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <NutanixForm
        v-if="formData.discoveryType === 'nutanix'"
        :model-value="formData"
        @update:modelValue="formData = $event"
      />
      <OAuthForm
        v-if="formData.discoveryType === 'oauth'"
        :model-value="formData"
        @update:modelValue="formData = $event"
        :oauth-url="oauthUrl"
        :scope="scope"
      />
      <MRow v-if="formData.discoveryType === 'oauth'">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
            <ProxyServerPicker
              v-model="formData.proxyConfigId"
              as-input
              searchable
              :placeholder="t('proxy_server')"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="description-input"
            v-model="formData.description"
            :placeholder="t('description_instruction')"
            :label="t('description')"
            :rows="2"
            type="textarea"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { discoveryTypeOptions as discoveryTypeOptionsFn } from '@/modules/asset-management/helpers/option-map'
import WMIForm from './wmi-form.vue'
import SSHForm from './ssh-form.vue'
import SNMPForm from './snmp-form.vue'
import SNMPV3Form from './snmp-v3-form.vue'
import VmWareForm from './vmware-form.vue'
import AWSForm from './aws-form.vue'
import AZUREForm from './azure-form.vue'
import NutanixForm from './nutanix-form.vue'
import OAuthForm from '@/modules/integration/components/api-credential/oauth-form.vue'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'

defineOptions({ name: 'CredentialsForm' })

const { t, tc, __t } = useI18n()

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
  oauthUrl: { type: String, required: true },
  scope: { type: String, required: true },
})

const discoveryTypeOptions = discoveryTypeOptionsFn()

const TYPE_DEFAULTS = {
  ssh: { port: 22, authType: 'password' },
  snmp: { port: 161 },
  snmp_v3: { port: 161, securityLevel: 'private_authentication' },
  vmware: { port: 443, timeout: 60 },
}

// Switching type starts over: keeping anything the user typed prefills the new type's inputs
// and ships the old type's keys in the save payload.
watch(
  () => props.formData.discoveryType,
  (value) => {
    // Editing locks the type picker; this only fires as the loaded credential arrives.
    if (props.formData.id) return
    props.resetForm({
      discoveryType: value,
      ...TYPE_DEFAULTS[value],
      ...(value === 'oauth' ? { scope: props.scope } : {}),
    })
  }
)
</script>
